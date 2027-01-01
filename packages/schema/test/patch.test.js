import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyPatchConfirmation,
  applyPlanPatch
} from '../src/index.js';

function makeCourseFixture() {
  return {
    id: 'course-1',
    userId: 'user-owner',
    title: 'Koala Sampler Demo',
    domain: 'music-production',
    description: 'Patch engine test course.',
    status: 'active',
    version: 3,
    sourceType: 'generated',
    recapLearned: 'Built Techno loop.',
    recapNext: 'Build DnB loop.',
    recapUpdatedAt: '2027-01-01T18:00:00.000Z',
    overarchingTargets: [
      {
        id: 'target-course-1',
        title: 'Publish first track',
        scope: 'course',
        completed: false,
        artifacts: []
      }
    ],
    modules: [
      {
        id: 'mod-1',
        order: 1,
        title: 'Week 1',
        goal: 'Foundations',
        sessions: [
          {
            id: 'sess-done',
            order: 1,
            label: 'Day 1',
            title: 'Completed Setup',
            estimatedMinutes: 25,
            resources: [],
            drills: [
              { id: 'drill-done', title: 'Done Drill', description: 'Already finished', origin: 'plan', completed: true, completedAt: '2027-01-01T10:00:00.000Z' }
            ],
            widgets: [],
            status: 'completed',
            completedAt: '2027-01-01T11:00:00.000Z'
          },
          {
            id: 'sess-active',
            order: 2,
            label: 'Day 2',
            title: 'Active Session',
            estimatedMinutes: 35,
            resources: [],
            drills: [
              { id: 'drill-active-done', title: 'Finished Child Drill', description: 'Locked', origin: 'plan', completed: true, completedAt: '2027-01-01T12:00:00.000Z' }
            ],
            widgets: [],
            status: 'in_progress'
          },
          {
            id: 'sess-pending-1',
            order: 3,
            label: 'Day 3',
            title: 'Pending Session A',
            estimatedMinutes: 30,
            resources: [],
            drills: [],
            widgets: [],
            status: 'pending'
          },
          {
            id: 'sess-pending-2',
            order: 4,
            label: 'Day 4',
            title: 'Pending Session B',
            estimatedMinutes: 25,
            resources: [],
            drills: [],
            widgets: [],
            status: 'pending'
          }
        ],
        milestones: [
          { id: 'ms-done', title: 'Completed milestone', moduleId: 'mod-1', completed: true, completedAt: '2027-01-01T11:00:00.000Z' },
          { id: 'ms-open', title: 'Open milestone', moduleId: 'mod-1', completed: false }
        ],
        practiceTargets: [
          { id: 'pt-done', title: 'Completed target', scope: 'module', moduleId: 'mod-1', completed: true, completedAt: '2027-01-01T11:00:00.000Z', artifacts: [] },
          { id: 'pt-open', title: 'Open target', scope: 'module', moduleId: 'mod-1', completed: false, artifacts: [] }
        ],
        widgets: []
      }
    ],
    createdAt: '2027-01-01T09:00:00.000Z',
    updatedAt: '2027-01-01T12:00:00.000Z'
  };
}

test('classifyPatchConfirmation separates additive vs structural ops', () => {
  assert.equal(
    classifyPatchConfirmation([
      { op: 'add_drills', sessionId: 'sess-pending-1', drills: [] },
      { op: 'add_resource', sessionId: 'sess-pending-1', resource: {} },
      { op: 'update_recap', recapLearned: 'a', recapNext: 'b' }
    ]),
    'auto_apply'
  );

  assert.equal(
    classifyPatchConfirmation([
      { op: 'add_drills', sessionId: 'sess-pending-1', drills: [] },
      { op: 'insert_session', moduleId: 'mod-1', session: {} }
    ]),
    'requires_approval'
  );

  for (const opName of [
    'update_upcoming_session',
    'reorder_upcoming_sessions',
    'add_module',
    'add_milestone',
    'add_practice_target',
    'archive_upcoming_item'
  ]) {
    assert.equal(classifyPatchConfirmation([{ op: opName }]), 'requires_approval');
  }
});

