import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

export const AgentManifestSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  model: z.string().min(1),
  systemPromptPath: z.string().min(1),
  skills: z.array(z.string().min(1)).default([]),
  mcps: z.array(z.string().min(1)).default([]),
  builtinTools: z.array(z.string().min(1)).default([]),
  outputSchema: z.string().min(1).optional()
});

/**
 * Discovers declarative agents under `<agentsDir>/<id>/agent.json`.
 * Throws descriptively on malformed manifests, missing prompt files, or duplicate IDs.
 */
export function discoverAgents(agentsDir) {
  if (!agentsDir || !fs.existsSync(agentsDir)) return [];

  const entries = fs.readdirSync(agentsDir, { withFileTypes: true });
  const agents = [];
  const seenIds = new Map();

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const folderPath = path.join(agentsDir, entry.name);
    const manifestPath = path.join(folderPath, 'agent.json');
    if (!fs.existsSync(manifestPath)) continue;

    let rawJson;
    try {
      rawJson = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    } catch (err) {
      throw new Error(`Invalid JSON in agent manifest "${manifestPath}": ${err.message}`);
    }

    const parsed = AgentManifestSchema.safeParse(rawJson);
    if (!parsed.success) {
      throw new Error(`Invalid agent manifest "${manifestPath}": ${parsed.error.message}`);
    }

    const manifest = parsed.data;
    if (seenIds.has(manifest.id)) {
      throw new Error(
        `Duplicate agent id "${manifest.id}" found in "${manifestPath}" (already loaded from "${seenIds.get(manifest.id)}").`
      );
    }

    const resolvedPromptPath = path.resolve(folderPath, manifest.systemPromptPath);
    if (!fs.existsSync(resolvedPromptPath)) {
      throw new Error(
        `Agent "${manifest.id}" prompt file not found at "${resolvedPromptPath}" (referenced by "${manifestPath}").`
      );
    }

    const systemPrompt = fs.readFileSync(resolvedPromptPath, 'utf8').trim();
    if (!systemPrompt) {
      throw new Error(`Agent "${manifest.id}" prompt file "${resolvedPromptPath}" is empty.`);
    }

    seenIds.set(manifest.id, manifestPath);
    agents.push({
      ...manifest,
      manifestPath,
      resolvedPromptPath,
      systemPrompt
    });
  }

  return agents;
}
