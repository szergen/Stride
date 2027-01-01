import crypto from 'node:crypto';
import { eq, and, desc } from 'drizzle-orm';
import { applyPlanPatch, classifyPatchConfirmation, PlanPatchInputSchema } from '@stride/schema';
import { courses, journalEntries, planRevisions } from '../db/schema.js';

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

export function createCoachBuiltinTools({ db, userId, courseId, onRevision = null }) {
  return {
    get_course_context: {
      description:
        'Reads the authenticated learner course, recent journal entries, and pending plan revisions.',
      parameters: {
        type: 'OBJECT',
        properties: {
          includeJournalLimit: { type: 'INTEGER', description: 'Optional max journal notes (default 10).' }
        }
      },
      execute: async (args) => {
        const [row] = await db
          .select()
          .from(courses)
          .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
        if (!row) return { error: 'Course not found.' };

        const limit = Math.min(20, Math.max(1, Number(args?.includeJournalLimit) || 10));
        const jRows = await db
          .select()
          .from(journalEntries)
          .where(and(eq(journalEntries.courseId, courseId), eq(journalEntries.userId, userId)))
          .orderBy(desc(journalEntries.createdAt))
          .limit(limit);

        const rRows = await db
          .select()
          .from(planRevisions)
          .where(and(eq(planRevisions.courseId, courseId), eq(planRevisions.status, 'pending_approval')))
          .orderBy(desc(planRevisions.createdAt));

        return {
          course: JSON.parse(row.dataJson),
          journal: jRows.map((e) => ({
            id: e.id,
            sessionId: e.sessionId,
            title: e.title,
            body: e.body,
            tags: JSON.parse(e.tagsJson || '[]'),
            createdAt: e.createdAt
          })),
          pendingRevisions: rRows.map(rowToRevision)
        };
      }
    },

    propose_plan_patch: {
      description:
        'Validates and applies (additive) or stages for approval (structural) non-destructive plan patch operations.',
      parameters: {
        type: 'OBJECT',
        required: ['rationale', 'patchOps'],
        properties: {
          rationale: { type: 'STRING', description: 'Concise reason for the update.' },
          patchOps: {
            type: 'ARRAY',
            description: 'Non-destructive patch operations matching @stride/schema PatchOpSchema.',
            items: {
              type: 'OBJECT',
              required: ['op'],
              properties: {
                op: {
                  type: 'STRING',
                  enum: [
                    'add_drills',
                    'add_resource',
                    'insert_session',
                    'update_upcoming_session',
                    'reorder_upcoming_sessions',
                    'add_module',
                    'add_milestone',
                    'add_practice_target',
                    'archive_upcoming_item',
                    'update_recap'
                  ]
                },
                sessionId: { type: 'STRING' },
                moduleId: { type: 'STRING' },
                position: { type: 'INTEGER' },
                drills: { type: 'ARRAY', items: { type: 'OBJECT', properties: { id: { type: 'STRING' }, title: { type: 'STRING' }, description: { type: 'STRING' }, origin: { type: 'STRING' }, completed: { type: 'BOOLEAN' } } } },
                resource: { type: 'OBJECT', properties: { id: { type: 'STRING' }, title: { type: 'STRING' }, url: { type: 'STRING' }, type: { type: 'STRING' }, durationHint: { type: 'STRING' }, timestampHint: { type: 'STRING' }, note: { type: 'STRING' } } },
                session: { type: 'OBJECT', properties: { id: { type: 'STRING' }, order: { type: 'INTEGER' }, label: { type: 'STRING' }, title: { type: 'STRING' }, estimatedMinutes: { type: 'INTEGER' }, goal: { type: 'STRING' }, exercise: { type: 'STRING' }, status: { type: 'STRING' } } },
                patch: { type: 'OBJECT', properties: { label: { type: 'STRING' }, title: { type: 'STRING' }, estimatedMinutes: { type: 'INTEGER' }, goal: { type: 'STRING' }, exercise: { type: 'STRING' } } },
                orderedSessionIds: { type: 'ARRAY', items: { type: 'STRING' } },
                module: { type: 'OBJECT', properties: { id: { type: 'STRING' }, order: { type: 'INTEGER' }, title: { type: 'STRING' }, goal: { type: 'STRING' } } },
                milestone: { type: 'OBJECT', properties: { id: { type: 'STRING' }, title: { type: 'STRING' }, moduleId: { type: 'STRING' }, completed: { type: 'BOOLEAN' } } },
                practiceTarget: { type: 'OBJECT', properties: { id: { type: 'STRING' }, title: { type: 'STRING' }, description: { type: 'STRING' }, scope: { type: 'STRING' }, moduleId: { type: 'STRING' }, completed: { type: 'BOOLEAN' } } },
                itemType: { type: 'STRING', enum: ['session', 'drill', 'milestone', 'practiceTarget'] },
                itemId: { type: 'STRING' },
                recapLearned: { type: 'STRING' },
                recapNext: { type: 'STRING' }
              }
            }
          }
        }
      },
      execute: async (args) => {
        const [row] = await db
          .select()
          .from(courses)
          .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
        if (!row) return { ok: false, code: 'NOT_FOUND', error: 'Course not found.' };

        const currentCourse = JSON.parse(row.dataJson);
        const rationale = String(args?.rationale || '').trim();
        const patchOps = Array.isArray(args?.patchOps) ? args.patchOps : [];

        const validatedInput = PlanPatchInputSchema.safeParse({
          baseVersion: currentCourse.version,
          actor: 'agent',
          agentId: 'study-coach',
          rationale,
          patchOps
        });
        if (!validatedInput.success) {
          return { ok: false, code: 'INVALID_PATCH', error: validatedInput.error.message };
        }

        const dryRun = applyPlanPatch(currentCourse, validatedInput.data);
        if (!dryRun.ok) {
          return dryRun;
        }

        const mode = classifyPatchConfirmation(validatedInput.data.patchOps);
        const now = new Date().toISOString();

        if (mode === 'auto_apply') {
          const outcome = await db.transaction(async (tx) => {
            const updated = await tx
              .update(courses)
              .set({
                title: dryRun.course.title,
                domain: dryRun.course.domain,
                status: dryRun.course.status,
                version: dryRun.course.version,
                dataJson: JSON.stringify(dryRun.course),
                updatedAt: dryRun.course.updatedAt
              })
              .where(
                and(
                  eq(courses.id, courseId),
                  eq(courses.userId, userId),
                  eq(courses.version, row.version)
                )
              )
              .returning();
            if (!updated || updated.length === 0) {
              return { ok: false, code: 'STALE_VERSION', error: 'Course changed concurrently.' };
            }

            const rev = dryRun.revision;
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
            return { ok: true, mode: 'applied', revision: rev, courseVersion: dryRun.course.version };
          });

          if (outcome.ok && onRevision) onRevision(outcome.revision);
          return outcome;
        }

        // Structural mutation: store as pending_approval without mutating course
        const pendingRev = {
          id: `rev-${crypto.randomUUID()}`,
          courseId,
          baseVersion: row.version,
          newVersion: row.version + 1,
          actor: 'agent',
          agentId: 'study-coach',
          rationale,
          patchOps: validatedInput.data.patchOps,
          status: 'pending_approval',
          createdAt: now
        };

        await db.insert(planRevisions).values({
          id: pendingRev.id,
          courseId,
          baseVersion: pendingRev.baseVersion,
          newVersion: pendingRev.newVersion,
          actor: pendingRev.actor,
          agentId: pendingRev.agentId,
          rationale: pendingRev.rationale,
          patchOpsJson: JSON.stringify(pendingRev.patchOps),
          previousRecapJson: null,
          status: 'pending_approval',
          createdAt: now
        });

        if (onRevision) onRevision(pendingRev);
        return {
          ok: true,
          mode: 'pending_approval',
          revision: pendingRev,
          message: 'Proposal saved for learner review before applying.'
        };
      }
    }
  };
}
