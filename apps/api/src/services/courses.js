import crypto from 'node:crypto';
import { eq, and, desc } from 'drizzle-orm';
import { validateCourse, loadKoalaSamplerFixture, ArtifactSchema } from '@stride/schema';
import { courses, planRevisions, journalEntries } from '../db/schema.js';
import { assertCanCreateCourse } from './quota.js';
import { createJournalEntry, listJournalEntries } from './journal.js';

function rowToCourse(row) {
  return JSON.parse(row.dataJson);
}

function summarizeCourse(row) {
  const c = rowToCourse(row);
  const allSessions = c.modules.flatMap((m) => m.sessions);
  const completedSessions = allSessions.filter((s) => s.status === 'completed').length;
  const targets = [
    ...c.overarchingTargets,
    ...c.modules.flatMap((m) => m.practiceTargets)
  ];
  return {
    id: row.id,
    title: c.title,
    domain: c.domain,
    description: c.description,
    status: c.status,
    version: c.version,
    sourceType: c.sourceType,
    totalModules: c.modules.length,
    totalSessions: allSessions.length,
    completedSessions,
    totalTargets: targets.length,
    completedTargets: targets.filter((t) => t.completed).length,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt
  };
}

function rowToRevision(row) {
  return {
    id: row.id,
    courseId: row.courseId,
    baseVersion: row.baseVersion,
    newVersion: row.newVersion,
    actor: row.actor,
    ...(row.agentId ? { agentId: row.agentId } : {}),
    rationale: row.rationale,
    patchOps: JSON.parse(row.patchOpsJson || '[]'),
    ...(row.previousRecapJson ? { previousRecap: JSON.parse(row.previousRecapJson) } : {}),
    status: row.status,
    createdAt: row.createdAt
  };
}

function findTarget(course, targetId) {
  const top = course.overarchingTargets.find((t) => t.id === targetId);
  if (top) return top;
  for (const mod of course.modules) {
    const t = mod.practiceTargets.find((item) => item.id === targetId);
    if (t) return t;
  }
  return null;
}

export async function listCourses(db, userId) {
  const rows = await db
    .select()
    .from(courses)
    .where(eq(courses.userId, userId))
    .orderBy(desc(courses.updatedAt));
  return rows.map(summarizeCourse);
}

export async function getCourseDetail(db, userId, courseId) {
  const [row] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!row) return null;
  const revRows = await db
    .select()
    .from(planRevisions)
    .where(eq(planRevisions.courseId, courseId))
    .orderBy(desc(planRevisions.createdAt));
  return { course: rowToCourse(row), revisions: revRows.map(rowToRevision) };
}

export async function createCourse(db, user, input, quotaDefaults) {
  const now = new Date().toISOString();
  let candidate;
  if (input && input.course) {
    candidate = {
      ...structuredClone(input.course),
      id: `crs-${crypto.randomUUID()}`,
      userId: user.id,
      version: 1,
      status: 'active',
      createdAt: now,
      updatedAt: now
    };
  } else {
    const title = String(input?.title || '').trim();
    const domain = String(input?.domain || 'general').trim();
    if (!title) {
      return { ok: false, status: 400, code: 'INVALID_COURSE', error: 'Course title is required.' };
    }
    const modId = `mod-${crypto.randomUUID().slice(0, 8)}`;
    candidate = {
      id: `crs-${crypto.randomUUID()}`,
      userId: user.id,
      title,
      domain,
      description: String(input?.description || '').trim(),
      status: 'active',
      version: 1,
      sourceType: input?.sourceType || 'generated',
      recapLearned: 'Course created. Complete your first session to build your recap.',
      recapNext: 'Add sessions and milestones for Week 1.',
      recapUpdatedAt: now,
      overarchingTargets: [],
      modules: [
        {
          id: modId,
          order: 1,
          title: 'Week 1: Getting Started',
          goal: 'Set up your tools and complete your first focused practice session.',
          sessions: [],
          milestones: [],
          practiceTargets: [],
          widgets: []
        }
      ],
      createdAt: now,
      updatedAt: now
    };
  }

  let validated;
  try {
    validated = validateCourse(candidate);
  } catch (err) {
    return { ok: false, status: 400, code: 'INVALID_COURSE', error: err.message };
  }

  return db.transaction(async (tx) => {
    const check = await assertCanCreateCourse(tx, user, quotaDefaults);
    if (!check.ok) return check;
    await tx.insert(courses).values({
      id: validated.id,
      userId: user.id,
      title: validated.title,
      domain: validated.domain,
      status: validated.status,
      version: validated.version,
      dataJson: JSON.stringify(validated),
      createdAt: validated.createdAt,
      updatedAt: validated.updatedAt
    });
    return { ok: true, course: validated };
  });
}

