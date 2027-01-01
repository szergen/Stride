import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  discoverAgents,
  createMcpBridge,
  createRuntime,
  runAgentTurn
} from '../src/index.js';

const RUNTIME_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('discoverAgents loads built-in plan-architect and study-coach agents', () => {
  const agents = discoverAgents(path.join(RUNTIME_ROOT, 'agents'));
  const ids = agents.map((a) => a.id).sort();
  assert.deepEqual(ids, ['plan-architect', 'study-coach']);

  const architect = agents.find((a) => a.id === 'plan-architect');
  assert.ok(architect.systemPrompt.length > 20);
  assert.ok(architect.skills.includes('stride-learning-plan'));
  assert.ok(architect.mcps.includes('gdrive'));
  assert.equal(architect.outputSchema, 'Course');

  const coach = agents.find((a) => a.id === 'study-coach');
  assert.ok(coach.builtinTools.includes('get_course_context'));
  assert.ok(coach.builtinTools.includes('propose_plan_patch'));
});

test('discoverAgents rejects duplicate agent IDs and missing prompt files', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stride-agents-test-'));
  try {
    fs.mkdirSync(path.join(dir, 'a1'));
    fs.writeFileSync(
      path.join(dir, 'a1', 'agent.json'),
      JSON.stringify({
        id: 'dup',
        name: 'One',
        description: 'First',
        model: 'gemini-2.5-flash',
        systemPromptPath: 'system.md',
        skills: [],
        mcps: [],
        builtinTools: []
      })
    );
    fs.writeFileSync(path.join(dir, 'a1', 'system.md'), 'Prompt one');

    fs.mkdirSync(path.join(dir, 'a2'));
    fs.writeFileSync(
      path.join(dir, 'a2', 'agent.json'),
      JSON.stringify({
        id: 'dup',
        name: 'Two',
        description: 'Second',
        model: 'gemini-2.5-flash',
        systemPromptPath: 'system.md',
        skills: [],
        mcps: [],
        builtinTools: []
      })
    );
    fs.writeFileSync(path.join(dir, 'a2', 'system.md'), 'Prompt two');
    assert.throws(() => discoverAgents(dir), /duplicate/i);

    fs.rmSync(path.join(dir, 'a2'), { recursive: true, force: true });
    fs.unlinkSync(path.join(dir, 'a1', 'system.md'));
    assert.throws(() => discoverAgents(dir), /prompt/i);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('createMcpBridge degrades gracefully and enforces ownerOnly allowlists', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stride-mcp-test-'));
  const cfgPath = path.join(dir, 'mcps.config.json');
  fs.writeFileSync(
    cfgPath,
    JSON.stringify({
      servers: [
        {
          id: 'disabled-srv',
          enabled: false,
          ownerOnly: true,
          transport: 'stdio',
          command: 'npx',
          args: []
        },
        {
          id: 'missing-env-srv',
          enabled: true,
          ownerOnly: true,
          transport: 'stdio',
          command: 'npx',
          args: [],
          requiredEnv: ['MISSING_SECRET_TOKEN']
        },
        {
          id: 'failing-srv',
          enabled: true,
          ownerOnly: false,
          transport: 'stdio',
          command: 'boom',
          args: []
        },
        {
          id: 'gdrive',
          enabled: true,
          ownerOnly: true,
          transport: 'stdio',
          command: 'mock-gdrive',
          args: []
        }
      ]
    })
  );

  try {
    const bridge = await createMcpBridge({
      configPath: cfgPath,
      env: {},
      clientFactory: async (server) => {
        if (server.id === 'failing-srv') throw new Error('spawn ENOENT');
        return {
          listTools: async () => [
            {
              name: 'read_doc',
              description: 'Read a Google Doc',
              inputSchema: { type: 'object', properties: { id: { type: 'string' } } }
            }
          ],
          callTool: async (name, args) => ({ content: `read:${args.id}` }),
          close: async () => {}
        };
      }
    });

    const status = bridge.getStatus();
    assert.equal(status.find((s) => s.id === 'disabled-srv').status, 'disabled');
    assert.equal(status.find((s) => s.id === 'missing-env-srv').status, 'disabled');
    assert.equal(status.find((s) => s.id === 'failing-srv').status, 'error');
    assert.equal(status.find((s) => s.id === 'gdrive').status, 'connected');
    assert.equal(status.find((s) => s.id === 'gdrive').toolCount, 1);

    const agent = { id: 'plan-architect', mcps: ['gdrive'] };
    assert.equal(bridge.listToolsForAgent(agent, { userTier: 'free' }).length, 0);
    assert.equal(bridge.listToolsForAgent(agent, { userTier: 'owner' }).length, 1);

    await assert.rejects(
      () => bridge.callTool('gdrive', 'read_doc', { id: 'abc' }, { userTier: 'free' }),
      /owner/i
    );
    const out = await bridge.callTool('gdrive', 'read_doc', { id: 'abc' }, { userTier: 'owner' });
    assert.deepEqual(out, { content: 'read:abc' });

    await bridge.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('runAgentTurn injects skills, executes bounded tool calls, streams deltas, and aggregates usage', async () => {
  const calls = [];
  const mockModelClient = {
    async *generateStream(req) {
      calls.push(req);
      if (calls.length === 1) {
        yield {
          functionCalls: [{ name: 'get_course_context', args: { detail: 'brief' } }],
          usage: { inputTokens: 120, outputTokens: 25, totalTokens: 145 }
        };
        return;
      }
      yield { text: 'Hello ' };
      yield { text: 'learner!', usage: { inputTokens: 200, outputTokens: 40, totalTokens: 240 } };
    }
  };

  const runtime = await createRuntime({
    agentsDir: path.join(RUNTIME_ROOT, 'agents'),
    skillsDir: path.join(RUNTIME_ROOT, 'skills'),
    mcpsConfigPath: path.join(RUNTIME_ROOT, 'mcps', 'mcps.config.json'),
    modelClient: mockModelClient
  });

  const deltas = [];
  const toolEvents = [];
  const result = await runAgentTurn({
    runtime,
    agentId: 'study-coach',
    messages: [{ role: 'user', content: 'How am I doing?' }],
    userTier: 'free',
    builtinTools: {
      get_course_context: {
        description: 'Reads the current user course.',
        parameters: { type: 'OBJECT', properties: { detail: { type: 'STRING' } } },
        execute: async (args) => ({ courseTitle: 'Koala Sampler', detail: args.detail })
      }
    },
    onDelta: (chunk) => deltas.push(chunk),
    onToolCall: (evt) => toolEvents.push(evt)
  });

  assert.equal(calls.length, 2);
  assert.match(calls[0].systemInstruction, /Stride Learning Plan Authoring Skill/i);
  assert.equal(result.text, 'Hello learner!');
  assert.deepEqual(deltas, ['Hello ', 'learner!']);
  assert.equal(toolEvents.length, 1);
  assert.equal(toolEvents[0].name, 'get_course_context');
  assert.deepEqual(result.usage, { inputTokens: 320, outputTokens: 65, totalTokens: 385 });

  await runtime.close();
});

test('runAgentTurn preserves fc.id, honors agent model when defaultModel is empty, and emits onUsage per round', async () => {
  const seen = [];
  const usages = [];
  const mockModelClient = {
    async *generateStream(req) {
      seen.push(structuredClone(req));
      if (seen.length === 1) {
        yield {
          functionCalls: [{ id: 'call-abc-123', name: 'get_course_context', args: {} }],
          usage: { inputTokens: 50, outputTokens: 10, totalTokens: 60 }
        };
        return;
      }
      yield { text: 'OK', usage: { inputTokens: 80, outputTokens: 5, totalTokens: 85 } };
    }
  };

  const runtime = await createRuntime({
    agentsDir: path.join(RUNTIME_ROOT, 'agents'),
    skillsDir: path.join(RUNTIME_ROOT, 'skills'),
    mcpsConfigPath: path.join(RUNTIME_ROOT, 'mcps', 'mcps.config.json'),
    defaultModel: '',
    modelClient: mockModelClient
  });

  const result = await runAgentTurn({
    runtime,
    agentId: 'study-coach',
    messages: [{ role: 'user', content: 'Hi' }],
    userTier: 'free',
    builtinTools: {
      get_course_context: {
        description: 'Read context',
        parameters: { type: 'OBJECT', properties: {} },
        execute: async () => ({ ok: true })
      }
    },
    onUsage: (u) => usages.push(u)
  });

  assert.equal(seen[0].model, 'gemini-2.5-flash');
  assert.equal(seen[1].contents[1].parts[0].functionCall.id, 'call-abc-123');
  assert.equal(seen[1].contents[2].parts[0].functionResponse.id, 'call-abc-123');
  assert.equal(usages.length, 2);
  assert.equal(result.usage.totalTokens, 145);

  await runtime.close();
});
