import crypto from 'node:crypto';
import { eq, and, desc, asc } from 'drizzle-orm';
import { validateCourse, applyPlanPatch } from '@stride/schema';
import { runAgentTurn } from '@stride/runtime';
import { courses, conversations, chatMessages, planRevisions, journalEntries } from '../db/schema.js';
import { assertCanCreateCourse, assertCanUseTokens, recordTokenUsage } from './quota.js';
import { createCoachBuiltinTools } from './coach-tools.js';

function rowToConversation(row) {
  return {
    id: row.id,
    userId: row.userId,
    courseId: row.courseId,
    ...(row.sessionId ? { sessionId: row.sessionId } : {}),
    agentId: row.agentId,
    title: row.title,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

function rowToMessage(row) {
  return {
    id: row.id,
    conversationId: row.conversationId,
    role: row.role,
    content: row.content,
    ...(row.toolCallsJson ? { toolCalls: JSON.parse(row.toolCallsJson) } : {}),
    ...(row.planRevisionId ? { planRevisionId: row.planRevisionId } : {}),
    ...(row.tokenCount !== null && row.tokenCount !== undefined ? { tokenCount: row.tokenCount } : {}),
    createdAt: row.createdAt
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

function stripJsonFence(text) {
  const trimmed = String(text || '').trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

export async function generateCoursePreview(
  db,
  runtime,
  user,
  { prompt = '', markdown = '', domainHint = '' } = {},
  quotaDefaults = {}
) {
  const courseCheck = await assertCanCreateCourse(db, user, quotaDefaults);
  if (!courseCheck.ok) return courseCheck;

  const tokenCheck = await assertCanUseTokens(db, user, quotaDefaults);
  if (!tokenCheck.ok) return tokenCheck;

  if (!runtime.configured) {
    return {
      ok: false,
      status: 503,
      code: 'AI_NOT_CONFIGURED',
      error: 'GEMINI_API_KEY is not configured on the server.'
    };
  }

  const cleanPrompt = String(prompt || '').trim();
  const cleanMd = String(markdown || '').trim();
  if (!cleanPrompt && !cleanMd) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_INPUT',
      error: 'Provide a goal prompt or Markdown/notes content to generate a course.'
    };
  }

  const userParts = [];
  if (domainHint) userParts.push(`Domain hint: ${String(domainHint).trim()}`);
  if (cleanPrompt) userParts.push(`Goal / request:\n${cleanPrompt}`);
  if (cleanMd) userParts.push(`Source Markdown / notes to convert (preserve real links & exercises):\n${cleanMd}`);
  userParts.push('Return only a valid Stride Course JSON object.');

  let turn;
  try {
    turn = await runAgentTurn({
      runtime,
      agentId: 'plan-architect',
      messages: [{ role: 'user', content: userParts.join('\n\n') }],
      userTier: user.tier,
      structuredJson: true
    });
  } catch (err) {
    return {
      ok: false,
      status: err.code === 'AI_NOT_CONFIGURED' ? 503 : 502,
      code: err.code || 'AI_ERROR',
      error: err.message || 'Plan generation failed.'
    };
  }

  await recordTokenUsage(db, {
    userId: user.id,
    courseId: null,
    agentId: 'plan-architect',
    ...turn.usage
  });

  let parsed;
  try {
    parsed = JSON.parse(stripJsonFence(turn.text));
  } catch {
    return {
      ok: false,
      status: 502,
      code: 'INVALID_AI_JSON',
      error: 'The AI response could not be parsed as valid JSON.'
    };
  }

  const now = new Date().toISOString();
  let validated;
  try {
    validated = validateCourse({
      ...parsed,
      id: parsed?.id ? String(parsed.id) : `preview-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      status: 'active',
      version: 1,
      sourceType: cleanMd ? 'markdown' : 'generated',
      recapUpdatedAt: now,
      createdAt: now,
      updatedAt: now
    });
  } catch (err) {
    return {
      ok: false,
      status: 502,
      code: 'INVALID_AI_COURSE',
      error: `Generated course failed schema validation: ${err.message}`
    };
  }

  return { ok: true, previewCourse: validated, usage: turn.usage };
}

export async function listConversations(db, userId, courseId) {
  const [course] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!course) return null;

  const rows = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.courseId, courseId), eq(conversations.userId, userId)))
    .orderBy(desc(conversations.updatedAt));
  return rows.map(rowToConversation);
}

export async function createConversation(db, userId, courseId, { title = '', sessionId = null } = {}) {
  const [course] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!course) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };

  const now = new Date().toISOString();
  const row = {
    id: `conv-${crypto.randomUUID()}`,
    userId,
    courseId,
    sessionId: sessionId || null,
    agentId: 'study-coach',
    title: String(title || '').trim() || 'Study Coach thread',
    createdAt: now,
    updatedAt: now
  };
  await db.insert(conversations).values(row);
  return { ok: true, conversation: rowToConversation(row) };
}

export async function getConversationDetail(db, userId, conversationId) {
  const [conv] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)));
  if (!conv) return null;

  const msgs = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.conversationId, conversationId))
    .orderBy(asc(chatMessages.createdAt));

  const revs = await db
    .select()
    .from(planRevisions)
    .where(eq(planRevisions.courseId, conv.courseId))
    .orderBy(desc(planRevisions.createdAt));

  return {
    conversation: rowToConversation(conv),
    messages: msgs.map(rowToMessage),
    revisions: revs.map(rowToRevision)
  };
}

export async function deleteConversation(db, userId, conversationId) {
  const [conv] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)));
  if (!conv) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Conversation not found.' };

  await db.delete(conversations).where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)));
  return { ok: true };
}

export async function runConversationMessageStream({
  db,
  runtime,
  user,
  conversationId,
  content,
  sessionId = null,
  quotaDefaults = {},
  signal = null,
  emit
}) {
  const [conv] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, user.id)));
  if (!conv) {
    return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Conversation not found.' };
  }

  const tokenCheck = await assertCanUseTokens(db, user, quotaDefaults);
  if (!tokenCheck.ok) return tokenCheck;

  if (!runtime.configured) {
    return {
      ok: false,
      status: 503,
      code: 'AI_NOT_CONFIGURED',
      error: 'GEMINI_API_KEY is not configured on the server.'
    };
  }

  const cleanContent = String(content || '').trim();
  if (!cleanContent) {
    return { ok: false, status: 400, code: 'EMPTY_MESSAGE', error: 'Message content is required.' };
  }

  const now = new Date().toISOString();
  const userMsgRow = {
    id: `msg-${crypto.randomUUID()}`,
    conversationId,
    role: 'user',
    content: cleanContent,
    toolCallsJson: null,
    planRevisionId: null,
    tokenCount: null,
    createdAt: now
  };
  await db.insert(chatMessages).values(userMsgRow);

  const historyRows = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.conversationId, conversationId))
    .orderBy(asc(chatMessages.createdAt));

  const contextMessages = historyRows.slice(-16).map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: m.content
  }));

  if (sessionId && contextMessages.length > 0) {
    const lastIdx = contextMessages.length - 1;
    contextMessages[lastIdx] = {
      ...contextMessages[lastIdx],
      content: `[Active session context: ${sessionId}]\n${contextMessages[lastIdx].content}`
    };
  }

  let latestRevision = null;
  const builtinTools = createCoachBuiltinTools({
    db,
    userId: user.id,
    courseId: conv.courseId,
    onRevision: (rev) => {
      latestRevision = rev;
      emit('revision', rev);
    }
  });

  emit('start', { conversationId, userMessageId: userMsgRow.id });

  let recordedTokens = 0;
  try {
    const turn = await runAgentTurn({
      runtime,
      agentId: 'study-coach',
      messages: contextMessages,
      userTier: user.tier,
      builtinTools,
      signal,
      onDelta: (chunk) => emit('delta', { text: chunk }),
      onToolCall: (evt) => emit('tool', { name: evt.name, ok: evt.result?.ok !== false }),
      onUsage: async (roundUsage) => {
        recordedTokens += roundUsage.totalTokens || 0;
        await recordTokenUsage(db, {
          userId: user.id,
          courseId: conv.courseId,
          agentId: 'study-coach',
          ...roundUsage
        });
      }
    });

    if (recordedTokens === 0 && turn.usage.totalTokens > 0) {
      await recordTokenUsage(db, {
        userId: user.id,
        courseId: conv.courseId,
        agentId: 'study-coach',
        ...turn.usage
      });
    }

    const assistantTime = new Date().toISOString();
    const assistantMsgRow = {
      id: `msg-${crypto.randomUUID()}`,
      conversationId,
      role: 'assistant',
      content: turn.text || (latestRevision ? latestRevision.rationale : 'Done.'),
      toolCallsJson: turn.toolEvents.length > 0 ? JSON.stringify(turn.toolEvents.map((e) => ({ name: e.name, ok: e.result?.ok !== false }))) : null,
      planRevisionId: latestRevision?.id || null,
      tokenCount: turn.usage.totalTokens,
      createdAt: assistantTime
    };

    await db.transaction(async (tx) => {
      await tx.insert(chatMessages).values(assistantMsgRow);
      await tx
        .update(conversations)
        .set({ updatedAt: assistantTime, ...(sessionId ? { sessionId } : {}) })
        .where(eq(conversations.id, conversationId));
    });

    emit('usage', turn.usage);
    emit('done', {
      message: rowToMessage(assistantMsgRow),
      ...(latestRevision ? { revision: latestRevision } : {})
    });
    return { ok: true };
  } catch (err) {
    emit('error', { code: err.code || 'AI_ERROR', error: err.message || 'Study Coach failed.' });
    return { ok: false, streamed: true };
  }
}

export async function refreshCourseRecap(db, runtime, user, courseId, quotaDefaults = {}) {
  const [row] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, user.id)));
  if (!row) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };

  const tokenCheck = await assertCanUseTokens(db, user, quotaDefaults);
  if (!tokenCheck.ok) return tokenCheck;

  if (!runtime.configured) {
    return {
      ok: false,
      status: 503,
      code: 'AI_NOT_CONFIGURED',
      error: 'GEMINI_API_KEY is not configured on the server.'
    };
  }

  const course = JSON.parse(row.dataJson);
  const jRows = await db
    .select()
    .from(journalEntries)
    .where(and(eq(journalEntries.courseId, courseId), eq(journalEntries.userId, user.id)))
    .orderBy(desc(journalEntries.createdAt))
    .limit(6);

  const summaryInput = {
    title: course.title,
    modules: course.modules.map((m) => ({
      order: m.order,
      title: m.title,
      sessions: m.sessions.map((s) => ({ label: s.label, title: s.title, status: s.status }))
    })),
    recentJournal: jRows.map((e) => ({ title: e.title, body: e.body, tags: JSON.parse(e.tagsJson || '[]') }))
  };

  let turn;
  try {
    turn = await runAgentTurn({
      runtime,
      agentId: 'study-coach',
      messages: [
        {
          role: 'user',
          content: `Write a crisp Living Recap as JSON ONLY: {"recapLearned": "1-2 sentences", "recapNext": "1-2 sentences"}.\nCourse state:\n${JSON.stringify(summaryInput)}`
        }
      ],
      userTier: user.tier,
      structuredJson: true
    });
  } catch (err) {
    if (err?.usage?.totalTokens > 0) {
      await recordTokenUsage(db, {
        userId: user.id,
        courseId,
        agentId: 'study-coach',
        ...err.usage
      });
    }
    return {
      ok: false,
      status: err.code === 'AI_NOT_CONFIGURED' ? 503 : 502,
      code: err.code || 'AI_ERROR',
      error: err.message || 'Recap refresh failed.'
    };
  }

  await recordTokenUsage(db, {
    userId: user.id,
    courseId,
    agentId: 'study-coach',
    ...turn.usage
  });

  let parsed;
  try {
    parsed = JSON.parse(stripJsonFence(turn.text));
  } catch {
    return { ok: false, status: 502, code: 'INVALID_AI_JSON', error: 'Invalid recap JSON returned.' };
  }

  const recapLearned = String(parsed?.recapLearned || '').trim();
  const recapNext = String(parsed?.recapNext || '').trim();
  if (!recapLearned || !recapNext) {
    return { ok: false, status: 502, code: 'INVALID_RECAP', error: 'AI recap was missing required fields.' };
  }

  const patched = applyPlanPatch(course, {
    baseVersion: course.version,
    actor: 'agent',
    agentId: 'study-coach',
    rationale: 'Refreshed Living Recap',
    patchOps: [{ op: 'update_recap', recapLearned, recapNext }]
  });
  if (!patched.ok) {
    return { ok: false, status: 409, code: patched.code, error: patched.error };
  }

  return db.transaction(async (tx) => {
    const updated = await tx
      .update(courses)
      .set({
        version: patched.course.version,
        dataJson: JSON.stringify(patched.course),
        updatedAt: patched.course.updatedAt
      })
      .where(and(eq(courses.id, courseId), eq(courses.userId, user.id), eq(courses.version, row.version)))
      .returning();
    if (!updated || updated.length === 0) {
      return { ok: false, status: 409, code: 'STALE_VERSION', error: 'Course changed concurrently.' };
    }

    const rev = patched.revision;
    await tx.insert(planRevisions).values({
      id: rev.id,
      courseId,
      baseVersion: rev.baseVersion,
      newVersion: rev.newVersion,
      actor: rev.actor,
      agentId: rev.agentId || 'study-coach',
      rationale: rev.rationale,
      patchOpsJson: JSON.stringify(rev.patchOps),
      previousRecapJson: rev.previousRecap ? JSON.stringify(rev.previousRecap) : null,
      status: 'applied',
      createdAt: rev.createdAt
    });

    return { ok: true, course: patched.course, revision: rev, usage: turn.usage };
  });
}

export async function applyPendingRevision(db, userId, courseId, revisionId) {
  const [courseRow] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!courseRow) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };

  const [revRow] = await db
    .select()
    .from(planRevisions)
    .where(and(eq(planRevisions.id, revisionId), eq(planRevisions.courseId, courseId)));
  if (!revRow) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Revision not found.' };
  if (revRow.status !== 'pending_approval') {
    return { ok: false, status: 409, code: 'REVISION_NOT_PENDING', error: `Revision is already ${revRow.status}.` };
  }

  const currentCourse = JSON.parse(courseRow.dataJson);
  const patchOps = JSON.parse(revRow.patchOpsJson || '[]');
  const result = applyPlanPatch(currentCourse, {
    baseVersion: revRow.baseVersion,
    actor: 'agent',
    agentId: revRow.agentId || 'study-coach',
    rationale: revRow.rationale,
    patchOps
  });
  if (!result.ok) {
    return { ok: false, status: 409, code: result.code, error: result.error };
  }

  return db.transaction(async (tx) => {
    const updated = await tx
      .update(courses)
      .set({
        title: result.course.title,
        domain: result.course.domain,
        status: result.course.status,
        version: result.course.version,
        dataJson: JSON.stringify(result.course),
        updatedAt: result.course.updatedAt
      })
      .where(and(eq(courses.id, courseId), eq(courses.userId, userId), eq(courses.version, courseRow.version)))
      .returning();
    if (!updated || updated.length === 0) {
      return { ok: false, status: 409, code: 'STALE_VERSION', error: 'Course changed concurrently.' };
    }

    const updatedRevRows = await tx
      .update(planRevisions)
      .set({ newVersion: result.course.version, status: 'applied' })
      .where(and(eq(planRevisions.id, revisionId), eq(planRevisions.status, 'pending_approval')))
      .returning();
    if (!updatedRevRows || updatedRevRows.length === 0) {
      const err = new Error('Revision is no longer pending approval.');
      err.code = 'REVISION_NOT_PENDING';
      throw err;
    }

    const updatedRev = {
      ...rowToRevision(revRow),
      newVersion: result.course.version,
      status: 'applied'
    };
    return { ok: true, course: result.course, revision: updatedRev };
  }).catch((err) => {
    if (err?.code === 'REVISION_NOT_PENDING') {
      return { ok: false, status: 409, code: 'REVISION_NOT_PENDING', error: err.message };
    }
    throw err;
  });
}

export async function rejectPendingRevision(db, userId, courseId, revisionId) {
  const [courseRow] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!courseRow) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };

  const [revRow] = await db
    .select()
    .from(planRevisions)
    .where(and(eq(planRevisions.id, revisionId), eq(planRevisions.courseId, courseId)));
  if (!revRow) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Revision not found.' };
  if (revRow.status !== 'pending_approval') {
    return { ok: false, status: 409, code: 'REVISION_NOT_PENDING', error: `Revision is already ${revRow.status}.` };
  }

  await db.update(planRevisions).set({ status: 'rejected' }).where(eq(planRevisions.id, revisionId));
  return { ok: true, revision: { ...rowToRevision(revRow), status: 'rejected' } };
}

export async function undoRecapRevision(db, userId, courseId, revisionId) {
  const [courseRow] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
  if (!courseRow) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Course not found.' };

  const [revRow] = await db
    .select()
    .from(planRevisions)
    .where(and(eq(planRevisions.id, revisionId), eq(planRevisions.courseId, courseId)));
  if (!revRow) return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Revision not found.' };
  if (!revRow.previousRecapJson) {
    return { ok: false, status: 400, code: 'NO_PREVIOUS_RECAP', error: 'This revision has no saved recap snapshot.' };
  }

  const prev = JSON.parse(revRow.previousRecapJson);
  const currentCourse = JSON.parse(courseRow.dataJson);
  const patched = applyPlanPatch(currentCourse, {
    baseVersion: currentCourse.version,
    actor: 'user',
    rationale: 'Undid Living Recap update',
    patchOps: [
      { op: 'update_recap', recapLearned: prev.recapLearned, recapNext: prev.recapNext }
    ]
  });
  if (!patched.ok) {
    return { ok: false, status: 409, code: patched.code, error: patched.error };
  }

  return db.transaction(async (tx) => {
    const updated = await tx
      .update(courses)
      .set({
        version: patched.course.version,
        dataJson: JSON.stringify(patched.course),
        updatedAt: patched.course.updatedAt
      })
      .where(and(eq(courses.id, courseId), eq(courses.userId, userId), eq(courses.version, courseRow.version)))
      .returning();
    if (!updated || updated.length === 0) {
      return { ok: false, status: 409, code: 'STALE_VERSION', error: 'Course changed concurrently.' };
    }

    const rev = patched.revision;
    await tx.insert(planRevisions).values({
      id: rev.id,
      courseId,
      baseVersion: rev.baseVersion,
      newVersion: rev.newVersion,
      actor: rev.actor,
      agentId: null,
      rationale: rev.rationale,
      patchOpsJson: JSON.stringify(rev.patchOps),
      previousRecapJson: rev.previousRecap ? JSON.stringify(rev.previousRecap) : null,
      status: 'applied',
      createdAt: rev.createdAt
    });

    return { ok: true, course: patched.course, revision: rev };
  });
}
