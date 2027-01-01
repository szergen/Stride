# AGENTS.md — Guide for AI Agents Working on Stride

## What Stride Is

**Stride** is a hosted, responsive (mobile, iPad PWA, desktop) adaptive AI learning dashboard that turns natural-language learning plans (Google Docs, Markdown guides, or prompts) into living dashboards with Instant Resume, Living Recaps, Focused Session Mode, References & Completed History, a Proof Shelf ("Things I Made"), a Learning Journal, manual plan editing, pluggable domain widgets, and a modular Gemini + Skills + MCP backend runtime.

Read [PRODUCT.md](PRODUCT.md) for product truth, [DESIGN.md](DESIGN.md) for the shipped design system, and [docs/specs/2027-01-01-stride-design.md](docs/specs/2027-01-01-stride-design.md) for the approved architecture specification.

## Monorepo Layout

```text
Stride/
├── apps/
│   ├── api/                      # @stride/api — Fastify 4 + Drizzle libSQL API
│   │   ├── src/
│   │   │   ├── db/               # schema.js (10 tables), client.js (createDb, initDb)
│   │   │   ├── auth/             # password.js (scrypt), service.js (invites, sessions, owner seed)
│   │   │   ├── services/         # quota.js, courses.js, journal.js
│   │   │   ├── routes/           # auth.js, courses.js, journal.js
│   │   │   ├── cli/seed-owner.js # Owner account bootstrap CLI
│   │   │   ├── app.js            # buildApp() Fastify factory
│   │   │   └── server.js         # HTTP entrypoint
│   │   └── test/                 # node:test + Fastify inject() integration tests
│   └── web/                      # @stride/web — React 18 + Vite 5 + Tailwind 3 PWA
│       ├── public/               # manifest.webmanifest, icon.svg, sw.js
│       ├── src/
│       │   ├── styles/theme.css  # Enamel Route Map light & dark tokens
│       │   ├── lib/              # api.js, theme.js, route-helpers.js
│       │   ├── widgets/          # Drop-in widgetRegistry.js, WidgetRenderer.jsx, built-in widgets
│       │   ├── components/       # AuthGate, InvitePanel, AppShell, CourseRouteMap, CourseLibrary,
│       │   │                     # CourseHome, SessionMode, ReferencesHistory, JournalProofView,
│       │   │                     # CoachPreviewDrawer
│       │   └── App.jsx           # Root app shell & dev-only ?preview=demo fixture mode
│       └── test/                 # Widget registry unit tests
├── packages/
│   ├── schema/                   # @stride/schema — Zod entities, patch invariant engine, Koala fixture
│   └── runtime/                  # @stride/runtime — SKILL.md loader & stride-learning-plan skill
├── docs/
│   ├── specs/                    # Approved design specifications ONLY
│   ├── architecture/             # Technical contracts & plugin specs
│   └── testing/                  # Manual test plans (<feature>-manual-test.md)
├── scripts/dev.js                # Concurrent dev launcher for @stride/api + @stride/web
├── DESIGN.md                     # Shipped Enamel Route Map design system
├── PRODUCT.md                    # Impeccable product truth
├── .impeccable/surfaces/apps-web.md  # Locked visual direction ("Enamel Route Map")
├── AGENTS.md                     # This file (updated on every feature)
├── llms.txt                      # LLM-readable repository index (served at /llms.txt in M4)
└── README.md                     # Human overview & commands (updated on every feature)
```

## Key Commands

- `npm test` — Runs `node --test` across all workspaces (`@stride/api`, `@stride/web`, `@stride/runtime`, `@stride/schema`).
- `npm run build` — Builds `apps/web` production bundle into `apps/web/dist`.
- `npm run seed:owner` — Bootstraps the owner account using `OWNER_EMAIL` / `OWNER_PASSWORD` from `.env`.
- `npm run dev` — Launches `@stride/api` (`:3001`) and `@stride/web` (`:5173`, proxying `/api`).
- Node version: `20` (`.nvmrc`; compatible with `>=18.15.0`). Plain JavaScript ESM (`"type": "module"`), zero TypeScript build step.

## Implemented Features & Doc Links

- **Core Schema & Non-Destructive Patch Engine (`@stride/schema`):**
  - Docs: [docs/architecture/schema-and-patch-contract.md](docs/architecture/schema-and-patch-contract.md)
  - Manual test plan: [docs/testing/milestone-1-manual-test.md](docs/testing/milestone-1-manual-test.md)
  - Exports: `validateCourse`, all Zod entity schemas, `PatchOpSchema`, `PlanPatchInputSchema`, `classifyPatchConfirmation`, `applyPlanPatch`, `loadKoalaSamplerFixture`.
