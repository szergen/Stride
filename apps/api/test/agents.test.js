import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildApp } from '../src/app.js';
import { seedOwner } from '../src/auth/service.js';
import { usageEvents } from '../src/db/schema.js';
import { loadKoalaSamplerFixture } from '@stride/schema';

function createTempDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stride-agents-api-'));
  return {
    databaseUrl: `file:${path.join(dir, 'test.db')}`,
    cleanup: () => fs.rmSync(dir, { recursive: true, force: true })
  };
}

function cookieHeader(res) {
  const raw = Array.isArray(res.headers['set-cookie'])
    ? res.headers['set-cookie'][0]
    : res.headers['set-cookie'];
  return raw ? raw.split(';')[0] : '';
}

function parseSse(body) {
  const events = [];
  for (const block of body.split('\n\n')) {
    const lines = block.trim().split('\n');
    if (lines.length === 0 || !lines[0]) continue;
    let event = 'message';
    let data = '';
    for (const line of lines) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      if (line.startsWith('data:')) data += line.slice(5).trim();
    }
    if (data) {
      try {
        events.push({ event, data: JSON.parse(data) });
      } catch {
        events.push({ event, data });
      }
    }
  }
  return events;
}

async function setupTwoUsers(app) {
  await seedOwner(app.db, { email: 'owner@stride.test', password: 'owner-password-123' });
  const ownerLogin = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { email: 'owner@stride.test', password: 'owner-password-123' }
  });
  const ownerCookie = cookieHeader(ownerLogin);

  const inv = await app.inject({
    method: 'POST',
    url: '/api/invites',
    headers: { cookie: ownerCookie },
    payload: { maxUses: 5 }
  });
  const freeReg = await app.inject({
    method: 'POST',
    url: '/api/auth/register',
    payload: {
      email: 'free@stride.test',
      password: 'free-password-123',
      inviteCode: inv.json().invite.code
    }
  });
  const freeCookie = cookieHeader(freeReg);
  return { ownerCookie, freeCookie };
}

