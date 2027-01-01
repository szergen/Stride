import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import { createRuntime } from '@stride/runtime';
import { createDb, initDb } from './db/client.js';
import { resolveSession } from './auth/service.js';
import { authRoutes, SESSION_COOKIE_NAME } from './routes/auth.js';
import { courseRoutes } from './routes/courses.js';
import { journalRoutes } from './routes/journal.js';
import { agentRoutes } from './routes/agents.js';

function parseQuotaInt(raw, fallback, name) {
  if (raw === undefined || raw === null) return fallback;
  const text = String(raw).trim();
  if (!text || !/^\d+$/.test(text)) {
    throw new Error(`${name} must be a non-negative integer.`);
  }
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${name} must be a non-negative integer.`);
  }
  return value;
}

export async function buildApp(options = {}) {
  const nodeEnv = options.nodeEnv || process.env.NODE_ENV || 'development';
  const isProd = nodeEnv === 'production';

  const databaseUrl = options.databaseUrl || process.env.DATABASE_URL || 'file:./data/stride.db';
  const databaseAuthToken = options.databaseAuthToken || process.env.DATABASE_AUTH_TOKEN || undefined;

  const rawSecret = options.sessionSecret !== undefined ? options.sessionSecret : process.env.SESSION_SECRET;
  const sessionSecret = rawSecret || (isProd ? '' : 'dev-insecure-change-me');
  if (isProd && !sessionSecret) {
    throw new Error('SESSION_SECRET is required in production.');
  }

  const rawCors = options.corsOrigin !== undefined ? options.corsOrigin : process.env.CORS_ORIGIN;
  const corsOrigin = rawCors ? rawCors : isProd ? false : true;

  const freeMaxCourses = parseQuotaInt(
    options.freeMaxCourses !== undefined ? options.freeMaxCourses : process.env.FREE_MAX_COURSES,
    1,
    'FREE_MAX_COURSES'
  );
  const freeMonthlyTokens = parseQuotaInt(
    options.freeMonthlyTokens !== undefined ? options.freeMonthlyTokens : process.env.FREE_MONTHLY_TOKENS,
    150000,
    'FREE_MONTHLY_TOKENS'
  );

  const { client, db } = createDb(databaseUrl, databaseAuthToken);
  await initDb(client);

  const runtime =
    options.runtime ||
    (await createRuntime({
      apiKey: options.geminiApiKey ?? process.env.GEMINI_API_KEY ?? '',
      defaultModel: options.geminiModel ?? process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
      modelClient: options.modelClient || null
    }));

  const app = Fastify({ logger: options.logger ?? false });
  app.decorate('dbClient', client);
  app.decorate('db', db);
  app.decorate('runtime', runtime);
  app.decorate('config', {
    nodeEnv,
    quotas: { freeMaxCourses, freeMonthlyTokens }
  });

  await app.register(cookie, { secret: sessionSecret });
  await app.register(cors, {
    origin: corsOrigin,
    credentials: true
  });

  app.decorate('requireAuth', async function requireAuth(req, reply) {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    const resolved = await resolveSession(app.db, token);
    if (!resolved) {
      return reply.code(401).send({ code: 'UNAUTHORIZED', error: 'Authentication required.' });
    }
    req.user = resolved.user;
  });

  app.decorate('requireOwner', async function requireOwner(req, reply) {
    await app.requireAuth(req, reply);
    if (reply.sent) return;
    if (req.user.tier !== 'owner') {
      return reply.code(403).send({ code: 'FORBIDDEN', error: 'Owner account required.' });
    }
  });

  app.get('/api/health', async () => ({ status: 'ok', service: '@stride/api' }));

  await app.register(authRoutes);
  await app.register(courseRoutes);
  await app.register(journalRoutes);
  await app.register(agentRoutes);

  app.addHook('onClose', async () => {
    await runtime.close();
    client.close();
  });

  return app;
}