test('applies additive ops without mutating input and stores previousRecap snapshot', () => {
  const original = makeCourseFixture();
  const snapshotBefore = structuredClone(original);

  const result = applyPlanPatch(original, {
    baseVersion: 3,
    actor: 'agent',
    agentId: 'study-coach',
    rationale: 'Add ghost snare drill and refresh recap.',
    patchOps: [
      {
        op: 'add_drills',
        sessionId: 'sess-pending-1',
        drills: [
          { id: 'drill-new-1', title: 'Ghost snare', description: 'Low velocity on step 8.', origin: 'agent', completed: false }
        ]
      },
      {
        op: 'add_resource',
        sessionId: 'sess-pending-1',
        resource: { id: 'res-new-1', title: 'DnB Guide', url: 'https://example.com/dnb', type: 'article' }
      },
      {
        op: 'update_recap',
        recapLearned: 'Mastered Techno loop.',
        recapNext: 'Explore DnB breaks.'
      }
    ]
  });

  assert.equal(result.ok, true);
  assert.deepEqual(original, snapshotBefore);
  assert.equal(result.course.version, 4);
  assert.equal(result.course.recapLearned, 'Mastered Techno loop.');
  assert.equal(result.course.recapNext, 'Explore DnB breaks.');
  assert.equal(result.course.modules[0].sessions[2].drills.length, 1);
  assert.equal(result.course.modules[0].sessions[2].resources.length, 1);
  assert.equal(result.revision.status, 'applied');
  assert.equal(result.revision.baseVersion, 3);
  assert.equal(result.revision.newVersion, 4);
  assert.deepEqual(result.revision.previousRecap, {
    recapLearned: 'Built Techno loop.',
    recapNext: 'Build DnB loop.'
  });
});

test('applies all structural ops cleanly and sets sequential order', () => {
  const course = makeCourseFixture();
  const result = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    agentId: 'study-coach',
    rationale: 'Expand course structure.',
    patchOps: [
      {
        op: 'insert_session',
        moduleId: 'mod-1',
        position: 3,
        session: {
          id: 'sess-inserted',
          order: 99,
          label: 'Day 3.5',
          title: 'Extra Swing Lab',
          estimatedMinutes: 20,
          resources: [],
          drills: [],
          widgets: [],
          status: 'pending'
        }
      },
      {
        op: 'update_upcoming_session',
        sessionId: 'sess-pending-1',
        patch: { title: 'Updated Pending A', estimatedMinutes: 40 }
      },
      {
        op: 'add_milestone',
        moduleId: 'mod-1',
        milestone: { id: 'ms-new', title: 'Test swing 55%', moduleId: 'mod-1', completed: false }
      },
      {
        op: 'add_practice_target',
        moduleId: 'mod-1',
        practiceTarget: { id: 'pt-new', title: 'Share 16-bar sketch', scope: 'module', moduleId: 'mod-1', completed: false, artifacts: [] }
      },
      {
        op: 'add_module',
        module: {
          id: 'mod-2',
          order: 99,
          title: 'Week 2',
          goal: 'Sampling',
          sessions: [],
          milestones: [],
          practiceTargets: [],
          widgets: []
        }
      },
      {
        op: 'archive_upcoming_item',
        itemType: 'session',
        itemId: 'sess-pending-2'
      }
    ]
  });

  assert.equal(result.ok, true);
  assert.equal(result.course.version, 4);
  const w1 = result.course.modules[0];
  assert.equal(w1.sessions.length, 5);
  assert.deepEqual(w1.sessions.map(s => s.order), [1, 2, 3, 4, 5]);
  assert.equal(w1.sessions[2].title, 'Updated Pending A');
  assert.equal(w1.sessions[2].estimatedMinutes, 40);
  assert.equal(w1.sessions[3].title, 'Extra Swing Lab');
  assert.equal(w1.sessions[4].status, 'archived');
  assert.equal(w1.milestones.length, 3);
  assert.equal(w1.practiceTargets.length, 3);
  assert.equal(result.course.modules.length, 2);
  assert.equal(result.course.modules[1].order, 2);
});

test('rejects stale baseVersion with STALE_VERSION', () => {
  const course = makeCourseFixture();
  const result = applyPlanPatch(course, {
    baseVersion: 2,
    actor: 'agent',
    rationale: 'Stale write.',
    patchOps: [{ op: 'update_recap', recapLearned: 'New', recapNext: 'Next' }]
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'STALE_VERSION');
});

test('rejects modifying or archiving completed sessions, drills, milestones, and targets', () => {
  const course = makeCourseFixture();

  const archSess = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Try archiving completed session.',
    patchOps: [{ op: 'archive_upcoming_item', itemType: 'session', itemId: 'sess-done' }]
  });
  assert.equal(archSess.ok, false);
  assert.equal(archSess.code, 'COMPLETED_ITEM_IMMUTABLE');

  const archDrill = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Try archiving completed drill.',
    patchOps: [{ op: 'archive_upcoming_item', itemType: 'drill', itemId: 'drill-done' }]
  });
  assert.equal(archDrill.ok, false);
  assert.equal(archDrill.code, 'COMPLETED_ITEM_IMMUTABLE');

  const archMs = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Try archiving completed milestone.',
    patchOps: [{ op: 'archive_upcoming_item', itemType: 'milestone', itemId: 'ms-done' }]
  });
  assert.equal(archMs.ok, false);
  assert.equal(archMs.code, 'COMPLETED_ITEM_IMMUTABLE');

  const archPt = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Try archiving completed target.',
    patchOps: [{ op: 'archive_upcoming_item', itemType: 'practiceTarget', itemId: 'pt-done' }]
  });
  assert.equal(archPt.ok, false);
  assert.equal(archPt.code, 'COMPLETED_ITEM_IMMUTABLE');
});

