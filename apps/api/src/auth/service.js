import crypto from 'node:crypto';
import { eq, and, lt, desc, sql } from 'drizzle-orm';
import { users, userSessions, invites } from '../db/schema.js';
import { hashPassword, verifyPassword, hashSessionToken } from './password.js';
import { ensureUserQuotaRow } from '../services/quota.js';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    tier: user.tier,
    createdAt: user.createdAt
  };
}

function generateInviteCode() {
  return `STRIDE-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export async function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
  await db.insert(userSessions).values({
    id: `sess-${crypto.randomUUID()}`,
    userId,
    tokenHash: hashSessionToken(token),
    expiresAt,
    createdAt: now.toISOString()
  });
  return { token, expiresAt };
}

export async function resolveSession(db, token) {
  if (!token || typeof token !== 'string') return null;
  const tokenHash = hashSessionToken(token);
  const [session] = await db
    .select()
    .from(userSessions)
    .where(eq(userSessions.tokenHash, tokenHash));
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    await db.delete(userSessions).where(eq(userSessions.id, session.id));
    return null;
  }
  const [user] = await db.select().from(users).where(eq(users.id, session.userId));
  if (!user) return null;
  return { session, user: sanitizeUser(user) };
}

export async function deleteSession(db, token) {
  if (!token || typeof token !== 'string') return;
  await db.delete(userSessions).where(eq(userSessions.tokenHash, hashSessionToken(token)));
}

export async function seedOwner(db, { email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw new Error('OWNER_EMAIL and OWNER_PASSWORD are required.');
  }
  const [existing] = await db.select().from(users).where(eq(users.email, normalizedEmail));
  if (existing) {
    await ensureUserQuotaRow(db, existing);
    return sanitizeUser(existing);
  }
  const now = new Date().toISOString();
  const row = {
    id: `usr-${crypto.randomUUID()}`,
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    tier: 'owner',
    createdAt: now,
    updatedAt: now
  };
  await db.insert(users).values(row);
  await ensureUserQuotaRow(db, row);
  return sanitizeUser(row);
}

export async function registerWithInvite(db, { email, password, inviteCode }, defaults = {}) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedCode = String(inviteCode || '').trim().toUpperCase();

  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    return { ok: false, status: 400, code: 'INVALID_EMAIL', error: 'Please provide a valid email address.' };
  }
  if (typeof password !== 'string' || password.length < 8) {
    return { ok: false, status: 400, code: 'WEAK_PASSWORD', error: 'Password must be at least 8 characters.' };
  }
  if (!normalizedCode) {
    return { ok: false, status: 403, code: 'INVALID_INVITE', error: 'A valid invite code is required.' };
  }

  const [existingUser] = await db.select().from(users).where(eq(users.email, normalizedEmail));
  if (existingUser) {
    return { ok: false, status: 409, code: 'EMAIL_EXISTS', error: 'An account with this email already exists.' };
  }

  const [invite] = await db.select().from(invites).where(eq(invites.code, normalizedCode));
  if (!invite) {
    return { ok: false, status: 403, code: 'INVALID_INVITE', error: 'Invite code not found.' };
  }
  if (invite.expiresAt && new Date(invite.expiresAt).getTime() <= Date.now()) {
    return { ok: false, status: 403, code: 'INVITE_EXPIRED', error: 'This invite code has expired.' };
  }

  // Atomic conditional increment ensures maxUses cannot be bypassed by concurrent signups
  const updated = await db
    .update(invites)
    .set({ usedCount: sql`${invites.usedCount} + 1` })
    .where(and(eq(invites.id, invite.id), lt(invites.usedCount, invite.maxUses)))
    .returning();
  if (!updated || updated.length === 0) {
    return { ok: false, status: 403, code: 'INVITE_EXHAUSTED', error: 'This invite code has reached its usage limit.' };
  }

  const now = new Date().toISOString();
  const userRow = {
    id: `usr-${crypto.randomUUID()}`,
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    tier: invite.assignedTier || 'free',
    createdAt: now,
    updatedAt: now
  };
  await db.insert(users).values(userRow);
  await ensureUserQuotaRow(db, userRow, defaults);
  const { token, expiresAt } = await createSession(db, userRow.id);
  return { ok: true, user: sanitizeUser(userRow), token, expiresAt };
}

export async function login(db, { email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail || !password) {
    return { ok: false, status: 400, code: 'INVALID_CREDENTIALS', error: 'Email and password are required.' };
  }
  const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail));
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, status: 401, code: 'INVALID_CREDENTIALS', error: 'Invalid email or password.' };
  }
  const { token, expiresAt } = await createSession(db, user.id);
  return { ok: true, user: sanitizeUser(user), token, expiresAt };
}

export async function createInvite(db, ownerUserId, { maxUses = 1, expiresAt = null, assignedTier = 'free' } = {}) {
  const safeMax = Number.isInteger(maxUses) && maxUses >= 1 && maxUses <= 100 ? maxUses : 1;
  const row = {
    id: `inv-${crypto.randomUUID()}`,
    code: generateInviteCode(),
    createdByUserId: ownerUserId,
    assignedTier: assignedTier === 'pro' ? 'pro' : 'free',
    maxUses: safeMax,
    usedCount: 0,
    expiresAt: expiresAt || null,
    createdAt: new Date().toISOString()
  };
  await db.insert(invites).values(row);
  return row;
}

export async function listInvites(db, ownerUserId) {
  return db
    .select()
    .from(invites)
    .where(eq(invites.createdByUserId, ownerUserId))
    .orderBy(desc(invites.createdAt));
}
