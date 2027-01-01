import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadEnvFile } from '../src/env.js';

test('loadEnvFile loads quoted and unquoted keys, ignores comments, and preserves existing env vars', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stride-env-test-'));
  const envFile = path.join(dir, '.env');
  fs.writeFileSync(
    envFile,
    [
      '# comment line',
      '',
      'STRIDE_TEST_PLAIN=hello',
      'STRIDE_TEST_DOUBLE="quoted value"',
      "STRIDE_TEST_SINGLE='single value'",
      'STRIDE_TEST_PRESET=from_file'
    ].join('\n')
  );

  process.env.STRIDE_TEST_PRESET = 'existing_value';
  try {
    const loaded = loadEnvFile(envFile);
    assert.equal(loaded, true);
    assert.equal(process.env.STRIDE_TEST_PLAIN, 'hello');
    assert.equal(process.env.STRIDE_TEST_DOUBLE, 'quoted value');
    assert.equal(process.env.STRIDE_TEST_SINGLE, 'single value');
    assert.equal(process.env.STRIDE_TEST_PRESET, 'existing_value');
  } finally {
    delete process.env.STRIDE_TEST_PLAIN;
    delete process.env.STRIDE_TEST_DOUBLE;
    delete process.env.STRIDE_TEST_SINGLE;
    delete process.env.STRIDE_TEST_PRESET;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
