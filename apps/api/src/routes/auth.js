import {
  registerWithInvite,
  login,
  deleteSession,
  createInvite,
  listInvites
} from '../auth/service.js';
import { getUserQuota } from '../services/quota.js';

export const SESSION_COOKIE_NAME = 'stride_session';

function cookieOptions(isProd, expiresAt) {
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    ...(expiresAt ? { expires: new Date(expiresAt) } : {})
  };
}

export async function authRoutes(app) {
  const isProd = app.config.nodeEnv === 'production';

  app.post('/api/auth/register', async (req, reply) => {
    const result = await registerWithInvite(app.db, req.body || {}, app.config.quotas);
    if (!result.ok) {
      return reply.code(result.status).send({ code: result.code, error: result.error });
    }
    reply.setCookie(SESSION_COOKIE_NAME, result.token, cookieOptions(isProd, result.expiresAt));
    return reply.code(201).send({ user: result.user });
  });

  app.post('/api/auth/login', async (req, reply) => {
    const result = await login(app.db, req.body || {});
    if (!result.ok) {
      return reply.code(result.status).send({ code: result.code, error: result.error });
    }
    reply.setCookie(SESSION_COOKIE_NAME, result.token, cookieOptions(isProd, result.expiresAt));
    return reply.send({ user: result.user });
  });

  app.post('/api/auth/logout', async (req, reply) => {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (token) await deleteSession(app.db, token);
    reply.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    return reply.send({ ok: true });
  });

  app.get('/api/auth/me', { preHandler: [app.requireAuth] }, async (req) => {
    return { user: req.user };
  });

  app.get('/api/me/quota', { preHandler: [app.requireAuth] }, async (req) => {
    return getUserQuota(app.db, req.user, app.config.quotas);
  });

  app.post('/api/invites', { preHandler: [app.requireOwner] }, async (req, reply) => {
    const body = req.body || {};
    const res = await createInvite(app.db, req.user.id, {
      maxUses: body.maxUses ?? 1,
      expiresAt: body.expiresAt ?? null,
      assignedTier: body.assignedTier ?? 'free'
    });
    if (!res.ok) {
      return reply.code(res.status).send({ code: res.code, error: res.error });
    }
    return reply.code(201).send({ invite: res.invite });
  });

  app.get('/api/invites', { preHandler: [app.requireOwner] }, async (req) => {
    const rows = await listInvites(app.db, req.user.id);
    return { invites: rows };
  });
}
