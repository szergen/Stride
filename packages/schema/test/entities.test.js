import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCourse,
  WidgetConfigSchema,
  JournalEntrySchema,
  ArtifactSchema,
  ConversationSchema,
  ChatMessageSchema
} from '../src/index.js';

function makeMinimalCourse() {
  return {
    id: 'course-1',
    userId: 'user-owner',
    title: 'Minimal Course',
    domain: 'music-production',
    description: 'Short learning plan for testing.',
    status: 'active',
    version: 1,
    sourceType: 'generated',
    recapLearned: 'Nothing yet.',
    recapNext: 'Start Week 1.',
    recapUpdatedAt: '2027-01-01T18:00:00.000Z',
    overarchingTargets: [
      {
        id: 'target-course-1',
        title: 'Finish first project',
        scope: 'course',
        completed: false,
        artifacts: []
      }
    ],
    modules: [
      {
        id: 'mod-1',
        order: 1,
        title: 'Week 1: Basics',
        goal: 'Get started.',
        sessions: [
          {
            id: 'sess-1',
            order: 1,
            label: 'Day 1',
            title: 'First session',
            estimatedMinutes: 30,
            goal: 'Explore the basics.',
            resources: [
              {
                id: 'res-1',
                title: 'Intro Guide',
                url: 'https://example.com/guide',
                type: 'article'
              }
            ],
            exercise: 'Try one quick exercise.',
            drills: [
              {
                id: 'drill-1',
                title: 'Warmup drill',
                description: 'Repeat twice.',
                origin: 'plan',
                completed: false
              }
            ],
            widgets: [
              {
                id: 'widget-1',
                widgetType: 'step-sequencer',
                title: 'Techno 132 BPM',
                props: {
                  bpm: 132,
                  presetLabel: 'Techno 4/4',
                  tracks: [
                    { name: 'Kick', steps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] }
                  ]
                }
              }
            ],
            status: 'pending'
          }
        ],
        milestones: [
          {
            id: 'ms-1',
            title: 'Completed first exercise',
            moduleId: 'mod-1',
            completed: false
          }
        ],
        practiceTargets: [
          {
            id: 'target-mod-1',
            title: 'Save your first loop',
            scope: 'module',
            moduleId: 'mod-1',
            completed: false,
            artifacts: []
          }
        ],
        widgets: []
      }
    ],
    createdAt: '2027-01-01T18:00:00.000Z',
    updatedAt: '2027-01-01T18:00:00.000Z'
  };
}

test('validates a minimal valid course via validateCourse(input)', () => {
  const input = makeMinimalCourse();
  const parsed = validateCourse(input);
  assert.equal(parsed.id, 'course-1');
  assert.equal(parsed.version, 1);
  assert.equal(parsed.overarchingTargets.length, 1);
  assert.equal(parsed.modules.length, 1);
  assert.equal(parsed.modules[0].sessions.length, 1);
  assert.equal(parsed.modules[0].sessions[0].resources.length, 1);
  assert.equal(parsed.modules[0].sessions[0].drills.length, 1);
  assert.equal(parsed.modules[0].milestones.length, 1);
  assert.equal(parsed.modules[0].practiceTargets.length, 1);
});

test('rejects duplicate entity IDs within a course', () => {
  const dupSession = makeMinimalCourse();
  dupSession.modules[0].sessions.push({
    ...structuredClone(dupSession.modules[0].sessions[0]),
    id: 'sess-1',
    order: 2,
    resources: [{ id: 'res-2', title: 'Other', url: 'https://example.com/2', type: 'article' }],
    drills: [{ id: 'drill-2', title: 'Other', description: 'Other', origin: 'plan', completed: false }],
    widgets: []
  });
  assert.throws(() => validateCourse(dupSession), /duplicate id/i);

  const dupDrill = makeMinimalCourse();
  dupDrill.modules[0].sessions[0].drills.push({
    id: 'drill-1',
    title: 'Second drill same id',
    description: 'Should fail.',
    origin: 'plan',
    completed: false
  });
  assert.throws(() => validateCourse(dupDrill), /duplicate id/i);
});