test('allows additive ops on in_progress session while forbidding rewrite/archive', () => {
  const course = makeCourseFixture();

  const okAdditive = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    agentId: 'study-coach',
    rationale: 'Add drill while in progress.',
    patchOps: [
      {
        op: 'add_drills',
        sessionId: 'sess-active',
        drills: [{ id: 'drill-inprog-new', title: 'Filter sweep', description: 'Try low-pass.', origin: 'agent', completed: false }]
      }
    ]
  });
  assert.equal(okAdditive.ok, true);
  assert.equal(okAdditive.course.modules[0].sessions[1].drills.length, 2);
  assert.equal(okAdditive.course.modules[0].sessions[1].drills[0].completed, true);

  const badRewrite = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Try rewriting in_progress session.',
    patchOps: [{ op: 'update_upcoming_session', sessionId: 'sess-active', patch: { title: 'Overwritten' } }]
  });
  assert.equal(badRewrite.ok, false);
  assert.equal(badRewrite.code, 'IN_PROGRESS_REWRITE_FORBIDDEN');

  const badArchive = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Try archiving in_progress session.',
    patchOps: [{ op: 'archive_upcoming_item', itemType: 'session', itemId: 'sess-active' }]
  });
  assert.equal(badArchive.ok, false);
  assert.equal(badArchive.code, 'IN_PROGRESS_REWRITE_FORBIDDEN');
});

test('is atomic across multi-op patches when a later op fails', () => {
  const course = makeCourseFixture();
  const snapshot = structuredClone(course);

  const result = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Mixed valid and invalid ops.',
    patchOps: [
      {
        op: 'add_drills',
        sessionId: 'sess-pending-1',
        drills: [{ id: 'drill-temp', title: 'Temp', description: 'Must roll back.', origin: 'agent', completed: false }]
      },
      {
        op: 'archive_upcoming_item',
        itemType: 'session',
        itemId: 'sess-done'
      }
    ]
  });

  assert.equal(result.ok, false);
  assert.equal(result.code, 'COMPLETED_ITEM_IMMUTABLE');
  assert.deepEqual(course, snapshot);
});

test('rejects unsafe reorder_upcoming_sessions operations', () => {
  const course = makeCourseFixture();

  const dropped = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Drop a session.',
    patchOps: [{ op: 'reorder_upcoming_sessions', moduleId: 'mod-1', orderedSessionIds: ['sess-done', 'sess-active', 'sess-pending-1'] }]
  });
  assert.equal(dropped.ok, false);
  assert.equal(dropped.code, 'INVALID_REORDER');

  const dup = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Duplicate id.',
    patchOps: [{ op: 'reorder_upcoming_sessions', moduleId: 'mod-1', orderedSessionIds: ['sess-done', 'sess-active', 'sess-pending-1', 'sess-pending-1'] }]
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.code, 'INVALID_REORDER');

  const unknown = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Unknown id.',
    patchOps: [{ op: 'reorder_upcoming_sessions', moduleId: 'mod-1', orderedSessionIds: ['sess-done', 'sess-active', 'sess-pending-1', 'nope'] }]
  });
  assert.equal(unknown.ok, false);
  assert.equal(unknown.code, 'INVALID_REORDER');

  const movedCompleted = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Move completed session.',
    patchOps: [{ op: 'reorder_upcoming_sessions', moduleId: 'mod-1', orderedSessionIds: ['sess-active', 'sess-done', 'sess-pending-2', 'sess-pending-1'] }]
  });
  assert.equal(movedCompleted.ok, false);
  assert.equal(movedCompleted.code, 'INVALID_REORDER');

  const validReorder = applyPlanPatch(course, {
    baseVersion: 3,
    actor: 'agent',
    rationale: 'Swap upcoming pending sessions only.',
    patchOps: [{ op: 'reorder_upcoming_sessions', moduleId: 'mod-1', orderedSessionIds: ['sess-done', 'sess-active', 'sess-pending-2', 'sess-pending-1'] }]
  });
  assert.equal(validReorder.ok, true);
  assert.deepEqual(validReorder.course.modules[0].sessions.map(s => s.id), ['sess-done', 'sess-active', 'sess-pending-2', 'sess-pending-1']);
});
