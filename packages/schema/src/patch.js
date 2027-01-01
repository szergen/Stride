import crypto from 'node:crypto';
import { z } from 'zod';
import {
  CourseSchema,
  DrillSchema,
  ResourceSchema,
  SessionSchema,
  ModuleSchema,
  MilestoneSchema,
  PracticeTargetSchema,
  PlanRevisionActorSchema,
  PlanRevisionSchema
} from './entities.js';

const NonEmptyString = z.string().min(1);

const ADDITIVE_OPS = new Set(['add_drills', 'add_resource', 'update_recap']);

const UpcomingSessionPatchSchema = z
  .object({
    label: NonEmptyString.optional(),
    title: NonEmptyString.optional(),
    estimatedMinutes: z.number().int().positive().optional(),
    goal: z.string().optional(),
    exercise: z.string().optional()
  })
  .strict();

export const PatchOpSchema = z.discriminatedUnion('op', [
  z.object({
    op: z.literal('add_drills'),
    sessionId: NonEmptyString,
    drills: z.array(DrillSchema).min(1)
  }),
  z.object({
    op: z.literal('add_resource'),
    sessionId: NonEmptyString,
    resource: ResourceSchema
  }),
  z.object({
    op: z.literal('insert_session'),
    moduleId: NonEmptyString,
    position: z.number().int().min(0).optional(),
    session: SessionSchema
  }),
  z.object({
    op: z.literal('update_upcoming_session'),
    sessionId: NonEmptyString,
    patch: UpcomingSessionPatchSchema
  }),
  z.object({
    op: z.literal('reorder_upcoming_sessions'),
    moduleId: NonEmptyString,
    orderedSessionIds: z.array(NonEmptyString)
  }),
  z.object({
    op: z.literal('add_module'),
    position: z.number().int().min(0).optional(),
    module: ModuleSchema
  }),
  z.object({
    op: z.literal('add_milestone'),
    moduleId: NonEmptyString,
    milestone: MilestoneSchema
  }),
  z.object({
    op: z.literal('add_practice_target'),
    moduleId: z.string().min(1).optional(),
    practiceTarget: PracticeTargetSchema
  }),
  z.object({
    op: z.literal('archive_upcoming_item'),
    itemType: z.enum(['session', 'drill', 'milestone', 'practiceTarget']),
    itemId: NonEmptyString
  }),
  z.object({
    op: z.literal('update_recap'),
    recapLearned: z.string(),
    recapNext: z.string()
  })
]);

export const PlanPatchInputSchema = z.object({
  baseVersion: z.number().int().min(1),
  actor: PlanRevisionActorSchema,
  agentId: z.string().min(1).optional(),
  rationale: NonEmptyString,
  patchOps: z.array(PatchOpSchema).min(1)
});

/**
 * Classifies whether a set of patch ops may auto-apply (pure additive) or
 * requires user preview/approval (contains any structural mutation).
 */
export function classifyPatchConfirmation(patchOps) {
  for (const op of patchOps) {
    if (!ADDITIVE_OPS.has(op.op)) return 'requires_approval';
  }
  return 'auto_apply';
}

function findSessionRef(course, sessionId) {
  for (const mod of course.modules) {
    const index = mod.sessions.findIndex((s) => s.id === sessionId);
    if (index !== -1) return { mod, index, session: mod.sessions[index] };
  }
  return null;
}

function fail(code, error) {
  return { ok: false, code, error };
}

function validateFreshDrill(drill) {
  if (drill.completed || drill.completedAt) {
    return fail('INVALID_PATCH', `New drill "${drill.id}" cannot start as completed.`);
  }
  return null;
}

function validateFreshMilestone(ms) {
  if (ms.completed || ms.completedAt) {
    return fail('INVALID_PATCH', `New milestone "${ms.id}" cannot start as completed.`);
  }
  return null;
}