test('runtime status, plan-architect preview, SSE study-coach chat, patches, recap undo, tenant isolation, and token quota', async () => {
  const tmpDb = createTempDb();
  let mode = 'preview';
  let callIndex = 0;
  let sessionSeq = 0;

  const mockModelClient = {
    async *generateStream() {
      callIndex += 1;

      if (mode === 'preview') {
        const fixture = loadKoalaSamplerFixture();
        yield {
          text: JSON.stringify({
            ...fixture,
            title: 'AI Generated Koala Plan'
          }),
          usage: { inputTokens: 100, outputTokens: 200, totalTokens: 300 }
        };
        return;
      }

      if (mode === 'additive-drill') {
        if (callIndex === 1) {
          yield {
            functionCalls: [
              {
                name: 'propose_plan_patch',
                args: {
                  rationale: 'Add a focused ghost-snare drill for Day 3.',
                  patchOps: [
                    {
                      op: 'add_drills',
                      sessionId: 'koala-w1-d3',
                      drills: [
                        {
                          id: 'coach-drill-ghost-1',
                          title: 'Whisper ghost snare check',
                          description: 'Set step 8 snare velocity to 35% and A/B mute it.',
                          origin: 'agent',
                          completed: false
                        }
                      ]
                    }
                  ]
                }
              }
            ],
            usage: { inputTokens: 100, outputTokens: 40, totalTokens: 140 }
          };
          return;
        }
        yield {
          text: 'Added a ghost-snare drill to Day 3.',
          usage: { inputTokens: 120, outputTokens: 20, totalTokens: 140 }
        };
        return;
      }

      if (mode === 'structural-insert') {
        if (callIndex === 1) {
          sessionSeq += 1;
          const sid = sessionSeq === 1 ? 'coach-sess-swing' : `coach-sess-swing-${sessionSeq}`;
          yield {
            functionCalls: [
              {
                name: 'propose_plan_patch',
                args: {
                  rationale: 'Insert an extra swing practice session in Week 1.',
                  patchOps: [
                    {
                      op: 'insert_session',
                      moduleId: 'koala-w1',
                      session: {
                        id: sid,
                        order: 5,
                        label: `Day ${4 + sessionSeq}`,
                        title: 'Bonus Swing Micro-Timing',
                        estimatedMinutes: 20,
                        resources: [],
                        drills: [],
                        widgets: [],
                        status: 'pending'
                      }
                    }
                  ]
                }
              }
            ],
            usage: { inputTokens: 100, outputTokens: 40, totalTokens: 140 }
          };
          return;
        }
        yield {
          text: 'Proposed a bonus Day 5 session for your review.',
          usage: { inputTokens: 100, outputTokens: 20, totalTokens: 120 }
        };
        return;
      }

      if (mode === 'refresh-recap') {
        yield {
          text: JSON.stringify({
            recapLearned: 'Mastered 132 BPM Techno loop and sampled mug taps.',
            recapNext: 'Lock in the 172 BPM DnB break and ghost snare groove.'
          }),
          usage: { inputTokens: 90, outputTokens: 30, totalTokens: 120 }
        };
        return;
      }

      if (mode === 'throw-error') {
        throw new Error('Upstream Gemini timeout');
      }
    }
  };

  const app = await buildApp({
    databaseUrl: tmpDb.databaseUrl,
    sessionSecret: 'test-secret',
    freeMaxCourses: 1,
    freeMonthlyTokens: 250,
    modelClient: mockModelClient
  });

  try {
    const { ownerCookie, freeCookie } = await setupTwoUsers(app);

    // 1. Runtime status
    const statusRes = await app.inject({
      method: 'GET',
      url: '/api/runtime/status',
      headers: { cookie: ownerCookie }
    });
    assert.equal(statusRes.statusCode, 200);
    const statusJson = statusRes.json();
    assert.equal(statusJson.configured, true);
    assert.ok(statusJson.agents.some((a) => a.id === 'plan-architect'));
    assert.ok(statusJson.agents.some((a) => a.id === 'study-coach'));
    assert.ok(statusJson.skills.some((s) => s.name === 'stride-learning-plan'));

    // 2. Owner seeds Koala course
    const seedRes = await app.inject({
      method: 'POST',
      url: '/api/courses/seed/koala',
      headers: { cookie: ownerCookie }
    });
    assert.equal(seedRes.statusCode, 201);
    const koala = seedRes.json().course;

    // 3. Plan Architect preview (does NOT persist course)
    mode = 'preview';
    callIndex = 0;
    const prevRes = await app.inject({
      method: 'POST',
      url: '/api/courses/generate-preview',
      headers: { cookie: ownerCookie },
      payload: { prompt: 'Build a Koala Sampler course', domainHint: 'music-production' }
    });
    assert.equal(prevRes.statusCode, 200);
    assert.equal(prevRes.json().previewCourse.title, 'AI Generated Koala Plan');
    assert.equal(prevRes.json().usage.totalTokens, 300);

    // Still only 1 course stored for owner
    const coursesAfterPreview = await app.inject({
      method: 'GET',
      url: '/api/courses',
      headers: { cookie: ownerCookie }
    });
    assert.equal(coursesAfterPreview.json().courses.length, 1);

    // 4. Create conversation thread
    const convRes = await app.inject({
      method: 'POST',
      url: `/api/courses/${koala.id}/conversations`,
      headers: { cookie: ownerCookie },
      payload: { title: 'Day 3 rhythm help', sessionId: 'koala-w1-d3' }
    });
    assert.equal(convRes.statusCode, 201);
    const convId = convRes.json().conversation.id;

    // Cross-tenant isolation: free user gets 404 on owner's course/conversation/revisions
    for (const req of [
      { method: 'GET', url: `/api/courses/${koala.id}/conversations` },
      { method: 'POST', url: `/api/courses/${koala.id}/conversations`, payload: { title: 'Nope' } },
      { method: 'GET', url: `/api/conversations/${convId}/messages` },
      { method: 'POST', url: `/api/conversations/${convId}/messages`, payload: { content: 'Hi' } },
      { method: 'DELETE', url: `/api/conversations/${convId}` },
      { method: 'POST', url: `/api/courses/${koala.id}/recap/refresh` }
    ]) {
      const r = await app.inject({ ...req, headers: { cookie: freeCookie } });
      assert.equal(r.statusCode, 404, `expected 404 for ${req.method} ${req.url}, got ${r.statusCode}`);
    }

    // 5. SSE chat turn auto-applies additive add_drills
    mode = 'additive-drill';
    callIndex = 0;
    const sseAdd = await app.inject({
      method: 'POST',
      url: `/api/conversations/${convId}/messages`,
      headers: { cookie: ownerCookie, origin: 'http://localhost:5173' },
      payload: { content: 'Give me an extra ghost snare drill for Day 3' }
    });
    assert.equal(sseAdd.statusCode, 200);
    assert.match(String(sseAdd.headers['content-type']), /text\/event-stream/);
    assert.equal(sseAdd.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(sseAdd.headers['access-control-allow-credentials'], 'true');
    const addEvents = parseSse(sseAdd.body);
    assert.ok(addEvents.some((e) => e.event === 'delta'));
    const revEvt = addEvents.find((e) => e.event === 'revision');
    assert.ok(revEvt);
    assert.equal(revEvt.data.status, 'applied');

    // Verify drill persisted
    const afterAdd = await app.inject({
      method: 'GET',
      url: `/api/courses/${koala.id}`,
      headers: { cookie: ownerCookie }
    });
    const d3 = afterAdd.json().course.modules[0].sessions.find((s) => s.id === 'koala-w1-d3');
    assert.ok(d3.drills.some((d) => d.id === 'coach-drill-ghost-1'));
    const vAfterAdd = afterAdd.json().course.version;

    // 6. SSE chat turn saves structural insert_session as pending_approval
    mode = 'structural-insert';
    callIndex = 0;
    const sseStruct = await app.inject({
      method: 'POST',
      url: `/api/conversations/${convId}/messages`,
      headers: { cookie: ownerCookie },
      payload: { content: 'Add a bonus Day 5 session' }
    });
    assert.equal(sseStruct.statusCode, 200);
    const structEvents = parseSse(sseStruct.body);
    const pendingRev = structEvents.find((e) => e.event === 'revision')?.data;
    assert.equal(pendingRev.status, 'pending_approval');

    // Course version unchanged before approval
    const beforeApply = await app.inject({
      method: 'GET',
      url: `/api/courses/${koala.id}`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(beforeApply.json().course.version, vAfterAdd);

    // Cross-tenant 404 on revision endpoints
    for (const req of [
      { method: 'POST', url: `/api/courses/${koala.id}/revisions/${pendingRev.id}/apply` },
      { method: 'POST', url: `/api/courses/${koala.id}/revisions/${pendingRev.id}/reject` },
      { method: 'POST', url: `/api/courses/${koala.id}/revisions/${pendingRev.id}/undo-recap` }
    ]) {
      const r = await app.inject({ ...req, headers: { cookie: freeCookie } });
      assert.equal(r.statusCode, 404, `expected 404 for ${req.url}`);
    }

    // Apply pending revision succeeds
    const applyRes = await app.inject({
      method: 'POST',
      url: `/api/courses/${koala.id}/revisions/${pendingRev.id}/apply`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(applyRes.statusCode, 200);
    assert.equal(applyRes.json().course.version, vAfterAdd + 1);
    assert.ok(
      applyRes.json().course.modules[0].sessions.some((s) => s.id === 'coach-sess-swing')
    );

    // 7. Stale pending revision fails atomically with 409 STALE_VERSION
    mode = 'structural-insert';
    callIndex = 0;
    const sseStale = await app.inject({
      method: 'POST',
      url: `/api/conversations/${convId}/messages`,
      headers: { cookie: ownerCookie },
      payload: { content: 'Propose another bonus session' }
    });
    const staleRevId = parseSse(sseStale.body).find((e) => e.event === 'revision')?.data.id;

    // Advance version via refresh recap
    mode = 'refresh-recap';
    callIndex = 0;
    const recapRes = await app.inject({
      method: 'POST',
      url: `/api/courses/${koala.id}/recap/refresh`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(recapRes.statusCode, 200);
    assert.equal(recapRes.json().course.recapLearned, 'Mastered 132 BPM Techno loop and sampled mug taps.');
    const recapRevId = recapRes.json().revision.id;

    const applyStale = await app.inject({
      method: 'POST',
      url: `/api/courses/${koala.id}/revisions/${staleRevId}/apply`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(applyStale.statusCode, 409);
    assert.equal(applyStale.json().code, 'STALE_VERSION');

    // Reject stale revision
    const rejectRes = await app.inject({
      method: 'POST',
      url: `/api/courses/${koala.id}/revisions/${staleRevId}/reject`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(rejectRes.statusCode, 200);
    assert.equal(rejectRes.json().revision.status, 'rejected');

    // Undo recap restores previousRecap
    const undoRes = await app.inject({
      method: 'POST',
      url: `/api/courses/${koala.id}/revisions/${recapRevId}/undo-recap`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(undoRes.statusCode, 200);
    assert.equal(undoRes.json().course.recapLearned, koala.recapLearned);

    // Upstream Gemini failure during recap refresh returns structured 502 (not 500)
    mode = 'throw-error';
    callIndex = 0;
    const errRecap = await app.inject({
      method: 'POST',
      url: `/api/courses/${koala.id}/recap/refresh`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(errRecap.statusCode, 502);
    assert.equal(errRecap.json().code, 'AI_ERROR');

    // Verify usage_events rows were logged
    const events = await app.db.select().from(usageEvents);
    assert.ok(events.length >= 4);

    // 8. Free user hits 429 TOKEN_LIMIT_REACHED once monthly budget (250) is consumed
    mode = 'preview';
    callIndex = 0;
    const freePrev1 = await app.inject({
      method: 'POST',
      url: '/api/courses/generate-preview',
      headers: { cookie: freeCookie },
      payload: { prompt: 'My first guitar plan' }
    });
    assert.equal(freePrev1.statusCode, 200); // consumes 300 >= 250 limit

    const freePrev2 = await app.inject({
      method: 'POST',
      url: '/api/courses/generate-preview',
      headers: { cookie: freeCookie },
      payload: { prompt: 'Another plan' }
    });
    assert.equal(freePrev2.statusCode, 429);
    assert.equal(freePrev2.json().code, 'TOKEN_LIMIT_REACHED');
  } finally {
    await app.close();
    tmpDb.cleanup();
  }
});
