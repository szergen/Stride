import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../src/auth/password.js';
import { buildApp } from '../src/app.js';
import { seedOwner } from '../src/auth/service.js';
import { users } from '../src/db/schema.js';

function cookieHeader(res) {
  const setCookie = res.headers['set-cookie'];
  if (!setCookie) return '';
  const raw = Array.isArray(setCookie) ? setCookie[0] : setCookie;
  return raw.split(';')[0];
}

test('hashPassword and verifyPassword use random salt and reject wrong password', () => {
  const h1 = hashPassword('super-secret-pw');
  const h2 = hashPassword('super-secret-pw');
  assert.notEqual(h1, h2);
  assert.equal(verifyPassword('super-secret-pw', h1), true);
  assert.equal(verifyPassword('wrong-password', h1), false);
  assert.equal(verifyPassword('super-secret-pw', 'malformed'), false);
});

test('owner seed, login cookie, invite creation, signup, quota, and logout flow', async () => {
  const app = await buildApp({
    databaseUrl: 'file::memory:',
    sessionSecret: 'test-secret',
    freeMaxCourses: 1,
    freeMonthlyTokens: 150000
  });
  try {
    await seedOwner(app.db, { email: 'owner@stride.test', password: 'owner-password-123' });

    const health = await app.inject({ method: 'GET', url: '/api/health' });
    assert.equal(health.statusCode, 200);

    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'owner@stride.test', password: 'owner-password-123' }
    });
    assert.equal(loginRes.statusCode, 200);
    assert.match(String(loginRes.headers['set-cookie']), /HttpOnly/i);
    const ownerCookie = cookieHeader(loginRes);

    const meRes = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { cookie: ownerCookie }
    });
    assert.equal(meRes.statusCode, 200);
    assert.equal(meRes.json().user.tier, 'owner');

    const ownerQuota = await app.inject({
      method: 'GET',
      url: '/api/me/quota',
      headers: { cookie: ownerCookie }
    });
    assert.equal(ownerQuota.statusCode, 200);
    assert.equal(ownerQuota.json().maxCourses, null);
    assert.equal(ownerQuota.json().monthlyTokenLimit, null);

    // Owner creates an invite code
    const invRes = await app.inject({
      method: 'POST',
      url: '/api/invites',
      headers: { cookie: ownerCookie },
      payload: { maxUses: 1 }
    });
    assert.equal(invRes.statusCode, 201);
    const inviteCode = invRes.json().invite.code;

    // Free user registers with valid invite code
    const regRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        email: 'learner@stride.test',
        password: 'learner-password-123',
        inviteCode
      }
    });
    assert.equal(regRes.statusCode, 201);
    const learnerCookie = cookieHeader(regRes);
    assert.equal(regRes.json().user.tier, 'free');

    const learnerQuota = await app.inject({
      method: 'GET',
      url: '/api/me/quota',
      headers: { cookie: learnerCookie }
    });
    assert.equal(learnerQuota.json().maxCourses, 1);
    assert.equal(learnerQuota.json().monthlyTokenLimit, 150000);

    // Non-owner cannot create invites
    const forbiddenInv = await app.inject({
      method: 'POST',
      url: '/api/invites',
      headers: { cookie: learnerCookie },
      payload: { maxUses: 1 }
    });
    assert.equal(forbiddenInv.statusCode, 403);

    // Exhausted invite rejected
    const reused = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        email: 'second@stride.test',
        password: 'second-password-123',
        inviteCode
      }
    });
    assert.equal(reused.statusCode, 403);

    // Invalid invite rejected
    const invalid = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        email: 'third@stride.test',
        password: 'third-password-123',
        inviteCode: 'DOES-NOT-EXIST'
      }
    });
    assert.equal(invalid.statusCode, 403);

    // Expired invite rejected
    const expInvRes = await app.inject({
      method: 'POST',
      url: '/api/invites',
      headers: { cookie: ownerCookie },
      payload: { maxUses: 5, expiresAt: '2020-01-01T00:00:00.000Z' }
    });
    const expiredCode = expInvRes.json().invite.code;
    const expiredReg = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        email: 'expired@stride.test',
        password: 'expired-password-123',
        inviteCode: expiredCode
      }
    });
    assert.equal(expiredReg.statusCode, 403);

    // Only owner + learner exist (zero rows from rejected signups)
    const allUsers = await app.db.select().from(users);
    assert.equal(allUsers.length, 2);

    // Logout invalidates session
    const logoutRes = await app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      headers: { cookie: learnerCookie }
    });
    assert.equal(logoutRes.statusCode, 200);

    const afterLogout = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { cookie: learnerCookie }
    });
    assert.equal(afterLogout.statusCode, 401);
  } finally {
    await app.close();
  }
});
