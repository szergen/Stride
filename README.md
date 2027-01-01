# Stride

**Stride** is an adaptive AI learning dashboard that turns natural-language learning plans (Google Docs, Markdown guides, or prompts) into living, responsive dashboards for mobile, iPad PWA, and desktop.

Instead of hard-coding static checklists or burying progress in long docs, Stride combines Instant Resume, Living Recaps, Focused Session Mode, References & Completed History, a Proof Shelf ("Things I Made"), a Learning Journal, manual plan editing, curated domain widgets, and a modular **Gemini + Skills + MCP** backend runtime that adapts upcoming sessions without erasing completed work.

## Status

- **Pre-Code UI Mock Gate:** Approved — **Enamel Route Map** visual world (light & dark mode parity across desktop, iPad tablet, and mobile). See [PRODUCT.md](PRODUCT.md) and [.impeccable/surfaces/apps-web.md](.impeccable/surfaces/apps-web.md).
- **Milestone 1 (Complete):** Monorepo foundation, `@stride/schema` (Zod entities + non-destructive patch engine), real *Koala Sampler* fixture, `@stride/runtime` skill loader + `stride-learning-plan` skill, `AGENTS.md`, `llms.txt`, and Milestone 1 docs.
- **Next — Milestone 2:** `apps/web` (React + Vite + Tailwind PWA) and `apps/api` (Fastify + Drizzle `libsql` + invite-only auth + manual plan CRUD + References & Completed History + Widget Registry).

## Repository Layout

```text
packages/schema/          # @stride/schema — Zod schemas, patch invariants, Koala Sampler fixture
packages/runtime/         # @stride/runtime — SKILL.md loader & stride-learning-plan skill
docs/specs/               # Approved design specifications
docs/architecture/        # Schema, patch contract, and plugin docs
docs/testing/             # Manual verification plans
AGENTS.md                 # Guide & rules for AI agents
llms.txt                  # LLM-readable repository index
```

> **Repository rule:** Implementation plans are not stored in this repository — only specs, architecture docs, and manual test plans live under `docs/`.

## Quick Start (Milestone 1)

Requires Node.js `>=18.15.0` (Node `20` recommended via `.nvmrc`).

```bash
npm install
npm test
```

## Documentation

- [Design Specification](docs/specs/2027-01-01-stride-design.md)
- [Schema & Non-Destructive Patch Contract](docs/architecture/schema-and-patch-contract.md)
- [Milestone 1 Manual Test Plan](docs/testing/milestone-1-manual-test.md)
- [Stride Learning Plan Skill](packages/runtime/skills/stride-learning-plan/SKILL.md)
- [AGENTS.md](AGENTS.md) · [llms.txt](llms.txt)

## Roadmap

1. **Milestone 1 — Foundation & Schema** *(Complete)*
2. **Milestone 2 — Core App MVP** *(React + Vite PWA, Fastify + Drizzle `libsql`, invite-only auth, manual CRUD, References & Completed History, Widget Registry)*
3. **Milestone 3 — Gemini Agent & Modular Plugin Runtime** *(Agents, Skills, MCP bridge, persistent multi-thread chat, Living Recap generation, non-destructive plan adaptation, quotas)*
4. **Milestone 4 — Hosted Production Readiness, Stride MCP Server & WebMCP** *(Turso/libSQL hosting, `/llms.txt` route, outbound `packages/mcp-server`, `navigator.modelContext`)*

## License

See [LICENSE](LICENSE).