- **Modular Plugin Runtime & Agents (`@stride/runtime`) — Milestone 3:**
  - Docs: [docs/architecture/agent-plugin-runtime.md](docs/architecture/agent-plugin-runtime.md)
  - Manual test plan: [docs/testing/milestone-3-manual-test.md](docs/testing/milestone-3-manual-test.md)
  - Exports: `parseSkillMarkdown`, `discoverSkills`, `AgentManifestSchema`, `discoverAgents`, `createMcpBridge`, `createRuntime`, `runAgentTurn`.
  - Built-in agents: `plan-architect` (`packages/runtime/agents/plan-architect/`) and `study-coach` (`packages/runtime/agents/study-coach/`).
  - MCP config: [packages/runtime/mcps/mcps.config.json](packages/runtime/mcps/mcps.config.json) (`gdrive` disabled by default, `ownerOnly: true`).
  - Frontend AI UI: `StudyCoachDrawer.jsx` (multi-thread SSE chat + Radix `Dialog` patch review modal), `PluginsPanel.jsx`, `CourseLibrary.jsx` Plan Architect generator/Markdown import, and `CourseHome.jsx` Living Recap Refresh/Undo.
- **Core API (`@stride/api`) — Milestone 2:**
  - Docs: [docs/architecture/api-and-widgets.md](docs/architecture/api-and-widgets.md)
  - Single SQLite/libSQL dialect (`drizzle-orm/libsql`), 10 tables, `scrypt` + SHA-256 cookie sessions, invite-only registration (`403` on invalid/expired/exhausted codes), strict tenant isolation (`404`), free-tier course cap (`402`), optimistic locking on `PUT /api/courses/:id/plan` (`409` + `plan_revisions`), session wrap-up, proof artifacts, Markdown/JSON export, and Journal CRUD.
- **Responsive PWA & Domain Widget Registry (`@stride/web`) — Milestone 2:**
  - Design System: [DESIGN.md](DESIGN.md) · Surface Brief: [.impeccable/surfaces/apps-web.md](.impeccable/surfaces/apps-web.md)
  - Manual test plan: [docs/testing/milestone-2-manual-test.md](docs/testing/milestone-2-manual-test.md)
  - Visual world: **Enamel Route Map** (`wayfinding-cartography-signage-midnight-transit-diagram`), light & dark mode parity, responsive across mobile (`<640px`), tablet (`640px–1023px`), and desktop (`>=1024px`).
  - Widgets (`apps/web/src/widgets/`): `registerBuiltins.js` unconditional Vite `import.meta.glob` auto-discovery into `widgetRegistry.js` (pure ESM helper `registerWidgetsFromModules` + `buildWidgetDemoConfig`), optional self-documenting metadata (`category`, `description`, `demoTitle`, `demoProps`), `WidgetRenderer` unknown/invalid-props fallback cards, built-in `step-sequencer` (Web Audio API synth), `reference-card`, and `practice-timer`.
  - Public Widget & UI Catalog (`/widgets` and `/catalog`): zero-auth route ([WidgetCatalog.jsx](apps/web/src/components/WidgetCatalog.jsx)) showcasing all auto-discovered widgets with live previews + copyable JSON configs, fallback states, and selective `shadcn/ui` / Radix primitives (`apps/web/src/components/ui/`: `Button`, `Badge`, `Tabs`, `Dialog`, `Slider`, `Accordion`, `Tooltip`). Manual test plan: [docs/testing/milestone-2.1-ui-catalog-manual-test.md](docs/testing/milestone-2.1-ui-catalog-manual-test.md).
  - Dev-only visual capture mode: `/?preview=demo` (optional `&view=session`, guarded by `import.meta.env.DEV`) loads the *Koala Sampler* fixture in memory without authentication.

## Strict Repository Rules

1. **No implementation plans in the repo:** Only specs (`docs/specs/`), architecture docs (`docs/architecture/`), and manual test plans (`docs/testing/`) are committed to git. Never commit step-by-step execution/implementation plans.
2. **Never violate completed-item immutability:** Completed sessions, drills, milestones, practice targets, artifacts, and journal entries must never be deleted, overwritten, or un-completed by agent patches. Always route mutations through `applyPlanPatch()`.
3. **Zero gamification:** No XP points, streaks, badges, or confetti in UI copy, schemas, or generated learning plans.
4. **Plugin modularity:** Add skills as self-contained `<name>/SKILL.md` folders under `packages/runtime/skills/`, and domain widgets as `<name>/index.jsx` folders under `apps/web/src/widgets/`. Future agents (`agents/`) and MCPs (`mcps/`) follow the same declarative drop-in pattern.
5. **Per-Feature Definition of Done:** Every developed feature must:
   - Update `README.md` (feature summary, usage, or env vars).
   - Update `AGENTS.md` (feature summary and pointers to files/docs).
   - Add or update a manual test plan in `docs/testing/<feature>-manual-test.md` (covering mobile, tablet, and desktop whenever UI is affected).
   - Pass `npm test` with zero failures.
