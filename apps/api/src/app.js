import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import { createDb, initDb } from './db/client.js';
import { resolveSession } from './auth/service.js';
import { authRoutes, SESSION_COOKIE_NAME } from './routes/auth.js';
import { courseRoutes } from './routes/courses.js';
import { journalRoutes } from './routes/journal.js';

export async function buildApp(options = {}) {
  const databaseUrl = options.databaseUrl || process.env.DATABASE_URL || 'file:./data/stride.db';
  const databaseAuthToken = options.databaseAuthToken || process.env.DATABASE_AUTH_TOKEN || undefined;
  const sessionSecret = options.sessionSecret || process.env.SESSION_SECRET || 'dev-insecure-change-me';
  const corsOrigin = options.corsOrigin || process.env.CORS_ORIGIN || true;
  const nodeEnv = options.nodeEnv || process.env.NODE_ENV || 'development';
  const freeMaxCourses = Number(options.freeMaxCourses ?? process.env.FREE_MAX_COURSES ?? 1);
  const freeMonthlyTokens = Number(options.freeMonthlyTokens ?? process.env.FREE_MONTHLY_TOKENS ?? 150000);

  const { client, db } = createDb(databaseUrl, databaseAuthToken);
  await initDb(client);

  const app = Fastify({ logger: options.logger ?? false });
  app.decorate('dbClient', client);
  app.decorate('db', db);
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

  app.addHook('onClose', async () => {
    client.close();
  });

  return app;
}
