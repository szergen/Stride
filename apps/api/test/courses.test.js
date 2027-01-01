import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildApp } from '../src/app.js';
import { seedOwner } from '../src/auth/service.js';

function createTempDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stride-courses-test-'));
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
  const code = inv.json().invite.code;

  const freeReg = await app.inject({
    method: 'POST',
    url: '/api/auth/register',
    payload: { email: 'free@stride.test', password: 'free-password-123', inviteCode: code }
  });
  const freeCookie = cookieHeader(freeReg);
  return { ownerCookie, freeCookie };
}

test('courses lifecycle, quota cap, optimistic lock, wrap-up, artifacts, export, journal & tenant isolation', async () => {
  const tmpDb = createTempDb();
  const app = await buildApp({
    databaseUrl: tmpDb.databaseUrl,
    sessionSecret: 'test-secret',
    freeMaxCourses: 1,
    freeMonthlyTokens: 150000
  });
  try {
    const { ownerCookie, freeCookie } = await setupTwoUsers(app);

    // Owner seeds Koala Sampler fixture
    const seedRes = await app.inject({
      method: 'POST',
      url: '/api/courses/seed/koala',
      headers: { cookie: ownerCookie }
    });
    assert.equal(seedRes.statusCode, 201);
    const koala = seedRes.json().course;
    assert.equal(koala.domain, 'music-production');
    assert.equal(koala.modules.length, 4);

    // Owner can create a second course (unlimited quota)
    const secondOwner = await app.inject({
      method: 'POST',
      url: '/api/courses',
      headers: { cookie: ownerCookie },
      payload: { title: 'Arduino Basics', domain: 'embedded-hardware', description: 'LEDs & sensors' }
    });
    assert.equal(secondOwner.statusCode, 201);

    // Cross-tenant isolation: free user gets 404 on every owner course endpoint
    for (const req of [
      { method: 'GET', url: `/api/courses/${koala.id}` },
      { method: 'PUT', url: `/api/courses/${koala.id}/plan`, payload: { expectedVersion: koala.version, course: koala } },
      { method: 'PATCH', url: `/api/courses/${koala.id}/status`, payload: { status: 'archived' } },
      { method: 'DELETE', url: `/api/courses/${koala.id}` },
      { method: 'GET', url: `/api/courses/${koala.id}/export?format=md` },
      { method: 'GET', url: `/api/courses/${koala.id}/journal` },
      { method: 'POST', url: `/api/courses/${koala.id}/journal`, payload: { body: 'Intrusion', tags: ['idea'] } },
      { method: 'POST', url: `/api/courses/${koala.id}/sessions/koala-w1-d3/wrap-up`, payload: { markCompleted: true } },
      { method: 'POST', url: `/api/courses/${koala.id}/targets/koala-w1-pt-1/artifacts`, payload: { title: 'Nope' } }
    ]) {
      const res = await app.inject({ ...req, headers: { cookie: freeCookie } });
      assert.equal(res.statusCode, 404, `expected 404 for ${req.method} ${req.url}, got ${res.statusCode}`);
    }

    // Free user quota: 1st course succeeds, archive does NOT reset cap, 2nd returns 402
    const freeFirst = await app.inject({
      method: 'POST',
      url: '/api/courses',
      headers: { cookie: freeCookie },
      payload: { title: 'Spanish A1', domain: 'language' }
    });
    assert.equal(freeFirst.statusCode, 201);
    const freeCourseId = freeFirst.json().course.id;

    const archFree = await app.inject({
      method: 'PATCH',
      url: `/api/courses/${freeCourseId}/status`,
      headers: { cookie: freeCookie },
      payload: { status: 'archived' }
    });
    assert.equal(archFree.statusCode, 200);
    assert.equal(archFree.json().course.version, 2);

    const freeSecond = await app.inject({
      method: 'POST',
      url: '/api/courses',
      headers: { cookie: freeCookie },
      payload: { title: 'Second Course', domain: 'fitness' }
    });
    assert.equal(freeSecond.statusCode, 402);
    assert.equal(freeSecond.json().code, 'COURSE_LIMIT_REACHED');
    assert.equal(freeSecond.json().quota.coursesUsed, 1);

    // Manual plan update: valid version increments version & records revision; stale returns 409
    const edited = structuredClone(koala);
    edited.modules[0].sessions[3].title = 'Live FX Perform (Edited)';
    const putOk = await app.inject({
      method: 'PUT',
      url: `/api/courses/${koala.id}/plan`,
      headers: { cookie: ownerCookie },
      payload: { expectedVersion: koala.version, course: edited, rationale: 'Renamed Day 4' }
    });
    assert.equal(putOk.statusCode, 200);
    assert.equal(putOk.json().course.version, koala.version + 1);
    assert.equal(putOk.json().revision.actor, 'user');

    const putStale = await app.inject({
      method: 'PUT',
      url: `/api/courses/${koala.id}/plan`,
      headers: { cookie: ownerCookie },
      payload: { expectedVersion: koala.version, course: edited }
    });
    assert.equal(putStale.statusCode, 409);
    assert.equal(putStale.json().code, 'VERSION_CONFLICT');

    // Wrap-up session marks complete, ticks milestone, creates journal note
    const wrapRes = await app.inject({
      method: 'POST',
      url: `/api/courses/${koala.id}/sessions/koala-w1-d3/wrap-up`,
      headers: { cookie: ownerCookie },
      payload: {
        markCompleted: true,
        milestoneIds: ['koala-w1-ms-3'],
        journalNote: 'Ghost snare felt great at 172 BPM.',
        journalTag: 'mix-note'
      }
    });
    assert.equal(wrapRes.statusCode, 200);
    const wrappedCourse = wrapRes.json().course;
    assert.equal(wrappedCourse.modules[0].sessions[2].status, 'completed');
    const firstCompletedAt = wrappedCourse.modules[0].sessions[2].completedAt;
    assert.equal(wrappedCourse.modules[0].milestones[2].completed, true);
    assert.equal(wrapRes.json().journalEntry.body, 'Ghost snare felt great at 172 BPM.');

    // Wrapping up an already-completed session preserves its original completedAt timestamp
    const reWrapRes = await app.inject({
      method: 'POST',
      url: `/api/courses/${koala.id}/sessions/koala-w1-d3/wrap-up`,
      headers: { cookie: ownerCookie },
      payload: { markCompleted: true }
    });
    assert.equal(reWrapRes.statusCode, 200);
    assert.equal(reWrapRes.json().course.modules[0].sessions[2].completedAt, firstCompletedAt);

    // Proof Shelf artifact attach & remove
    const artRes = await app.inject({
      method: 'POST',
      url: `/api/courses/${koala.id}/targets/koala-w1-pt-1/artifacts`,
      headers: { cookie: ownerCookie },
      payload: {
        title: 'First 60s FX Jam',
        url: 'https://soundcloud.com/example/fx-jam',
        note: 'Filter sweep before drop.'
      }
    });
    assert.equal(artRes.statusCode, 201);
    const artId = artRes.json().artifact.id;
    assert.equal(artRes.json().course.modules[0].practiceTargets[0].completed, true);

    // Export Markdown & JSON
    const mdRes = await app.inject({
      method: 'GET',
      url: `/api/courses/${koala.id}/export?format=md`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(mdRes.statusCode, 200);
    assert.match(mdRes.body, /Koala Sampler/);
    assert.match(mdRes.body, /First 60s FX Jam/);

    const jsonRes = await app.inject({
      method: 'GET',
      url: `/api/courses/${koala.id}/export?format=json`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(jsonRes.statusCode, 200);
    const backup = jsonRes.json();
    assert.equal(backup.course.id, koala.id);
    assert.equal(backup.journal.length, 3); // 2 seeded + 1 wrap-up note
    assert.ok(backup.revisions.length >= 2);

    // Journal CRUD & filter
    const createNote = await app.inject({
      method: 'POST',
      url: `/api/courses/${koala.id}/journal`,
      headers: { cookie: ownerCookie },
      payload: { title: 'Swing idea', body: 'Test 55% swing.', tags: ['idea'] }
    });
    assert.equal(createNote.statusCode, 201);
    const noteId = createNote.json().entry.id;

    const filtered = await app.inject({
      method: 'GET',
      url: `/api/courses/${koala.id}/journal?tag=idea`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(filtered.json().entries.length, 2); // 1 seeded + 1 new idea
    assert.ok(filtered.json().entries.some((e) => e.id === noteId));

    const updNote = await app.inject({
      method: 'PUT',
      url: `/api/journal/${noteId}`,
      headers: { cookie: ownerCookie },
      payload: { body: 'Test 56% swing on hi-hats.', tags: ['idea', 'mix-note'] }
    });
    assert.equal(updNote.statusCode, 200);
    assert.equal(updNote.json().entry.body, 'Test 56% swing on hi-hats.');

    const delNote = await app.inject({
      method: 'DELETE',
      url: `/api/journal/${noteId}`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(delNote.statusCode, 200);

    // Delete artifact
    const delArt = await app.inject({
      method: 'DELETE',
      url: `/api/courses/${koala.id}/targets/koala-w1-pt-1/artifacts/${artId}`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(delArt.statusCode, 200);
    assert.equal(delArt.json().course.modules[0].practiceTargets[0].artifacts.length, 0);

    // Delete course cascades
    const delCourse = await app.inject({
      method: 'DELETE',
      url: `/api/courses/${koala.id}`,
      headers: { cookie: ownerCookie }
    });
    assert.equal(delCourse.statusCode, 200);

    const listAfter = await app.inject({
      method: 'GET',
      url: '/api/courses',
      headers: { cookie: ownerCookie }
    });
    assert.equal(listAfter.json().courses.length, 1); // only Arduino Basics left
  } finally {
    await app.close();
    tmpDb.cleanup();
  }
});