export async function seedKoalaCourse(db, user, quotaDefaults) {
  const now = new Date().toISOString();
  const fixture = loadKoalaSamplerFixture();
  const course = validateCourse({
    ...fixture,
    id: `crs-${crypto.randomUUID()}`,
    userId: user.id,
    version: 1,
    createdAt: now,
    updatedAt: now
  });

  return db.transaction(async (tx) => {
    const check = await assertCanCreateCourse(tx, user, quotaDefaults);
    if (!check.ok) return check;

    await tx.insert(courses).values({
      id: course.id,
      userId: user.id,
      title: course.title,
      domain: course.domain,
      status: course.status,
      version: course.version,
      dataJson: JSON.stringify(course),
      createdAt: course.createdAt,
      updatedAt: course.updatedAt
    });

    await createJournalEntry(tx, user.id, course.id, {
      sessionId: 'koala-w1-d2',
      title: 'Speaker check on Day 2 Techno loop',
      body: 'Offbeat hi-hat sounded sharp at 132 BPM. Try 55% swing in Week 2 and soften velocity.',
      tags: ['mix-note']
    });
    await createJournalEntry(tx, user.id, course.id, {
      sessionId: 'koala-w1-d2',
      title: 'Household sample ideas',
      body: 'Recording a ceramic mug tap gave a tighter transient than the stock rimshot.',
      tags: ['idea']
    });

    return { ok: true, course };
  });
}

export async function replaceCoursePlan(db, userId, courseId, { expectedVersion, course: nextInput, rationale }) {
  const [row] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!row) {
    return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };
  }
  if (!Number.isInteger(expectedVersion) || expectedVersion !== row.version) {
    return {
      ok: false,
      status: 409,
      code: 'VERSION_CONFLICT',
      error: `Expected version ${expectedVersion}, but stored course is at version ${row.version}.`,
      currentVersion: row.version
    };
  }

  const now = new Date().toISOString();
  let validated;
  try {
    validated = validateCourse({
      ...structuredClone(nextInput),
      id: courseId,
      userId,
      version: row.version + 1,
      createdAt: row.createdAt,
      updatedAt: now
    });
  } catch (err) {
    return { ok: false, status: 400, code: 'INVALID_COURSE', error: err.message };
  }

  return db.transaction(async (tx) => {
    const updated = await tx
      .update(courses)
      .set({
        title: validated.title,
        domain: validated.domain,
        status: validated.status,
        version: validated.version,
        dataJson: JSON.stringify(validated),
        updatedAt: now
      })
      .where(and(eq(courses.id, courseId), eq(courses.userId, userId), eq(courses.version, row.version)))
      .returning();
    if (!updated || updated.length === 0) {
      return { ok: false, status: 409, code: 'VERSION_CONFLICT', error: 'Course was updated concurrently.' };
    }

    const rev = {
      id: `rev-${crypto.randomUUID()}`,
      courseId,
      baseVersion: row.version,
      newVersion: validated.version,
      actor: 'user',
      rationale: String(rationale || 'Manual plan update').trim() || 'Manual plan update',
      patchOps: [],
      status: 'applied',
      createdAt: now
    };
    await tx.insert(planRevisions).values({
      id: rev.id,
      courseId,
      baseVersion: rev.baseVersion,
      newVersion: rev.newVersion,
      actor: rev.actor,
      agentId: null,
      rationale: rev.rationale,
      patchOpsJson: '[]',
      previousRecapJson: null,
      status: rev.status,
      createdAt: rev.createdAt
    });

    return { ok: true, course: validated, revision: rev };
  });
}

export async function updateCourseStatus(db, userId, courseId, status) {
  if (!['active', 'completed', 'archived'].includes(status)) {
    return { ok: false, status: 400, code: 'INVALID_STATUS', error: 'Status must be active, completed, or archived.' };
  }
  const [row] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!row) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };

  const current = rowToCourse(row);
  const now = new Date().toISOString();
  const next = { ...current, status, version: row.version + 1, updatedAt: now };
  const updated = await db
    .update(courses)
    .set({ status, version: next.version, dataJson: JSON.stringify(next), updatedAt: now })
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId), eq(courses.version, row.version)))
    .returning();
  if (!updated || updated.length === 0) {
    return { ok: false, status: 409, code: 'VERSION_CONFLICT', error: 'Course was updated concurrently.' };
  }
  return { ok: true, course: next };
}

