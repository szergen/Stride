import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { discoverSkills } from './skill-loader.js';
import { discoverAgents } from './agent-registry.js';
import { createMcpBridge } from './mcp-bridge.js';

const DEFAULT_RUNTIME_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_TOOL_ROUNDS = 5;

function createGeminiModelClient(apiKey) {
  const ai = new GoogleGenAI({ apiKey });
  return {
    async *generateStream({ model, systemInstruction, contents, tools, responseMimeType }) {
      const config = { systemInstruction };
      if (tools && tools.length > 0) {
        config.tools = [{ functionDeclarations: tools }];
      }
      if (responseMimeType) {
        config.responseMimeType = responseMimeType;
      }

      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config
      });

      for await (const chunk of stream) {
        const meta = chunk.usageMetadata;
        const parts = chunk.candidates?.[0]?.content?.parts || [];
        let text = '';
        if (parts.length > 0) {
          for (const part of parts) {
            if (typeof part.text === 'string' && !part.thought) {
              text += part.text;
            }
          }
        } else if (typeof chunk.text === 'string') {
          text = chunk.text;
        }
        yield {
          text,
          functionCalls: chunk.functionCalls || [],
          usage: meta
            ? {
                inputTokens: Number(meta.promptTokenCount ?? 0),
                outputTokens: Number(meta.candidatesTokenCount ?? 0),
                totalTokens: Number(meta.totalTokenCount ?? 0)
              }
            : null
        };
      }
    }
  };
}

function buildSystemInstruction(agent, skillsMap) {
  const sections = [agent.systemPrompt];
  for (const skillName of agent.skills || []) {
    const skill = skillsMap.get(skillName);
    if (!skill) continue;
    sections.push(`\n---\n# Skill: ${skill.name}\n\n${skill.body}`);
  }
  return sections.join('\n');
}

function toGeminiContents(messages) {
  return messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '') }]
  }));
}

export async function createRuntime({
  agentsDir = path.join(DEFAULT_RUNTIME_ROOT, 'agents'),
  skillsDir = path.join(DEFAULT_RUNTIME_ROOT, 'skills'),
  mcpsConfigPath = path.join(DEFAULT_RUNTIME_ROOT, 'mcps', 'mcps.config.json'),
  apiKey = process.env.GEMINI_API_KEY || '',
  defaultModel = process.env.GEMINI_MODEL || '',
  env = process.env,
  modelClient = null,
  mcpClientFactory = undefined
} = {}) {
  const agents = discoverAgents(agentsDir);
  const skills = await discoverSkills(skillsDir);
  const agentsMap = new Map(agents.map((a) => [a.id, a]));
  const skillsMap = new Map(skills.map((s) => [s.name, s]));
  const mcpBridge = await createMcpBridge({
    configPath: mcpsConfigPath,
    env,
    ...(mcpClientFactory ? { clientFactory: mcpClientFactory } : {})
  });

  const resolvedClient = modelClient || (apiKey ? createGeminiModelClient(apiKey) : null);

  return {
    configured: Boolean(resolvedClient),
    defaultModel,
    agentsMap,
    skillsMap,
    mcpBridge,

    getStatus() {
      const effectiveModel = defaultModel || agents[0]?.model || 'gemini-2.5-flash';
      return {
        configured: Boolean(resolvedClient),
        model: effectiveModel,
        agents: agents.map((a) => ({
          id: a.id,
          name: a.name,
          description: a.description,
          model: defaultModel || a.model,
          skills: a.skills,
          mcps: a.mcps,
          builtinTools: a.builtinTools,
          outputSchema: a.outputSchema || null
        })),
        skills: skills.map((s) => ({
          name: s.name,
          description: s.description
        })),
        mcps: mcpBridge.getStatus()
      };
    },

    getModelClient() {
      return resolvedClient;
    },

    async close() {
      await mcpBridge.close();
    }
  };
}

/**
 * Runs a single agent turn with skill injection, allowlisted built-in & MCP tools,
 * streaming text callbacks, and aggregated token usage metadata.
 */
