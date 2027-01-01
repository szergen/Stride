import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSkillMarkdown, discoverSkills } from '../src/index.js';

const RUNTIME_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_DIR = path.join(RUNTIME_DIR, 'skills');

test('discovers stride-learning-plan from packages/runtime/skills', async () => {
  const skills = await discoverSkills(SKILLS_DIR);
  const planSkill = skills.find((s) => s.name === 'stride-learning-plan');

  assert.ok(planSkill, 'expected stride-learning-plan skill to be discovered');
  assert.ok(planSkill.description.length > 10);
  for (const entity of [
    'Course',
    'Module',
    'Session',
    'Resource',
    'Drill',
    'Milestone',
    'PracticeTarget',
    'WidgetConfig'
  ]) {
    assert.ok(planSkill.body.includes(entity), `expected SKILL.md body to mention ${entity}`);
  }
});

test('parses optional frontmatter metadata cleanly', () => {
  const parsed = parseSkillMarkdown(
    '---\nname: test-skill\ndescription: "A sample skill"\nversion: 1.0\nauthor: stride\n---\n\n# Body\n\nInstructions here.\n',
    '/fake/SKILL.md'
  );
  assert.equal(parsed.name, 'test-skill');
  assert.equal(parsed.description, 'A sample skill');
  assert.deepEqual(parsed.metadata, { version: '1.0', author: 'stride' });
  assert.match(parsed.body, /Instructions here/);
  assert.equal(parsed.filePath, '/fake/SKILL.md');
});

test('throws descriptive error naming filePath on missing or malformed frontmatter', () => {
  assert.throws(
    () => parseSkillMarkdown('# No frontmatter here', '/tmp/broken-a/SKILL.md'),
    /\/tmp\/broken-a\/SKILL\.md/
  );
  assert.throws(
    () => parseSkillMarkdown('---\ndescription: Missing name\n---\nBody', '/tmp/broken-b/SKILL.md'),
    /\/tmp\/broken-b\/SKILL\.md/
  );
  assert.throws(
    () => parseSkillMarkdown('---\nname: missing-desc\n---\nBody', '/tmp/broken-c/SKILL.md'),
    /\/tmp\/broken-c\/SKILL\.md/
  );
});

test('rejects duplicate skill names across folders', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'stride-skills-dup-'));
  try {
    await fs.mkdir(path.join(tmpDir, 'skill-a'));
    await fs.mkdir(path.join(tmpDir, 'skill-b'));
    const content = '---\nname: dup-skill\ndescription: Duplicate test\n---\nBody';
    await fs.writeFile(path.join(tmpDir, 'skill-a', 'SKILL.md'), content);
    await fs.writeFile(path.join(tmpDir, 'skill-b', 'SKILL.md'), content);
    await assert.rejects(() => discoverSkills(tmpDir), /duplicate skill name/i);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('returns empty array when skills directory has no skill folders', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'stride-skills-empty-'));
  try {
    const skills = await discoverSkills(tmpDir);
    assert.deepEqual(skills, []);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