export async function deleteCourse(db, userId, courseId) {
  const [row] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!row) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };
  await db.delete(courses).where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  return { ok: true };
}

export async function wrapUpSession(db, userId, courseId, sessionId, input = {}) {
  const [row] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!row) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };

  const next = rowToCourse(row);
  const now = new Date().toISOString();
  let targetSession = null;
  let targetMod = null;
  for (const mod of next.modules) {
    const s = mod.sessions.find((item) => item.id === sessionId);
    if (s) {
      targetSession = s;
      targetMod = mod;
      break;
    }
  }
  if (!targetSession) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Session not found.' };

  if (input.markCompleted !== false) {
    const wasCompleted = targetSession.status === 'completed';
    targetSession.status = 'completed';
    if (!wasCompleted || !targetSession.completedAt) {
      targetSession.completedAt = now;
    }
    // Promote next pending session in the course if none is in_progress
    const hasActive = next.modules.some((m) => m.sessions.some((s) => s.status === 'in_progress'));
    if (!hasActive) {
      for (const m of next.modules) {
        const nextPending = m.sessions.find((s) => s.status === 'pending');
        if (nextPending) {
          nextPending.status = 'in_progress';
          break;
        }
      }
    }
  }

  if (Array.isArray(input.milestoneIds) && targetMod) {
    const idSet = new Set(input.milestoneIds);
    for (const ms of targetMod.milestones) {
      if (idSet.has(ms.id)) {
        ms.completed = true;
        ms.completedAt = ms.completedAt || now;
      }
    }
  }

  next.version = row.version + 1;
  next.updatedAt = now;
  const validated = validateCourse(next);

  return db.transaction(async (tx) => {
    const updated = await tx
      .update(courses)
      .set({ version: validated.version, dataJson: JSON.stringify(validated), updatedAt: now })
      .where(and(eq(courses.id, courseId), eq(courses.userId, userId), eq(courses.version, row.version)))
      .returning();
    if (!updated || updated.length === 0) {
      return { ok: false, status: 409, code: 'VERSION_CONFLICT', error: 'Course was updated concurrently.' };
    }

    await tx.insert(planRevisions).values({
      id: `rev-${crypto.randomUUID()}`,
      courseId,
      baseVersion: row.version,
      newVersion: validated.version,
      actor: 'user',
      agentId: null,
      rationale: `Wrapped up ${targetSession.label}: ${targetSession.title}`,
      patchOpsJson: '[]',
      previousRecapJson: null,
      status: 'applied',
      createdAt: now
    });

    let journalEntry = null;
    if (input.journalNote && String(input.journalNote).trim()) {
      const jRes = await createJournalEntry(tx, userId, courseId, {
        sessionId,
        title: `${targetSession.label} wrap-up`,
        body: String(input.journalNote).trim(),
        tags: [input.journalTag || 'reflection']
      });
      if (jRes.ok) journalEntry = jRes.entry;
    }

    return { ok: true, course: validated, journalEntry };
  });
}

export async function addArtifact(db, userId, courseId, targetId, input = {}) {
  const [row] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!row) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };

  const next = rowToCourse(row);
  const target = findTarget(next, targetId);
  if (!target) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Practice target not found.' };

  const now = new Date().toISOString();
  const parsed = ArtifactSchema.safeParse({
    id: `art-${crypto.randomUUID()}`,
    practiceTargetId: targetId,
    title: String(input.title || '').trim(),
    url: input.url && String(input.url).trim() ? String(input.url).trim() : undefined,
    note: input.note ? String(input.note).trim() : undefined,
    createdAt: now
  });
  if (!parsed.success) {
    return { ok: false, status: 400, code: 'INVALID_ARTIFACT', error: parsed.error.message };
  }

  target.artifacts.push(parsed.data);
  target.completed = true;
  target.completedAt = target.completedAt || now;
  next.version = row.version + 1;
  next.updatedAt = now;

  const validated = validateCourse(next);
  const updated = await db
    .update(courses)
    .set({ version: validated.version, dataJson: JSON.stringify(validated), updatedAt: now })
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId), eq(courses.version, row.version)))
    .returning();
  if (!updated || updated.length === 0) {
    return { ok: false, status: 409, code: 'VERSION_CONFLICT', error: 'Course was updated concurrently.' };
  }

  return { ok: true, course: validated, artifact: parsed.data };
}