function validateFreshPracticeTarget(target) {
  if (target.completed || target.completedAt) {
    return fail('INVALID_PATCH', `New practice target "${target.id}" cannot start as completed.`);
  }
  if (target.artifacts.length > 0) {
    return fail('INVALID_PATCH', `New practice target "${target.id}" cannot include pre-attached artifacts.`);
  }
  return null;
}

function validateFreshSession(session) {
  if (session.status !== 'pending' || session.completedAt) {
    return fail('INVALID_PATCH', `Inserted session "${session.id}" must start with pending status.`);
  }
  for (const drill of session.drills) {
    const err = validateFreshDrill(drill);
    if (err) return err;
  }
  return null;
}

function validateFreshModule(mod) {
  for (const session of mod.sessions) {
    const err = validateFreshSession(session);
    if (err) return err;
  }
  for (const ms of mod.milestones) {
    const err = validateFreshMilestone(ms);
    if (err) return err;
  }
  for (const target of mod.practiceTargets) {
    const err = validateFreshPracticeTarget(target);
    if (err) return err;
  }
  return null;
}

function renumber(list) {
  list.forEach((item, idx) => {
    item.order = idx + 1;
  });
}

function findItemRef(course, itemType, itemId) {
  if (itemType === 'session') {
    const found = findSessionRef(course, itemId);
    return found ? { kind: 'session', list: found.mod.sessions, index: found.index, item: found.session } : null;
  }
  if (itemType === 'drill') {
    for (const mod of course.modules) {
      for (const session of mod.sessions) {
        const index = session.drills.findIndex((d) => d.id === itemId);
        if (index !== -1) return { kind: 'drill', session, list: session.drills, index, item: session.drills[index] };
      }
    }
    return null;
  }
  if (itemType === 'milestone') {
    for (const mod of course.modules) {
      const index = mod.milestones.findIndex((m) => m.id === itemId);
      if (index !== -1) return { kind: 'milestone', list: mod.milestones, index, item: mod.milestones[index] };
    }
    return null;
  }
  if (itemType === 'practiceTarget') {
    const topIndex = course.overarchingTargets.findIndex((t) => t.id === itemId);
    if (topIndex !== -1) {
      return { kind: 'practiceTarget', list: course.overarchingTargets, index: topIndex, item: course.overarchingTargets[topIndex] };
    }
    for (const mod of course.modules) {
      const index = mod.practiceTargets.findIndex((t) => t.id === itemId);
      if (index !== -1) return { kind: 'practiceTarget', list: mod.practiceTargets, index, item: mod.practiceTargets[index] };
    }
    return null;
  }
  return null;
}

/**
 * Pure, atomic, non-destructive plan patch engine.
 * Clones the input course before mutation so failed patches never alter the caller's object.
 */
