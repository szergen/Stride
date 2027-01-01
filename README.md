# Stride

**Stride** is an adaptive AI learning dashboard that turns natural-language learning plans (Google Docs, Markdown guides, or prompts) into living, responsive dashboards for mobile, iPad PWA, and desktop.

Instead of hard-coding static checklists or burying progress in long docs, Stride combines Instant Resume, Living Recaps, Focused Session Mode, References & Completed History, a Proof Shelf ("Things I Made"), a Learning Journal, manual plan editing, pluggable domain widgets, and a modular **Gemini + Skills + MCP** backend runtime that adapts upcoming sessions without erasing completed work.

## Status

- **Pre-Code UI Mock Gate:** Approved — **Enamel Route Map** visual world (light & dark mode parity across desktop, iPad tablet, and mobile). See [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md), and [.impeccable/surfaces/apps-web.md](.impeccable/surfaces/apps-web.md).
- **Milestone 1 (Complete):** Monorepo foundation, `@stride/schema` (Zod entities + non-destructive patch engine), real *Koala Sampler* fixture, `@stride/runtime` skill loader + `stride-learning-plan` skill, `AGENTS.md`, `llms.txt`, and Milestone 1 docs.
- **Milestone 2 (Complete):** Full-stack Core App MVP — `@stride/api` (Fastify + Drizzle `libsql`, invite-only auth, owner invites, free-tier quota scaffolding, optimistic-locked plan CRUD, wrap-up, proof artifacts, Markdown/JSON export, journal CRUD) and `@stride/web` (React + Vite + Tailwind PWA implementing *Enamel Route Map*, References & Completed History, Learning Journal & Proof Shelf, pluggable Domain Widget Registry with `step-sequencer` / `reference-card` / `practice-timer`, and honest Milestone 3 Coach Preview Drawer).
- **Milestone 2.1 (Complete):** Public zero-auth **Widget & UI Catalog** (`/widgets`, `/catalog`) auto-rendering all registered domain widgets with live previews and copyable JSON configs, plus selective *Enamel Route Map*-themed `shadcn/ui` / Radix primitives (`apps/web/src/components/ui/`: `Button`, `Badge`, `Tabs`, `Dialog`, `Slider`, `Accordion`, `Tooltip`).
- **Milestone 3 (Complete):** Modular Gemini + Skills + MCP runtime (`@stride/runtime`: `agent-registry`, `mcp-bridge` with graceful degradation & `ownerOnly` gating, `gemini-runner`, `plan-architect`, `study-coach`), live token quotas (`429` + `usage_events`), native user-scoped coach tools (`get_course_context`, `propose_plan_patch`), persistent multi-thread SSE chat drawer, Radix `Dialog` patch diff review modal, explicit Living Recap refresh & undo, Plan Architect AI preview/import, and **Plugins & AI** view.
- **Next — Milestone 4:** Hosted Turso/libSQL production readiness, `/llms.txt` route, outbound Stride MCP server (`packages/mcp-server`), and WebMCP (`navigator.modelContext`).

## Repository Layout

```text
apps/api/                 # @stride/api — Fastify + Drizzle libSQL REST API & invite-only auth
apps/web/                 # @stride/web — React 18 + Vite 5 + Tailwind 3 PWA & widget registry
packages/schema/          # @stride/schema — Zod schemas, patch invariants, Koala Sampler fixture
packages/runtime/         # @stride/runtime — SKILL.md loader & stride-learning-plan skill
docs/specs/               # Approved design specifications
docs/architecture/        # Schema, patch contract, API, and widget architecture docs
docs/testing/             # Manual verification plans
DESIGN.md                 # Documented Enamel Route Map design system
AGENTS.md                 # Guide & rules for AI agents
llms.txt                  # LLM-readable repository index
```

> **Repository rule:** Implementation plans are not stored in this repository — only specs, architecture docs, and manual test plans live under `docs/`.

## Quick Start

Requires Node.js `>=18.15.0` (Node `20` recommended via `.nvmrc`).

```bash
npm install
cp .env.example .env      # Set SESSION_SECRET, OWNER_EMAIL, OWNER_PASSWORD
npm run seed:owner        # Create the owner account in local SQLite/libSQL DB
npm run dev               # Runs API (:3001) and Web (:5173, proxying /api)
```

Useful workspace commands:

```bash
npm test                  # Runs node:test across all workspaces
npm run build             # Builds apps/web production bundle
npm run dev:api           # Starts @stride/api only
npm run dev:web           # Starts @stride/web only
```

## Environment Variables (`.env.example`)

- `NODE_ENV` — `development` or `production` (`Secure` cookie flag enabled in production).
- `PORT`, `CORS_ORIGIN`, `SESSION_SECRET` — API server configuration.
- `DATABASE_URL` — Single SQLite/libSQL dialect (`file:./data/stride.db` in dev, Turso `libsql://` in prod) plus optional `DATABASE_AUTH_TOKEN`.
- `OWNER_EMAIL`, `OWNER_PASSWORD` — Initial owner credentials used by `npm run seed:owner`.
- `FREE_MAX_COURSES` (default `1`), `FREE_MONTHLY_TOKENS` (default `150000`) — Free-tier quota limits.
- `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-2.5-flash`) — Server-only Gemini runtime credentials.

## Documentation

- [Design Specification](docs/specs/2027-01-01-stride-design.md)
- [Design System (`DESIGN.md`)](DESIGN.md)
- [Schema & Non-Destructive Patch Contract](docs/architecture/schema-and-patch-contract.md)
- [API & Domain Widget Architecture](docs/architecture/api-and-widgets.md)
- [Agent & Modular Plugin Runtime](docs/architecture/agent-plugin-runtime.md)
- [Milestone 1 Manual Test Plan](docs/testing/milestone-1-manual-test.md)
- [Milestone 2 Manual Test Plan](docs/testing/milestone-2-manual-test.md)
- [Milestone 2.1 UI & Widget Catalog Manual Test Plan](docs/testing/milestone-2.1-ui-catalog-manual-test.md)
- [Milestone 3 Manual Test Plan](docs/testing/milestone-3-manual-test.md)
- [Stride Learning Plan Skill](packages/runtime/skills/stride-learning-plan/SKILL.md)
- [AGENTS.md](AGENTS.md) · [llms.txt](llms.txt)

## Roadmap

1. **Milestone 1 — Foundation & Schema** *(Complete)*
2. **Milestone 2 — Core App MVP** *(Complete)*
3. **Milestone 3 — Gemini Agent & Modular Plugin Runtime** *(Complete)*
4. **Milestone 4 — Hosted Production Readiness, Stride MCP Server & WebMCP** *(Turso/libSQL hosting, `/llms.txt` route, outbound `packages/mcp-server`, `navigator.modelContext`)*

## License

See [LICENSE](LICENSE).
