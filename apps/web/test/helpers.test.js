import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveCourseStats, safeExternalUrl } from '../src/lib/route-helpers.js';

test('deriveCourseStats handles API course summaries without modules array', () => {
  const stats = deriveCourseStats({
    id: 'crs-1',
    title: 'Koala Sampler',
    totalModules: 4,
    totalSessions: 15,
    completedSessions: 2,
    totalTargets: 8,
    completedTargets: 1
  });
  assert.equal(stats.totalModules, 4);
  assert.equal(stats.totalSessions, 15);
  assert.equal(stats.completedSessions, 2);
  assert.equal(stats.progressPct, 13);
  assert.equal(stats.totalTargets, 8);
  assert.equal(stats.shippedTargets, 1);
});

test('safeExternalUrl allows http/https and rejects javascript/data protocols', () => {
  assert.equal(safeExternalUrl('https://example.com/guide'), 'https://example.com/guide');
  assert.equal(safeExternalUrl('http://www.youtube.com/watch?v=abc'), 'http://www.youtube.com/watch?v=abc');
  assert.equal(safeExternalUrl('javascript:alert(1)'), null);
  assert.equal(safeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(safeExternalUrl(''), null);
});
