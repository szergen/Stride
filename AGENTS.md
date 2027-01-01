# AGENTS.md — Guide for AI Agents Working on Stride

## What Stride Is

**Stride** is a hosted, responsive (mobile, iPad PWA, desktop) adaptive AI learning dashboard that turns natural-language learning plans (Google Docs, Markdown guides, or prompts) into living dashboards with Instant Resume, Living Recaps, Focused Session Mode, References & Completed History, a Proof Shelf ("Things I Made"), a Learning Journal, manual plan editing, pluggable domain widgets, and a modular Gemini + Skills + MCP backend runtime.

Read [PRODUCT.md](PRODUCT.md) for product truth and [docs/specs/2027-01-01-stride-design.md](docs/specs/2027-01-01-stride-design.md) for the approved architecture specification.

## Monorepo Layout

```text
Stride/
├── packages/
│   ├── schema/                   # @stride/schema — Zod entities, patch invariant engine, Koala fixture
│   │   ├── src/
│   │   │   ├── entities.js       # Canonical Zod schemas & validateCourse()
│   │   │   ├── patch.js          # Non-destructive patch contract & applyPlanPatch()
│   │   │   ├── fixtures.js       # loadKoalaSamplerFixture()
│   │   │   └── index.js          # Public package exports
│   │   ├── fixtures/             # Real Koala Sampler source MD + validated JSON seed
│   │   └── test/                 # node:test unit & invariant tests
│   └── runtime/                  # @stride/runtime — Modular plugin runtime (Milestone 1: SKILL.md loader)
│       ├── src/
│       │   ├── skill-loader.js   # parseSkillMarkdown(), discoverSkills()
│       │   └── index.js
│       ├── skills/
│       │   └── stride-learning-plan/SKILL.md
│       └── test/
├── apps/                         # Planned in Milestone 2 (apps/web React+Vite PWA, apps/api Fastify)
├── docs/
│   ├── specs/                    # Approved design specifications ONLY
│   ├── architecture/             # Technical contracts & plugin specs
│   └── testing/                  # Manual test plans (<feature>-manual-test.md)
├── PRODUCT.md                    # Impeccable product truth
├── .impeccable/surfaces/apps-web.md  # Locked visual direction ("Enamel Route Map")
├── AGENTS.md                     # This file (updated on every feature)
├── llms.txt                      # LLM-readable repository index (served at /llms.txt in M4)
└── README.md                     # Human overview & commands (updated on every feature)
```

## Key Commands

- `npm test` — Runs `node --test` across all workspaces (`@stride/schema`, `@stride/runtime`).
- `npm test --workspace=@stride/schema` — Schema, patch engine, and *Koala Sampler* fixture tests.
- `npm test --workspace=@stride/runtime` — Skill loader and `stride-learning-plan` tests.
- Node version: `20` (`.nvmrc`; compatible with `>=18.15.0`). Plain JavaScript ESM (`"type": "module"`), zero TypeScript build step.

## Implemented Features & Doc Links

- **Core Schema & Non-Destructive Patch Engine (`@stride/schema`):**
  - Docs: [docs/architecture/schema-and-patch-contract.md](docs/architecture/schema-and-patch-contract.md)
  - Manual test plan: [docs/testing/milestone-1-manual-test.md](docs/testing/milestone-1-manual-test.md)
  - Exports: `validateCourse`, all Zod entity schemas, `PatchOpSchema`, `PlanPatchInputSchema`, `classifyPatchConfirmation`, `applyPlanPatch`, `loadKoalaSamplerFixture`.
- **Skill Loader & `stride-learning-plan` Skill (`@stride/runtime`):**
  - Skill: [packages/runtime/skills/stride-learning-plan/SKILL.md](packages/runtime/skills/stride-learning-plan/SKILL.md)
  - Loader exports: `parseSkillMarkdown`, `discoverSkills`.
  - Use `stride-learning-plan` whenever generating or converting natural-language learning plans for Stride.
- **UI Design Authority (Pre-Code Mocks Approved):**
  - Product truth: [PRODUCT.md](PRODUCT.md)
  - Surface brief & direction contract: [.impeccable/surfaces/apps-web.md](.impeccable/surfaces/apps-web.md)
  - Visual world: **Enamel Route Map** (`wayfinding-cartography-signage-midnight-transit-diagram`), light & dark mode parity, responsive across mobile (`<640px`), tablet (`640px–1023px`), and desktop (`>=1024px`).

## Strict Repository Rules

1. **No implementation plans in the repo:** Only specs (`docs/specs/`), architecture docs (`docs/architecture/`), and manual test plans (`docs/testing/`) are committed to git. Never commit step-by-step execution/implementation plans.
2. **Never violate completed-item immutability:** Completed sessions, drills, milestones, practice targets, artifacts, and journal entries must never be deleted, overwritten, or un-completed by agent patches. Always route mutations through `applyPlanPatch()`.
3. **Zero gamification:** No XP points, streaks, badges, or confetti in UI copy, schemas, or generated learning plans.
4. **Plugin modularity:** Add skills as self-contained `<name>/SKILL.md` folders under `packages/runtime/skills/`. Future agents (`agents/`), MCPs (`mcps/`), and widgets (`apps/web/src/widgets/`) follow the same declarative drop-in pattern.
5. **Per-Feature Definition of Done:** Every developed feature must:
   - Update `README.md` (feature summary, usage, or env vars).
   - Update `AGENTS.md` (feature summary and pointers to files/docs).
   - Add or update a manual test plan in `docs/testing/<feature>-manual-test.md` (covering mobile, tablet, and desktop whenever UI is affected).
   - Pass `npm test` with zero failures.
