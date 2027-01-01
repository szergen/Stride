import fs from 'node:fs';
import { z } from 'zod';

const McpServerConfigSchema = z.object({
  id: z.string().min(1),
  description: z.string().optional(),
  enabled: z.boolean().default(false),
  ownerOnly: z.boolean().default(true),
  transport: z.enum(['stdio', 'streamable-http']),
  command: z.string().min(1).optional(),
  args: z.array(z.string()).default([]),
  url: z.string().url().optional(),
  requiredEnv: z.array(z.string().min(1)).default([])
});

const McpsFileSchema = z.object({
  servers: z.array(McpServerConfigSchema).default([])
});

async function defaultClientFactory(server, env) {
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const client = new Client({ name: 'stride-runtime', version: '0.1.0' });

  let transport;
  if (server.transport === 'stdio') {
    if (!server.command) {
      throw new Error(`MCP server "${server.id}" requires "command" for stdio transport.`);
    }
    const { StdioClientTransport } = await import('@modelcontextprotocol/sdk/client/stdio.js');
    // Only forward standard runtime vars + server.requiredEnv (never leak app secrets)
    const allowedEnvKeys = ['PATH', 'HOME', 'TMPDIR', 'TEMP', 'TMP', 'NODE_ENV', 'USER', 'SHELL', ...server.requiredEnv];
    const safeEnv = {};
    for (const key of allowedEnvKeys) {
      if (env && env[key] !== undefined) safeEnv[key] = env[key];
    }
    transport = new StdioClientTransport({
      command: server.command,
      args: server.args,
      env: safeEnv
    });
  } else {
    if (!server.url) {
      throw new Error(`MCP server "${server.id}" requires "url" for streamable-http transport.`);
    }
    const { StreamableHTTPClientTransport } = await import(
      '@modelcontextprotocol/sdk/client/streamableHttp.js'
    );
    transport = new StreamableHTTPClientTransport(new URL(server.url));
  }

  await client.connect(transport);
  return {
    listTools: async () => {
      const res = await client.listTools();
      return res?.tools || [];
    },
    callTool: async (name, args) => client.callTool({ name, arguments: args || {} }),
    close: async () => client.close()
  };
}

function normalizeJsonSchemaForGemini(schema) {
  if (!schema || typeof schema !== 'object') {
    return { type: 'OBJECT', properties: {} };
  }
  const typeMap = {
    object: 'OBJECT',
    string: 'STRING',
    number: 'NUMBER',
    integer: 'INTEGER',
    boolean: 'BOOLEAN',
    array: 'ARRAY'
  };
  const out = {};
  if (typeof schema.type === 'string') {
    out.type = typeMap[schema.type.toLowerCase()] || schema.type.toUpperCase();
  }
  if (schema.description) out.description = schema.description;
  if (schema.properties && typeof schema.properties === 'object') {
    out.properties = {};
    for (const [k, v] of Object.entries(schema.properties)) {
      out.properties[k] = normalizeJsonSchemaForGemini(v);
    }
  }
  if (Array.isArray(schema.required)) out.required = schema.required;
  if (schema.items) out.items = normalizeJsonSchemaForGemini(schema.items);
  if (Array.isArray(schema.enum)) out.enum = schema.enum;
  return out;
}

/**
 * Manages optional external MCP servers with graceful degradation and strict
 * per-agent allowlists + ownerOnly tenant protection.
 */
export async function createMcpBridge({
  configPath,
  env = process.env,
  clientFactory = defaultClientFactory
} = {}) {
  const statusList = [];
  const connected = new Map();

  let servers = [];
  if (configPath && fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    servers = McpsFileSchema.parse(raw).servers;
  }

  for (const server of servers) {
    if (!server.enabled) {
      statusList.push({
        id: server.id,
        description: server.description || '',
        transport: server.transport,
        ownerOnly: server.ownerOnly,
        status: 'disabled',
        reason: 'Disabled in mcps.config.json',
        toolCount: 0
      });
      continue;
    }

    const missingEnv = server.requiredEnv.filter((key) => !env[key] || !String(env[key]).trim());
    if (missingEnv.length > 0) {
      statusList.push({
        id: server.id,
        description: server.description || '',
        transport: server.transport,
        ownerOnly: server.ownerOnly,
        status: 'disabled',
        reason: `Missing required environment variable(s): ${missingEnv.join(', ')}`,
        toolCount: 0
      });
      continue;
    }

    try {
      const client = await clientFactory(server, env);
      const tools = await client.listTools();
      connected.set(server.id, { config: server, client, tools });
      statusList.push({
        id: server.id,
        description: server.description || '',
        transport: server.transport,
        ownerOnly: server.ownerOnly,
        status: 'connected',
        reason: null,
        toolCount: tools.length
      });
    } catch (err) {
      statusList.push({
        id: server.id,
        description: server.description || '',
        transport: server.transport,
        ownerOnly: server.ownerOnly,
        status: 'error',
        reason: err.message || 'Connection failed',
        toolCount: 0
      });
    }
  }

  return {
    getStatus() {
      return statusList.map((s) => ({ ...s }));
    },

    listToolsForAgent(agent, { userTier = 'free' } = {}) {
      const allowlist = new Set(agent?.mcps || []);
      const result = [];
      for (const [serverId, entry] of connected.entries()) {
        if (!allowlist.has(serverId)) continue;
        if (entry.config.ownerOnly && userTier !== 'owner') continue;
        for (const tool of entry.tools) {
          result.push({
            serverId,
            name: tool.name,
            qualifiedName: `mcp__${serverId}__${tool.name}`,
            description: tool.description || `MCP tool ${tool.name} from ${serverId}`,
            parameters: normalizeJsonSchemaForGemini(tool.inputSchema)
          });
        }
      }
      return result;
    },

    async callTool(serverId, toolName, args = {}, { userTier = 'free' } = {}) {
      const entry = connected.get(serverId);
      if (!entry) {
        throw new Error(`MCP server "${serverId}" is not connected.`);
      }
      if (entry.config.ownerOnly && userTier !== 'owner') {
        throw new Error(`MCP server "${serverId}" is restricted to owner accounts.`);
      }
      return entry.client.callTool(toolName, args);
    },

    async close() {
      for (const entry of connected.values()) {
        try {
          await entry.client.close();
        } catch {
          // ignore close errors on shutdown
        }
      }
      connected.clear();
    }
  };
}
