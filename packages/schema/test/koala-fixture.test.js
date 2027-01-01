import test from 'node:test';
import assert from 'node:assert/strict';
import { loadKoalaSamplerFixture, applyPlanPatch } from '../src/index.js';

test('loads and validates the Koala Sampler fixture faithfully', () => {
  const course = loadKoalaSamplerFixture();

  assert.equal(course.domain, 'music-production');
  assert.equal(course.sourceType, 'gdoc');
  assert.equal(course.overarchingTargets.length, 4);
  assert.equal(course.modules.length, 4);

  const allSessions = course.modules.flatMap((m) => m.sessions);
  assert.equal(allSessions.length, 15);
  assert.ok(allSessions.some((s) => s.label === 'Day 2 & 3'));

  const timestampHints = new Set(
    allSessions
      .flatMap((s) => s.resources)
      .map((r) => r.timestampHint)
      .filter(Boolean)
  );
  assert.ok(timestampHints.has('24:01'));
  assert.ok(timestampHints.has('17:18'));
  assert.ok(timestampHints.has('28:17'));

  const seqWidgets = allSessions
    .flatMap((s) => s.widgets)
    .filter((w) => w.widgetType === 'step-sequencer');
  const bpms = new Set(seqWidgets.map((w) => w.props.bpm));
  assert.ok(bpms.has(132));
  assert.ok(bpms.has(172));

  // Realistic initial progress matching the approved UI mock
  const w1 = course.modules[0];
  assert.equal(w1.sessions[0].status, 'completed');
  assert.equal(w1.sessions[1].status, 'completed');
  assert.equal(w1.sessions[2].status, 'in_progress');
  assert.equal(w1.milestones[0].completed, true);
  assert.equal(w1.milestones[1].completed, true);
  assert.equal(w1.milestones[2].completed, false);
});

test('supports end-to-end non-destructive patching on the Koala fixture', () => {
  const course = loadKoalaSamplerFixture();

  const added = applyPlanPatch(course, {
    baseVersion: course.version,
    actor: 'agent',
    agentId: 'study-coach',
    rationale: 'Add velocity softening drill on D3 and refresh recap.',
    patchOps: [
      {
        op: 'add_drills',
        sessionId: 'koala-w1-d3',
        drills: [
          {
            id: 'koala-w1-d3-drill-agent-1',
            title: 'Soften hi-hat brightness',
            description: 'Roll off high filter slightly to prevent fatigue on speakers.',
            origin: 'agent',
            completed: false
          }
        ]
      },
      {
        op: 'update_recap',
        recapLearned: 'Built 4-bar 132 BPM Techno loop and sampled household hits.',
        recapNext: '172 BPM two-step DnB break plus softer hi-hat drill.'
      }
    ]
  });

  assert.equal(added.ok, true);
  assert.equal(added.course.modules[0].sessions[0].status, 'completed');
  assert.equal(added.course.modules[0].sessions[1].status, 'completed');
  assert.equal(
    added.course.modules[0].sessions[2].drills.some((d) => d.id === 'koala-w1-d3-drill-agent-1'),
    true
  );

  const rejected = applyPlanPatch(added.course, {
    baseVersion: added.course.version,
    actor: 'agent',
    agentId: 'study-coach',
    rationale: 'Should not archive completed Day 2.',
    patchOps: [
      {
        op: 'archive_upcoming_item',
        itemType: 'session',
        itemId: 'koala-w1-d2'
      }
    ]
  });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.code, 'COMPLETED_ITEM_IMMUTABLE');
});
