import crypto from 'node:crypto';
import { eq, and, desc } from 'drizzle-orm';
import { JournalEntrySchema } from '@stride/schema';
import { journalEntries, courses } from '../db/schema.js';

function rowToEntry(row) {
  return {
    id: row.id,
    courseId: row.courseId,
    ...(row.sessionId ? { sessionId: row.sessionId } : {}),
    ...(row.title ? { title: row.title } : {}),
    body: row.body,
    tags: JSON.parse(row.tagsJson || '[]'),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

async function ownsCourse(db, userId, courseId) {
  const [row] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  return Boolean(row);
}

export async function listJournalEntries(db, userId, courseId, filters = {}) {
  if (!(await ownsCourse(db, userId, courseId))) {
    return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };
  }
  const rows = await db
    .select()
    .from(journalEntries)
    .where(and(eq(journalEntries.courseId, courseId), eq(journalEntries.userId, userId)))
    .orderBy(desc(journalEntries.createdAt));

  let entries = rows.map(rowToEntry);
  if (filters.tag) {
    entries = entries.filter((e) => e.tags.includes(filters.tag));
  }
  if (filters.sessionId) {
    entries = entries.filter((e) => e.sessionId === filters.sessionId);
  }
  if (filters.q) {
    const q = String(filters.q).trim().toLowerCase();
    if (q) {
      entries = entries.filter(
        (e) =>
          (e.title || '').toLowerCase().includes(q) ||
          e.body.toLowerCase().includes(q)
      );
    }
  }
  return { ok: true, entries };
}

export async function createJournalEntry(db, userId, courseId, input = {}) {
  if (!(await ownsCourse(db, userId, courseId))) {
    return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };
  }
  const now = new Date().toISOString();
  const parsed = JournalEntrySchema.safeParse({
    id: `jrn-${crypto.randomUUID()}`,
    courseId,
    sessionId: input.sessionId || undefined,
    title: input.title ? String(input.title).trim() : undefined,
    body: String(input.body || '').trim(),
    tags: Array.isArray(input.tags) ? input.tags : [],
    createdAt: now,
    updatedAt: now
  });
  if (!parsed.success) {
    return { ok: false, status: 400, code: 'INVALID_JOURNAL_ENTRY', error: parsed.error.message };
  }
  const e = parsed.data;
  await db.insert(journalEntries).values({
    id: e.id,
    userId,
    courseId: e.courseId,
    sessionId: e.sessionId || null,
    title: e.title || null,
    body: e.body,
    tagsJson: JSON.stringify(e.tags),
    createdAt: e.createdAt,
    updatedAt: e.updatedAt
  });
  return { ok: true, entry: e };
}

export async function updateJournalEntry(db, userId, entryId, input = {}) {
  const [existing] = await db
    .select()
    .from(journalEntries)
    .where(and(eq(journalEntries.id, entryId), eq(journalEntries.userId, userId)));
  if (!existing) {
    return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Journal entry not found.' };
  }
  const current = rowToEntry(existing);
  const now = new Date().toISOString();
  const parsed = JournalEntrySchema.safeParse({
    ...current,
    ...(input.title !== undefined ? { title: input.title ? String(input.title).trim() : undefined } : {}),
    ...(input.body !== undefined ? { body: String(input.body).trim() } : {}),
    ...(input.tags !== undefined ? { tags: input.tags } : {}),
    ...(input.sessionId !== undefined ? { sessionId: input.sessionId || undefined } : {}),
    updatedAt: now
  });
  if (!parsed.success) {
    return { ok: false, status: 400, code: 'INVALID_JOURNAL_ENTRY', error: parsed.error.message };
  }
  const e = parsed.data;
  await db
    .update(journalEntries)
    .set({
      sessionId: e.sessionId || null,
      title: e.title || null,
      body: e.body,
      tagsJson: JSON.stringify(e.tags),
      updatedAt: e.updatedAt
    })
    .where(and(eq(journalEntries.id, entryId), eq(journalEntries.userId, userId)));
  return { ok: true, entry: e };
}

export async function deleteJournalEntry(db, userId, entryId) {
  const [existing] = await db
    .select({ id: journalEntries.id })
    .from(journalEntries)
    .where(and(eq(journalEntries.id, entryId), eq(journalEntries.userId, userId)));
  if (!existing) {
    return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Journal entry not found.' };
  }
  await db
    .delete(journalEntries)
    .where(and(eq(journalEntries.id, entryId), eq(journalEntries.userId, userId)));
  return { ok: true };
}
