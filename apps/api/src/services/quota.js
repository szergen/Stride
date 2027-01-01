import { eq, sql } from 'drizzle-orm';
import { userQuotas, courses } from '../db/schema.js';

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

export async function getUserQuota(db, user, defaults = {}) {
  const row = await ensureUserQuotaRow(db, user, defaults);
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