export async function removeArtifact(db, userId, courseId, targetId, artifactId) {
  const [row] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!row) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };

  const next = rowToCourse(row);
  const target = findTarget(next, targetId);
  if (!target) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Practice target not found.' };

  const idx = target.artifacts.findIndex((a) => a.id === artifactId);
  if (idx === -1) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Artifact not found.' };

  target.artifacts.splice(idx, 1);
  next.version = row.version + 1;
  next.updatedAt = new Date().toISOString();

  const validated = validateCourse(next);
  const updated = await db
    .update(courses)
    .set({ version: validated.version, dataJson: JSON.stringify(validated), updatedAt: validated.updatedAt })
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId), eq(courses.version, row.version)))
    .returning();
  if (!updated || updated.length === 0) {
    return { ok: false, status: 409, code: 'VERSION_CONFLICT', error: 'Course was updated concurrently.' };
  }

  return { ok: true, course: validated };
}

export function courseToMarkdown(course, journalList = []) {
  const lines = [`# ${course.title}`, ''];
  if (course.description) lines.push(course.description, '');
  lines.push(`- **Domain:** ${course.domain}`, `- **Status:** ${course.status}`, `- **Version:** v${course.version}`, '');

  if (course.overarchingTargets.length > 0) {
    lines.push('## Overarching Practice Targets', '');
    for (const t of course.overarchingTargets) {
      lines.push(`- [${t.completed ? 'x' : ' '}] ${t.title}`);
      for (const a of t.artifacts) {
        lines.push(`  - Proof: **${a.title}**${a.url ? ` — ${a.url}` : ''}${a.note ? ` (${a.note})` : ''}`);
      }
    }
    lines.push('');
  }

  for (const mod of course.modules) {
    lines.push(`## ${mod.title}`, '');
    if (mod.goal) lines.push(`*Goal: ${mod.goal}*`, '');
    for (const s of mod.sessions) {
      lines.push(`### ${s.label} — ${s.title} (${s.status})`);
      if (s.goal) lines.push(`Goal: ${s.goal}`);
      for (const r of s.resources) {
        const hint = [r.durationHint, r.timestampHint ? `start ${r.timestampHint}` : ''].filter(Boolean).join(', ');
        lines.push(`- [${r.title}](${r.url}) *(${r.type}${hint ? ` · ${hint}` : ''})*`);
      }
      if (s.exercise) lines.push('', `Exercise: ${s.exercise}`);
      if (s.drills.length > 0) {
        lines.push('', 'Extra Drills:');
        for (const d of s.drills) {
          lines.push(`- [${d.completed ? 'x' : ' '}] **${d.title}:** ${d.description}`);
        }
      }
      lines.push('');
    }
    if (mod.milestones.length > 0) {
      lines.push('**Mini-Milestones:**');
      for (const m of mod.milestones) lines.push(`- [${m.completed ? 'x' : ' '}] ${m.title}`);
      lines.push('');
    }
    if (mod.practiceTargets.length > 0) {
      lines.push('**Practice Targets:**');
      for (const t of mod.practiceTargets) {
        lines.push(`- [${t.completed ? 'x' : ' '}] ${t.title}`);
        for (const a of t.artifacts) {
          lines.push(`  - Proof: **${a.title}**${a.url ? ` — ${a.url}` : ''}${a.note ? ` (${a.note})` : ''}`);
        }
      }
      lines.push('');
    }
  }

  if (journalList.length > 0) {
    lines.push('## Learning Journal', '');
    for (const e of journalList) {
      lines.push(`### ${e.title || 'Note'} (${e.tags.join(', ')})`);
      lines.push(e.body, '');
    }
  }
  return lines.join('\n');
}

export async function exportCourse(db, userId, courseId, format = 'md') {
  const detail = await getCourseDetail(db, userId, courseId);
  if (!detail) return null;
  const journalRes = await listJournalEntries(db, userId, courseId);
  const journalList = journalRes.ok ? journalRes.entries : [];

  if (format === 'json') {
    return {
      contentType: 'application/json; charset=utf-8',
      filename: `${detail.course.id}.json`,
      body: JSON.stringify({ course: detail.course, journal: journalList, revisions: detail.revisions }, null, 2)
    };
  }
  return {
    contentType: 'text/markdown; charset=utf-8',
    filename: `${detail.course.id}.md`,
    body: courseToMarkdown(detail.course, journalList)
  };
}
