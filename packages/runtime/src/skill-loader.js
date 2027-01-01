import fs from 'node:fs/promises';
import path from 'node:path';

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/**
 * Parses a SKILL.md document with YAML key/value frontmatter.
 * Throws a descriptive error naming filePath if frontmatter or required keys are missing.
 */
export function parseSkillMarkdown(content, filePath) {
  if (typeof content !== 'string') {
    throw new Error(`Invalid SKILL.md content in ${filePath}: expected a string.`);
  }

  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    throw new Error(`Invalid SKILL.md frontmatter in ${filePath}: missing closing or opening "---" fence.`);
  }

  const [, rawFrontmatter, rawBody] = match;
  const fields = {};

  for (const line of rawFrontmatter.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) {
      throw new Error(`Malformed frontmatter line "${trimmed}" in ${filePath}: expected "key: value".`);
    }
    const key = trimmed.slice(0, colonIdx).trim();
    const val = stripQuotes(trimmed.slice(colonIdx + 1));
    if (!key) {
      throw new Error(`Malformed frontmatter line "${trimmed}" in ${filePath}: empty key.`);
    }
    fields[key] = val;
  }

  if (!fields.name) {
    throw new Error(`Invalid SKILL.md in ${filePath}: missing required frontmatter field "name".`);
  }
  if (!fields.description) {
    throw new Error(`Invalid SKILL.md in ${filePath}: missing required frontmatter field "description".`);
  }

  const { name, description, ...metadata } = fields;
  return {
    name,
    description,
    metadata,
    body: rawBody.trim(),
    filePath
  };
}

/**
 * Discovers and parses immediate subdirectories containing SKILL.md.
 * Rejects duplicate skill names and malformed files.
 */
export async function discoverSkills(skillsDir) {
  let entries;
  try {
    entries = await fs.readdir(skillsDir, { withFileTypes: true });
  } catch (err) {
    if (err && err.code === 'ENOENT') return [];
    throw err;
  }

  const skills = [];
  const seenNames = new Map();

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const skillPath = path.join(skillsDir, entry.name, 'SKILL.md');
    let content;
    try {
      content = await fs.readFile(skillPath, 'utf8');
    } catch (err) {
      if (err && err.code === 'ENOENT') continue;
      throw err;
    }

    const parsed = parseSkillMarkdown(content, skillPath);
    if (seenNames.has(parsed.name)) {
      throw new Error(
        `Duplicate skill name "${parsed.name}" found in ${skillPath} (already loaded from ${seenNames.get(parsed.name)}).`
      );
    }
    seenNames.set(parsed.name, skillPath);
    skills.push(parsed);
  }

  return skills.sort((a, b) => a.name.localeCompare(b.name));
}
