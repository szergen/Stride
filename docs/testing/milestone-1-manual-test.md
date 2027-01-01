# Milestone 1 Manual Test Plan — Foundation, Schema & Learning Plan Skill

This manual checklist verifies Milestone 1 deliverables before starting Milestone 2 (`apps/web` and `apps/api`).

> **Note on responsive UI checks:** Milestone 1 ships packages, fixtures, skills, and docs only (no live React app yet). Approved responsive UI mocks (`.impeccable/mocks/index.html` — *Enamel Route Map*) cover desktop (`1440px`), iPad tablet (`820px`), and mobile (`390px`) in light and dark modes and serve as the visual baseline for Milestone 2.

## 1. Automated Test Suite Verification

- [ ] Run `npm test` from the repository root.
- [ ] Confirm `@stride/runtime` passes all `5` tests (`discoverSkills`, metadata parsing, malformed frontmatter error paths, duplicate name rejection, empty directory handling).
- [ ] Confirm `@stride/schema` passes all `15` tests (core entities, duplicate ID rejection, `step-sequencer` validation, unknown `widgetType` fallback, all 10 patch ops, invariants, atomicity, reorder guards, and *Koala Sampler* fixture validation + end-to-end patch test).
- [ ] Confirm exit code is `0` with zero skipped or failing tests.

## 2. *Koala Sampler* Fixture Inspection

- [ ] Compare [`packages/schema/fixtures/koala-sampler-course.json`](../../packages/schema/fixtures/koala-sampler-course.json) against [`packages/schema/fixtures/koala-sampler-plan.md`](../../packages/schema/fixtures/koala-sampler-plan.md).
- [ ] Verify all 4 overarching 4-week practice targets match the source doc.
- [ ] Verify Week 1–4 contain 15 sessions total (Week 3 combines `Day 2 & 3`).
- [ ] Spot-check video timestamp hints (`24:01` Performance Page, `17:18` Sequences/Patterns, `28:17` Mixer & Busses, `25:18` Recording/Exporting).
- [ ] Confirm `step-sequencer` widgets on `W1·D2` (`132` BPM Techno) and `W1·D3` (`172` BPM DnB) match the source exercises.

## 3. `stride-learning-plan` Skill Review

- [ ] Open [`packages/runtime/skills/stride-learning-plan/SKILL.md`](../../packages/runtime/skills/stride-learning-plan/SKILL.md).
- [ ] Confirm YAML frontmatter defines `name: stride-learning-plan` and a clear `description`.
- [ ] Confirm instructions cover all schema entities, unique ID naming rules, curated widget types, zero-gamification tone, and non-destructive patch adaptation.

## 4. AI-Discoverability & Repository Hygiene

- [ ] Open [`AGENTS.md`](../../AGENTS.md), [`llms.txt`](../../llms.txt), and [`README.md`](../../README.md) and confirm every relative file link resolves.
- [ ] Run `git status` and `git ls-files docs/` — verify **no implementation plan** files exist anywhere inside the repository (only `docs/specs/`, `docs/architecture/`, and `docs/testing/`).
- [ ] Confirm `.impeccable/mocks/`, `.impeccable/review/`, `.impeccable/questions/`, `.impeccable/reference/`, and `.superpowers/` stay ignored by git.