export function applyPlanPatch(course, patchInput) {
  const parsedCourse = CourseSchema.safeParse(course);
  if (!parsedCourse.success) {
    return fail('INVALID_PATCH', `Invalid course input: ${parsedCourse.error.message}`);
  }

  const parsedPatch = PlanPatchInputSchema.safeParse(patchInput);
  if (!parsedPatch.success) {
    return fail('INVALID_PATCH', `Invalid patch input: ${parsedPatch.error.message}`);
  }

  const patch = parsedPatch.data;
  if (patch.baseVersion !== parsedCourse.data.version) {
    return fail(
      'STALE_VERSION',
      `Patch targets version ${patch.baseVersion}, but course is at version ${parsedCourse.data.version}.`
    );
  }

  const next = structuredClone(parsedCourse.data);
  const now = new Date().toISOString();
  let previousRecap;

  for (const op of patch.patchOps) {
    switch (op.op) {
      case 'add_drills': {
        const ref = findSessionRef(next, op.sessionId);
        if (!ref) return fail('NOT_FOUND', `Session "${op.sessionId}" not found.`);
        if (ref.session.status === 'completed') {
          return fail('COMPLETED_ITEM_IMMUTABLE', `Cannot add drills to completed session "${op.sessionId}".`);
        }
        for (const drill of op.drills) {
          const err = validateFreshDrill(drill);
          if (err) return err;
        }
        ref.session.drills.push(...op.drills);
        break;
      }

      case 'add_resource': {
        const ref = findSessionRef(next, op.sessionId);
        if (!ref) return fail('NOT_FOUND', `Session "${op.sessionId}" not found.`);
        if (ref.session.status === 'completed') {
          return fail('COMPLETED_ITEM_IMMUTABLE', `Cannot add resource to completed session "${op.sessionId}".`);
        }
        ref.session.resources.push(op.resource);
        break;
      }

      case 'insert_session': {
        const mod = next.modules.find((m) => m.id === op.moduleId);
        if (!mod) return fail('NOT_FOUND', `Module "${op.moduleId}" not found.`);
        const freshErr = validateFreshSession(op.session);
        if (freshErr) return freshErr;
        const pos = op.position === undefined ? mod.sessions.length : Math.min(op.position, mod.sessions.length);
        for (let i = pos; i < mod.sessions.length; i++) {
          if (mod.sessions[i].status === 'completed') {
            return fail('INVALID_REORDER', `Cannot insert session before completed session "${mod.sessions[i].id}".`);
          }
        }
        mod.sessions.splice(pos, 0, op.session);
        renumber(mod.sessions);
        break;
      }

      case 'update_upcoming_session': {
        const ref = findSessionRef(next, op.sessionId);
        if (!ref) return fail('NOT_FOUND', `Session "${op.sessionId}" not found.`);
        if (ref.session.status === 'completed') {
          return fail('COMPLETED_ITEM_IMMUTABLE', `Completed session "${op.sessionId}" cannot be modified.`);
        }
        if (ref.session.status === 'in_progress') {
          return fail('IN_PROGRESS_REWRITE_FORBIDDEN', `In-progress session "${op.sessionId}" cannot be rewritten structurally.`);
        }
        Object.assign(ref.session, op.patch);
        break;
      }

      case 'reorder_upcoming_sessions': {
        const mod = next.modules.find((m) => m.id === op.moduleId);
        if (!mod) return fail('NOT_FOUND', `Module "${op.moduleId}" not found.`);
        const existingIds = mod.sessions.map((s) => s.id);
        const requestedIds = op.orderedSessionIds;

        if (requestedIds.length !== existingIds.length) {
          return fail('INVALID_REORDER', 'Reordered session list must include every existing session exactly once.');
        }
        const requestedSet = new Set(requestedIds);
        if (requestedSet.size !== existingIds.length || existingIds.some((id) => !requestedSet.has(id))) {
          return fail('INVALID_REORDER', 'Reordered session list contains duplicates or unknown/missing session IDs.');
        }
        for (let i = 0; i < mod.sessions.length; i++) {
          if (mod.sessions[i].status === 'completed' && requestedIds[i] !== mod.sessions[i].id) {
            return fail('INVALID_REORDER', `Completed session "${mod.sessions[i].id}" cannot change position.`);
          }
        }
        const byId = new Map(mod.sessions.map((s) => [s.id, s]));
        mod.sessions = requestedIds.map((id) => byId.get(id));
        renumber(mod.sessions);
        break;
      }

      case 'add_module': {
        const freshErr = validateFreshModule(op.module);
        if (freshErr) return freshErr;
        const pos = op.position === undefined ? next.modules.length : Math.min(op.position, next.modules.length);
        for (let i = pos; i < next.modules.length; i++) {
          if (next.modules[i].sessions.some((s) => s.status === 'completed')) {
            return fail('INVALID_REORDER', `Cannot insert module before module "${next.modules[i].id}" containing completed sessions.`);
          }
        }
        next.modules.splice(pos, 0, op.module);
        renumber(next.modules);
        break;
      }

      case 'add_milestone': {
        const mod = next.modules.find((m) => m.id === op.moduleId);
        if (!mod) return fail('NOT_FOUND', `Module "${op.moduleId}" not found.`);
        const freshErr = validateFreshMilestone(op.milestone);
        if (freshErr) return freshErr;
        mod.milestones.push({ ...op.milestone, moduleId: op.moduleId });
        break;
      }

      case 'add_practice_target': {
        const freshErr = validateFreshPracticeTarget(op.practiceTarget);
        if (freshErr) return freshErr;
        if (op.moduleId) {
          const mod = next.modules.find((m) => m.id === op.moduleId);
          if (!mod) return fail('NOT_FOUND', `Module "${op.moduleId}" not found.`);
          mod.practiceTargets.push({ ...op.practiceTarget, scope: 'module', moduleId: op.moduleId });
        } else {
          const { moduleId: _unused, ...targetWithoutModule } = op.practiceTarget;
          next.overarchingTargets.push({ ...targetWithoutModule, scope: 'course' });
        }
        break;
      }

      case 'archive_upcoming_item': {
        const ref = findItemRef(next, op.itemType, op.itemId);
        if (!ref) return fail('NOT_FOUND', `${op.itemType} "${op.itemId}" not found.`);

        if (ref.kind === 'session') {
          if (ref.item.status === 'completed') {
            return fail('COMPLETED_ITEM_IMMUTABLE', `Completed session "${op.itemId}" cannot be archived.`);
          }
          if (ref.item.status === 'in_progress') {
            return fail('IN_PROGRESS_REWRITE_FORBIDDEN', `In-progress session "${op.itemId}" cannot be archived.`);
          }
          ref.item.status = 'archived';
        } else if (ref.kind === 'drill') {
          if (ref.item.completed) {
            return fail('COMPLETED_ITEM_IMMUTABLE', `Completed drill "${op.itemId}" cannot be archived.`);
          }
          if (ref.session.status === 'completed') {
            return fail('COMPLETED_ITEM_IMMUTABLE', `Drill "${op.itemId}" belongs to a completed session.`);
          }
          if (ref.session.status === 'in_progress') {
            return fail('IN_PROGRESS_REWRITE_FORBIDDEN', `Cannot remove drill "${op.itemId}" from an in-progress session.`);
          }
          ref.list.splice(ref.index, 1);
        } else if (ref.kind === 'milestone') {
          if (ref.item.completed) {
            return fail('COMPLETED_ITEM_IMMUTABLE', `Completed milestone "${op.itemId}" cannot be archived.`);
          }
          ref.list.splice(ref.index, 1);
        } else if (ref.kind === 'practiceTarget') {
          if (ref.item.completed) {
            return fail('COMPLETED_ITEM_IMMUTABLE', `Completed practice target "${op.itemId}" cannot be archived.`);
          }
          if (ref.item.artifacts.length > 0) {
            return fail('COMPLETED_ITEM_IMMUTABLE', `Practice target "${op.itemId}" has attached artifacts and cannot be archived.`);
          }
          ref.list.splice(ref.index, 1);
        }
        break;
      }

      case 'update_recap': {
        if (!previousRecap) {
          previousRecap = {
            recapLearned: next.recapLearned,
            recapNext: next.recapNext
          };
        }
        next.recapLearned = op.recapLearned;
        next.recapNext = op.recapNext;
        next.recapUpdatedAt = now;
        break;
      }

      default:
        return fail('INVALID_PATCH', `Unsupported patch operation.`);
    }
  }

  next.version = parsedCourse.data.version + 1;
  next.updatedAt = now;

  const validated = CourseSchema.safeParse(next);
  if (!validated.success) {
    const dup = validated.error.issues.some((i) => /duplicate id/i.test(i.message));
    return fail(dup ? 'DUPLICATE_ID' : 'INVALID_PATCH', validated.error.message);
  }

  const revision = PlanRevisionSchema.parse({
    id: `rev-${crypto.randomUUID()}`,
    courseId: validated.data.id,
    baseVersion: parsedCourse.data.version,
    newVersion: validated.data.version,
    actor: patch.actor,
    agentId: patch.agentId,
    rationale: patch.rationale,
    patchOps: patch.patchOps,
    previousRecap,
    status: 'applied',
    createdAt: now
  });

  return { ok: true, course: validated.data, revision };
}
