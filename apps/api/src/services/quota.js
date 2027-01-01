import crypto from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { userQuotas, courses, usageEvents } from '../db/schema.js';

export function nextMonthIso(fromDate = new Date()) {
  const next = new Date(Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth() + 1, 1));
  return next.toISOString();
}

export async function ensureUserQuotaRow(db, user, defaults = {}) {
  const freeMaxCourses = defaults.freeMaxCourses ?? 1;
  const freeMonthlyTokens = defaults.freeMonthlyTokens ?? 150000;
  const [existing] = await db.select().from(userQuotas).where(eq(userQuotas.userId, user.id));
  if (existing) return existing;

  const isOwner = user.tier === 'owner';
  const row = {
    userId: user.id,
    maxCourses: isOwner ? null : freeMaxCourses,
    monthlyTokenLimit: isOwner ? null : freeMonthlyTokens,
    tokensUsedPeriod: 0,
    periodResetAt: nextMonthIso()
  };
  await db.insert(userQuotas).values(row);
  return row;
}

export async function maybeResetQuotaPeriod(db, row) {
  if (!row?.periodResetAt) return row;
  const resetMs = new Date(row.periodResetAt).getTime();
  if (!Number.isFinite(resetMs) || Date.now() < resetMs) return row;

  const newResetAt = nextMonthIso(new Date());
  await db
    .update(userQuotas)
    .set({ tokensUsedPeriod: 0, periodResetAt: newResetAt })
    .where(eq(userQuotas.userId, row.userId));
  return { ...row, tokensUsedPeriod: 0, periodResetAt: newResetAt };
}

export async function getUserQuota(db, user, defaults = {}) {
  const rawRow = await ensureUserQuotaRow(db, user, defaults);
  const row = await maybeResetQuotaPeriod(db, rawRow);
  const [countRow] = await db
    .select({ count: sql`count(*)` })
    .from(courses)
    .where(eq(courses.userId, user.id));
  const coursesUsed = Number(countRow?.count ?? 0);

  return {
    tier: user.tier,
    maxCourses: row.maxCourses,
    coursesUsed,
    monthlyTokenLimit: row.monthlyTokenLimit,
    tokensUsedPeriod: row.tokensUsedPeriod,
    periodResetAt: row.periodResetAt
  };
}

export async function assertCanCreateCourse(db, user, defaults = {}) {
  const quota = await getUserQuota(db, user, defaults);
  if (quota.maxCourses !== null && quota.coursesUsed >= quota.maxCourses) {
    return {
      ok: false,
      status: 402,
      code: 'COURSE_LIMIT_REACHED',
      error: `Course limit reached (${quota.coursesUsed}/${quota.maxCourses} on the ${quota.tier} tier).`,
      quota
    };
  }
  return { ok: true, quota };
}

export async function assertCanUseTokens(db, user, defaults = {}) {
  const quota = await getUserQuota(db, user, defaults);
  if (quota.monthlyTokenLimit !== null && quota.tokensUsedPeriod >= quota.monthlyTokenLimit) {
    return {
      ok: false,
      status: 429,
      code: 'TOKEN_LIMIT_REACHED',
      error: `Monthly AI token budget reached (${quota.tokensUsedPeriod}/${quota.monthlyTokenLimit}). Resets ${quota.periodResetAt}.`,
      quota
    };
  }
  return { ok: true, quota };
}

export async function recordTokenUsage(
  db,
  { userId, courseId = null, agentId, inputTokens = 0, outputTokens = 0, totalTokens = 0 }
) {
  const safeIn = Math.max(0, Math.round(Number(inputTokens) || 0));
  const safeOut = Math.max(0, Math.round(Number(outputTokens) || 0));
  const safeTotal = Math.max(safeIn + safeOut, Math.round(Number(totalTokens) || 0));
  if (safeTotal === 0) return;

  const now = new Date().toISOString();
  await db.transaction(async (tx) => {
    await tx
      .update(userQuotas)
      .set({ tokensUsedPeriod: sql`${userQuotas.tokensUsedPeriod} + ${safeTotal}` })
      .where(eq(userQuotas.userId, userId));

    await tx.insert(usageEvents).values({
      id: `usg-${crypto.randomUUID()}`,
      userId,
      courseId,
      agentId,
      inputTokens: safeIn,
      outputTokens: safeOut,
      totalTokens: safeTotal,
      createdAt: now
    });
  });
}