export async function runAgentTurn({
  runtime,
  agentId,
  messages,
  userTier = 'free',
  builtinTools = {},
  structuredJson = false,
  onDelta = null,
  onToolCall = null,
  onUsage = null,
  signal = null
}) {
  const agent = runtime.agentsMap.get(agentId);
  if (!agent) {
    throw new Error(`Unknown agent "${agentId}".`);
  }

  const client = runtime.getModelClient();
  if (!client) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const model = runtime.defaultModel || agent.model || 'gemini-2.5-flash';
  const systemInstruction = buildSystemInstruction(agent, runtime.skillsMap);

  const allowedBuiltins = new Set(agent.builtinTools || []);
  const functionDeclarations = [];
  const toolExecutors = new Map();

  for (const [name, def] of Object.entries(builtinTools || {})) {
    if (!allowedBuiltins.has(name)) continue;
    functionDeclarations.push({
      name,
      description: def.description || name,
      parameters: def.parameters || { type: 'OBJECT', properties: {} }
    });
    toolExecutors.set(name, async (args) => def.execute(args || {}));
  }

  const mcpTools = runtime.mcpBridge.listToolsForAgent(agent, { userTier });
  for (const mcpTool of mcpTools) {
    functionDeclarations.push({
      name: mcpTool.qualifiedName,
      description: mcpTool.description,
      parameters: mcpTool.parameters
    });
    toolExecutors.set(mcpTool.qualifiedName, async (args) =>
      runtime.mcpBridge.callTool(mcpTool.serverId, mcpTool.name, args, { userTier })
    );
  }

  const contents = toGeminiContents(messages);
  const usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
  const toolEvents = [];
  let fullText = '';

  try {
    for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
      if (signal?.aborted) break;
      const roundCalls = [];
      let roundUsage = null;

      const stream = client.generateStream({
        model,
        systemInstruction,
        contents,
        tools: structuredJson ? [] : functionDeclarations,
        responseMimeType: structuredJson ? 'application/json' : undefined
      });

      for await (const chunk of stream) {
        if (signal?.aborted) break;
        if (chunk.text) {
          fullText += chunk.text;
          if (onDelta) onDelta(chunk.text);
        }
        if (Array.isArray(chunk.functionCalls) && chunk.functionCalls.length > 0) {
          roundCalls.push(...chunk.functionCalls);
        }
        if (chunk.usage) {
          roundUsage = chunk.usage;
        }
      }

      if (roundUsage) {
        usage.inputTokens += roundUsage.inputTokens || 0;
        usage.outputTokens += roundUsage.outputTokens || 0;
        usage.totalTokens += roundUsage.totalTokens || 0;
        if (onUsage) await onUsage(roundUsage);
      }

      if (signal?.aborted || roundCalls.length === 0) break;

      contents.push({
        role: 'model',
        parts: roundCalls.map((fc) => ({
          functionCall: {
            ...(fc.id ? { id: fc.id } : {}),
            name: fc.name,
            args: fc.args || {}
          }
        }))
      });

      const responseParts = [];
      for (const fc of roundCalls) {
        if (signal?.aborted) break;
        const exec = toolExecutors.get(fc.name);
        let toolResult;
        if (!exec) {
          toolResult = { error: `Tool "${fc.name}" is not available to agent "${agent.id}".` };
        } else {
          try {
            toolResult = await exec(fc.args || {});
          } catch (err) {
            toolResult = { error: err.message || 'Tool execution failed.' };
          }
        }

        const evt = { name: fc.name, args: fc.args || {}, result: toolResult };
        toolEvents.push(evt);
        if (onToolCall) onToolCall(evt);

        responseParts.push({
          functionResponse: {
            ...(fc.id ? { id: fc.id } : {}),
            name: fc.name,
            response: { output: toolResult }
          }
        });
      }

      contents.push({ role: 'user', parts: responseParts });
    }
  } catch (err) {
    err.usage = { ...usage };
    throw err;
  }

  return { text: fullText, usage, toolEvents };
}