test('validates step-sequencer widget props strictly', () => {
  const valid = WidgetConfigSchema.parse({
    id: 'w-ok',
    widgetType: 'step-sequencer',
    props: {
      bpm: 132,
      tracks: [{ name: 'Kick', steps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] }]
    }
  });
  assert.equal(valid.props.bpm, 132);

  assert.throws(() => WidgetConfigSchema.parse({
    id: 'w-bad-bpm',
    widgetType: 'step-sequencer',
    props: {
      bpm: 350,
      tracks: [{ name: 'Kick', steps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] }]
    }
  }));

  assert.throws(() => WidgetConfigSchema.parse({
    id: 'w-bad-steps',
    widgetType: 'step-sequencer',
    props: {
      bpm: 132,
      tracks: [{ name: 'Kick', steps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0] }]
    }
  }));
});

test('parses unknown widgetType safely with fallback record props', () => {
  const parsed = WidgetConfigSchema.parse({
    id: 'w1',
    widgetType: 'arduino-pinout',
    props: { board: 'uno' }
  });
  assert.equal(parsed.widgetType, 'arduino-pinout');
  assert.deepEqual(parsed.props, { board: 'uno' });
});

test('validates JournalEntry, Artifact, Conversation, and ChatMessage entities', () => {
  const artifact = ArtifactSchema.parse({
    id: 'art-1',
    practiceTargetId: 'target-course-1',
    title: 'First FX Jam',
    url: 'https://soundcloud.com/example/fx-jam',
    note: 'Recorded live on iPad.',
    createdAt: '2027-01-01T18:10:00.000Z'
  });
  assert.equal(artifact.id, 'art-1');

  const entry = JournalEntrySchema.parse({
    id: 'j-1',
    courseId: 'course-1',
    sessionId: 'sess-1',
    title: 'Hi-hat note',
    body: 'Felt slightly bright on speakers.',
    tags: ['mix-note', 'idea'],
    createdAt: '2027-01-01T18:15:00.000Z',
    updatedAt: '2027-01-01T18:15:00.000Z'
  });
  assert.deepEqual(entry.tags, ['mix-note', 'idea']);

  const conv = ConversationSchema.parse({
    id: 'conv-1',
    userId: 'user-owner',
    courseId: 'course-1',
    sessionId: 'sess-1',
    agentId: 'study-coach',
    title: 'W1 Rhythm Tweaks',
    createdAt: '2027-01-01T18:20:00.000Z',
    updatedAt: '2027-01-01T18:20:00.000Z'
  });
  assert.equal(conv.agentId, 'study-coach');

  const msg = ChatMessageSchema.parse({
    id: 'msg-1',
    conversationId: 'conv-1',
    role: 'assistant',
    content: 'Try softening hi-hat velocity.',
    createdAt: '2027-01-01T18:21:00.000Z'
  });
  assert.equal(msg.role, 'assistant');
});

test('rejects non-http(s) URLs in resources and artifacts to prevent stored XSS', () => {
  const badCourse = makeMinimalCourse();
  badCourse.modules[0].sessions[0].resources[0].url = 'javascript:alert(1)';
  assert.throws(() => validateCourse(badCourse), /http/i);

  badCourse.modules[0].sessions[0].resources[0].url = 'data:text/html,<script>alert(1)</script>';
  assert.throws(() => validateCourse(badCourse), /http/i);

  assert.throws(() => ArtifactSchema.parse({
    id: 'art-xss',
    practiceTargetId: 'target-course-1',
    title: 'Bad link',
    url: 'javascript:alert(1)',
    createdAt: '2027-01-01T18:10:00.000Z'
  }), /http/i);
});
