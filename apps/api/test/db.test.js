import test from 'node:test';
import assert from 'node:assert/strict';
import { createDb, initDb } from '../src/db/client.js';
import { users, userQuotas } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

test('initDb creates all 10 tables idempotently and supports round-trip queries', async () => {
  const { client, db } = createDb('file::memory:');
  try {
    await initDb(client);
    await initDb(client); // idempotent second run

    const res = await client.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    );
    const tableNames = res.rows.map((r) => r.name);

    for (const expected of [
      'chat_messages',
      'conversations',
      'courses',
      'invites',
      'journal_entries',
      'plan_revisions',
      'usage_events',
      'user_quotas',
      'user_sessions',
      'users'
    ]) {
      assert.ok(tableNames.includes(expected), `expected table ${expected} to exist`);
    }

    const now = new Date().toISOString();
    await db.insert(users).values({
      id: 'u-1',
      email: 'test@stride.local',
      passwordHash: 'salt:hash',
      tier: 'owner',
      createdAt: now,
      updatedAt: now
    });
    await db.insert(userQuotas).values({
      userId: 'u-1',
      maxCourses: null,
      monthlyTokenLimit: null,
      tokensUsedPeriod: 0,
      periodResetAt: now
    });

    const [found] = await db.select().from(users).where(eq(users.id, 'u-1'));
    assert.equal(found.email, 'test@stride.local');
    assert.equal(found.tier, 'owner');
  } finally {
    client.close();
  }
});
