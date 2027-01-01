# Stride — Design Specification

**Date:** 2027-01-01  
**Status:** Ready for approval  
**Scope:** Full multi-phase project (Pre-Code UI Mock Gate + 4 Milestones)

---

## 1. Intent & Vision (The Why)

**Stride** is a hosted, responsive (mobile, iPad PWA, desktop) adaptive AI learning dashboard that transforms natural-language learning plans—such as a Google Doc, Markdown guide, or prompt—into living, interactive dashboards.

Static documents make it hard to pick a hobby or skill back up after a few days away: you lose track of what you finished, what you learned, where your notes went, and what to do next. Stride solves that by pairing a structured, practice-oriented dashboard with a modular **Gemini + Skills + MCP** backend agent that keeps the plan alive over time without erasing your progress.

Our concrete first case study is the real *Music Production Learning Plan – Koala Sampler (iPad)* document (4 weeks, overarching practice targets, 16 daily sessions with typed resource links, exercises, extra drills, and weekly mini-milestones & practice targets), while keeping the architecture completely domain-agnostic so other journeys (e.g., Arduino/hardware, Godot game dev, language learning, fitness) plug in cleanly.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Instant Resume View:** Open a course and immediately see current position, last completed item, overall/module progress, and the clear next step.
- **Living Recaps:** Always-current "Learned so far" and "Up next" summaries refreshed as sessions are completed and plans adapt.
- **Learning Journal:** Course-level and session-linked notes/reflections with tags and filtering, readable by the agent as learning context.
- **Practice Target "Proof" Shelf:** Dedicated "Things I Made" showcase for completed real-world practice targets with attached artifacts (external links such as SoundCloud/YouTube/GitHub and reflection notes).
- **Focused Session Mode:** Distraction-free view for today's session (resources, exercise, checkable extra drills, attached domain widget) ending in a 1-tap wrap-up.
- **References & Completed History:** Quick access to all links/resources encountered up to the current point in the course (with a toggle for the entire course), plus clicking any completed session to review its exercises, finished drills, and widget presets.
- **Manual Plan Editing:** Full ability to manually create, edit, move/reorder, and delete course structure items (modules, sessions, resources, drills, milestones, practice targets, widgets, artifacts, and journal entries) alongside AI import and adaptation.
- **Contextual Gemini Agent Actions & Persistent Conversations:** SSE-streamed chat drawer with multiple saved, resumable conversation threads per course (preserving full context across phone, iPad, and desktop) plus 1-tap contextual actions (*"Give me 2 extra drills"*, *"Explain this differently"*, *"Adapt next week based on my journal"*, *"Suggest a publish/share target"*).
- **Non-Destructive Plan Adaptation:** Agent patches upcoming sessions, drills, or future weeks using stable IDs while strictly preserving all completed milestones, artifacts, and journal history.
- **Modular JS Plugin Architecture:** Easy to plug in new **Agents**, **Skills**, **MCPs**, and **Domain Widgets** without rewriting core app code.
- **Invite-Only Multi-User Hosted Server + Local Dev Parity:** User accounts from day 1 (owner first, invite-only signup at launch), shared server-side `GEMINI_API_KEY` in `.env`, per-user quotas (course count & token budget) ready to tie into future paid tiers.
- **Pre-Code UI Mock Gate (`impeccable`):** Responsive UI mocks (mobile, tablet, desktop) designed with the `impeccable` skill and approved before writing application code.
- **AI-Discoverability & Repo Hygiene:** `AGENTS.md`, `llms.txt` (repo root and served at `/llms.txt`), WebMCP (`navigator.modelContext`), an outbound **Stride MCP Server** (so external agents can read plans, recommend next steps, and propose adaptations), a reusable **Stride Learning Plan** skill, and strict per-feature docs & manual testing plans.

### Non-Goals (v1)
- Payment/billing UI and subscription checkout (database schema and quota checks are tier-ready; payments come later).
- Continuous two-way live sync with Google Docs prose edits (import/export is explicit and on demand).
- AI-generated arbitrary executable widget code (widgets come from a curated, schema-driven component registry).
- Full offline-first CRDT edit synchronization across devices (standard PWA installability and static asset caching are in scope).

### Anti-Goals
- Clobbering, deleting, or un-completing finished sessions, milestones, practice targets, artifacts, or journal entries during plan adaptation.
- Hardcoding prompts, tools, or MCP definitions inside core backend routes so adding plugins requires modifying engine code.
- Cluttered dashboards that bury "what do I do next?" behind settings or dense chrome.
- Saving or committing implementation plans into the git repository (only specs, architecture docs, and manual test plans belong in `docs/`).

---

## 3. Approaches Considered & Architecture Choice

Three approaches were evaluated before selecting the architecture:

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **1. Modular JS Monorepo (React + Vite PWA & Dedicated Node.js Fastify Agent Backend)** | Modern JavaScript (ESM) monorepo with `apps/web` (React + Vite + Tailwind + PWA), `apps/api` (Fastify + Drizzle ORM `libsql`: SQLite local / Turso hosted), `packages/schema` (Zod), and `packages/runtime` (`@google/genai` + `@modelcontextprotocol/sdk`). | Two dev processes (started via one script) instead of one framework, in exchange for clean boundaries, long-lived stateful MCP connections, SSE agent streaming, and straightforward Node hosting. | **Chosen** |
| **2. All-in-One Next.js App Router** | Single Next.js JS app handling both React PWA UI and API route handlers for auth, DB, Gemini, and MCPs. | Single repo/process, *but* serverless/RSC conventions clash with long-lived MCP server connections and streaming agent loops; carries unnecessary SSR complexity for an authenticated dashboard. | Rejected |
| **3. Local-First PWA (IndexedDB) + Thin Cloud Sync** | Course state lives locally in IndexedDB for offline iPad use, syncing deltas to a lightweight Node server for auth and Gemini/MCP calls. | Best offline-first feel, *but* reconciling offline local edits with server-side agent plan mutations introduces heavy sync/conflict complexity up front. | Rejected for v1 |

### Planned Monorepo Layout
```text
Stride/
├── apps/
│   ├── web/                  # React + Vite + Tailwind CSS + PWA
│   │   └── src/
│   │       └── widgets/      # Pluggable Widget Registry (<widget-type>/)
│   └── api/                  # Fastify + Drizzle ORM + Auth + Quotas + REST/SSE
├── packages/
│   ├── schema/               # Shared Zod / JSON schemas (Course, Patch, Journal, etc.)
│   ├── mcp-server/           # Outbound Stride MCP server (Milestone 4: external agent access)
│   └── runtime/              # Modular Plugin Runtime
│       ├── agents/           # Declarative agent manifests (<id>/agent.json + prompt)
│       ├── skills/           # Standard SKILL.md folders (incl. stride-learning-plan)
│       └── mcps/             # Declarative MCP registry (mcps.config.json + bridge)
├── docs/                     # Specs, architecture, manual test plans ONLY (no impl plans)
│   ├── specs/
│   ├── architecture/
│   └── testing/
├── AGENTS.md                 # Repo guide for AI agents (kept updated per feature)
├── llms.txt                  # LLM-readable index (also served at /llms.txt)
└── README.md                 # Project overview & setup (kept updated per feature)
```

---

## 4. Core User Experience & Screens

1. **Course Library & Plan Creation / Import**
   - Lists the user's courses with status and progress snapshot.
   - Create a new course plan via Gemini (`plan-architect` agent + `stride-learning-plan` skill) from a natural-language goal, OR import an existing Markdown document / Google Doc (paste text, upload `.md`, or import via the optional Google Drive MCP).
   - Export any course back to Markdown (and optionally Google Docs when the MCP is configured).

2. **Course Home (Instant Resume)**
   - Overall course progress bar and per-module progress breakdown.
   - "Last completed" summary indicator and primary CTA (`Continue: Week X, Day Y`).
   - **Living Recap card** showing **"Learned so far"** and **"Up next"**.
   - Module/week timeline clearly distinguishing completed, active, and upcoming sessions, milestones, and practice targets.

3. **Focused Session Mode**
   - Distraction-free single-session view for phone/iPad/desktop:
     - Session goal and estimated duration.
     - Typed resource links (`video`, `interactive`, `article`, `download`, `tool`) with optional duration and timestamp hints (e.g., `startAt: "24:01"`).
     - Core exercise instructions.
     - Checkable extra drills.
     - Attached contextual domain widget panel (e.g., step sequencer, reference card, or practice timer).
   - **1-tap "Wrap up session" flow:** marks the session complete, surfaces module milestones to tick off, offers an optional quick journal note input, and triggers a Living Recap refresh.
   - **Review past & upcoming sessions:** learners can click any completed or upcoming session from the Route & Plan list (or the References archive) to reopen its resources, exercise, completed drills, and matching widget preset. Session Mode also includes a compact **Session Switcher** (to flip between completed, current, and upcoming sessions directly) and a 1-tap **"Jump to current"** button whenever reviewing a completed or non-current session.

4. **References & Completed History**
   - **"All References So Far"**: aggregates links and resources from completed and current sessions by default (with a 1-tap toggle to show the entire course), searchable and filterable by resource type (`video`, `interactive`, `article`, `download`, `tool`), preserving duration/timestamp hints (e.g., `24:01`) and clickable source session badges (`W1·D2`).
   - **"Completed Work Archive"**: expandable summary of completed sessions, finished drills, and completed milestones with 1-tap links to reopen each session for quick review.

5. **Mini-Milestones, Practice Targets & Proof Shelf ("Things I Made")**
   - Checkable **mini-milestones** (skill checkpoints) and **real-world practice targets** (deliverables, recordings, public shares) at both course-overarching and module levels.
   - Practice targets support attaching **Artifacts** (title, external URL such as SoundCloud/YouTube/Bandcamp/GitHub, reflection note).
   - Dedicated **Proof Shelf** view displays completed practice targets and attached artifacts as a visible portfolio.

6. **Learning Journal**
   - Course-level and session-linked notes with tags (`reflection`, `mix-note`, `blocker`, `idea`), timestamped and searchable/filterable.
   - Passed to the Gemini agent as context when summarizing progress or adapting upcoming sessions.

7. **Contextual Agent Actions & Chat Drawer**
   - Accessible from any course or session screen with SSE token streaming.
   - **Persistent multi-thread conversations per course:** users can start one or more saved conversations on the same course, switch between threads, and resume any conversation across phone/iPad/desktop so the Gemini agent retains full conversation context.
   - Supports freeform conversation plus 1-tap contextual actions:
     - *"Give me 2 extra drills"*
     - *"Explain this differently"*
     - *"Adapt next week based on my journal"*
     - *"Suggest a publish/share target"*
   - Displays agent quota usage subtly and surfaces structured inline **"Review & Apply"** preview cards when the agent proposes structural plan changes.

8. **Manual Plan Editing**
   - In addition to AI generation/import and agent-driven adaptation, users can manually create, edit, move/reorder, and delete courses, modules, sessions, resources, drills, milestones, practice targets, widgets, artifacts, and journal entries directly in the UI.
   - Manual structural edits increment `course.version` so pending agent patches validate against the latest state.

9. **Pluggable Domain Widget Registry**
   - Modular React components rendered from `{ widgetType, props }` definitions attached to modules or sessions (validated by each widget's Zod `propsSchema`).
   - Initial v1 widgets:
     - `step-sequencer`: Interactive 16-step beat grid with genre presets (e.g., Techno 132 BPM, DnB 172 BPM) and optional Web Audio playback.
     - `reference-card`: Structured cheat-sheet/key-value/table card (e.g., Koala screens, Arduino pinout notes).
     - `practice-timer`: Focused countdown/session timer with lap or drill pacing.

---

## 5. Data Model & Non-Destructive Plan Adaptation

### Canonical Entities (`packages/schema`)
All entities use stable, opaque string IDs (e.g., ULID/UUID) and strict Zod schemas shared between frontend, backend, and Gemini structured outputs:

- **`Course`**: `id`, `userId`, `title`, `domain`, `description`, `status` (`active | completed | archived`), `version` (monotonic integer), `sourceType` (`generated | markdown | gdoc`), `sourceRef?`, `recapLearned`, `recapNext`, `recapUpdatedAt`, `overarchingTargets[]`, `modules[]`, `createdAt`, `updatedAt`.
- **`Module`**: `id`, `order`, `title`, `goal`, `summary?`, `sessions[]`, `milestones[]`, `practiceTargets[]`, `widgets[]`.
- **`Session`**: `id`, `order`, `label` (e.g., `"Day 2"`), `title`, `estimatedMinutes?`, `goal?`, `resources[]`, `exercise?`, `drills[]`, `widgets[]`, `status` (`pending | in_progress | completed | archived`), `completedAt?`.
- **`Resource`**: `id`, `title`, `url`, `type` (`video | interactive | article | download | tool`), `durationHint?`, `timestampHint?`, `note?`.
- **`Drill`**: `id`, `title`, `description`, `origin` (`plan | agent`), `completed`, `completedAt?`.
- **`Milestone`**: `id`, `title`, `moduleId?`, `completed`, `completedAt?`.
- **`PracticeTarget`**: `id`, `title`, `description?`, `scope` (`course | module`), `moduleId?`, `completed`, `completedAt?`, `artifacts[]`.
- **`Artifact`**: `id`, `practiceTargetId`, `title`, `url?`, `note?`, `createdAt`.
- **`JournalEntry`**: `id`, `courseId`, `sessionId?`, `title?`, `body`, `tags[]` (`reflection | mix-note | blocker | idea`), `createdAt`, `updatedAt`.
- **`WidgetConfig`**: `id`, `widgetType`, `title?`, `props` (validated by widget's `propsSchema`).
- **`PlanRevision`**: `id`, `courseId`, `baseVersion`, `newVersion`, `actor` (`user | agent`), `agentId?`, `rationale`, `patchOps[]`, `status` (`applied | pending_approval | rejected`), `createdAt`.
- **`Conversation`**: `id`, `userId`, `courseId`, `sessionId?`, `agentId`, `title`, `createdAt`, `updatedAt`.
- **`ChatMessage`**: `id`, `conversationId`, `role` (`user | assistant | tool`), `content`, `toolCallsJson?`, `planRevisionId?`, `tokenCount?`, `createdAt`.

### Non-Destructive Plan Patch Contract
Source of truth is **Option A**: Stride owns the live structured plan once created or imported, and the agent evolves it through typed patch operations rather than regenerating the whole course:

- **Allowed Patch Ops:**
  - `add_drills`
  - `add_resource`
  - `insert_session`
  - `update_upcoming_session`
  - `reorder_upcoming_sessions`
  - `add_module`
  - `add_milestone`
  - `add_practice_target`
  - `archive_upcoming_item`
  - `update_recap`
- **Hard Server-Side Invariants:**
  - Any session, drill, milestone, or practice target marked `completed`—along with all `Artifact` and `JournalEntry` records—is **immutable** to agent patches.
  - Patches referencing a completed entity for overwrite, deletion, archiving, or status reset are rejected server-side with a validation error before any DB write.
  - Every applied patch executes inside a DB transaction, increments `course.version`, and writes an immutable `PlanRevision` audit row. Manual user edits to course structure also increment `course.version`.
- **Confirmation Policy *(Architect Call)*:**
  - **Additive micro-updates** (`add_drills`, `add_resource`, `update_recap`) apply immediately with clear agent attribution and a `PlanRevision` record.
  - **Structural mutations** (`insert_session`, `update_upcoming_session`, `reorder_upcoming_sessions`, `add_module`, `add_milestone`, `add_practice_target`, `archive_upcoming_item`) are stored as `pending_approval` and rendered in the UI as a **"Review & Apply" preview card** for 1-tap user confirmation.
- **Conflict & Rollback Rules *(Architect Call)*:**
  - Pending patches use atomic optimistic concurrency against `baseVersion`: if `course.version` changed or any target item became `completed` before approval, the patch is rejected atomically and the UI offers **"Regenerate patch."**
  - `in_progress` sessions allow additive ops (`add_drills`, `add_resource`) without touching completed child drills; structural rewrites (`update_upcoming_session`, `archive_upcoming_item`) apply only to `pending` sessions.
  - Auto-applied `update_recap` ops store the previous recap snapshot on the `PlanRevision` row for simple 1-click undo; added drills/resources can be removed individually by the user.

### Case Study Mapping (*Koala Sampler* 4-Week Plan)
The real *Music Production Learning Plan – Koala Sampler (iPad)* document from Google Drive will be committed under `packages/schema/fixtures/` in Milestone 1 as our validation and seed fixture.

| Koala Doc Element | Stride Schema Mapping |
|---|---|
| *Music Production Learning Plan – Koala Sampler (iPad)* | `Course` (`domain: "music-production"`, `sourceType: "gdoc"`) |
| Overarching 4-Week Practice Targets (4 bullets) | `Course.overarchingTargets[]` (`PracticeTarget` with `scope: "course"`) |
| Week 1 – Week 4 | `Module[]` (ordered 1–4, each with `goal`) |
| Day 1 – Day 4 per week (incl. Week 3 "Day 2 & 3") | `Session[]` |
| YouTube, Ableton Learning Music, App Store, sample pack links | `Resource[]` (typed, preserving `durationHint` and `timestampHint` like `24:01`) |
| *Extra Drills* bullets | `Drill[]` (`origin: "plan"`) |
| Weekly *Mini-Milestones & Practice Targets* checklists | `Milestone[]` & `PracticeTarget[]` (`scope: "module"`) |
| 132 BPM Techno / 172 BPM DnB 16-step exercises | `WidgetConfig` (`widgetType: "step-sequencer"`, preset props) |

---

## 6. Modular Plugin Runtime (`packages/runtime`)

Adding a new agent, skill, MCP server, or widget should require dropping in a self-contained folder/config entry—no edits to core routing or orchestration logic.

### Agents (`packages/runtime/agents/<id>/`)
Each agent folder contains `agent.json` and a referenced prompt file:
- Manifest fields: `id`, `name`, `description`, `model`, `systemPromptPath`, `skills[]`, `mcps[]`, `builtinTools[]`, `outputSchema?`.
- Discovered at startup by `AgentRegistry`.
- **Built-in v1 Agents:**
  - `plan-architect`: Creates new Stride plans from goals or converts imported Markdown/Google Docs into validated `Course` JSON using `stride-learning-plan`.
  - `study-coach`: Handles course/session Q&A, extra drills, Living Recap refreshes, and non-destructive plan adaptation patches using journal + progress context.

### Skills (`packages/runtime/skills/<name>/SKILL.md`)
- Standard `SKILL.md` format (YAML frontmatter `name`, `description`, optional metadata + Markdown instructions).
- Discovered at boot by `SkillRegistry` and injected on demand into the Gemini agent's context when listed in an agent's `skills[]` or triggered by task.
- **First Skill:** `stride-learning-plan` — authors structured, practice-driven, milestone-oriented learning plans tailored for Stride's schema (designed so both Stride's Gemini runtime and external coding agents can load the exact same `SKILL.md`).

### MCPs (`packages/runtime/mcps/` + `mcps.config.json`)
- Declarative config supporting both `stdio` and `streamable-http` transports via `@modelcontextprotocol/sdk`.
- `McpBridge` manages connection lifecycles, translates MCP tool schemas into `@google/genai` function declarations, and enforces per-agent `mcps[]` allowlists.
- **Graceful Degradation:** Optional MCP servers (such as Google Drive/Docs when credentials aren't present locally or for a given environment) log a clear disabled status at boot without failing server startup; core app features remain usable.
- **Tenant Safety & Owner-Only `.env` MCPs:**
  - Any MCP server configured via shared server `.env` credentials (such as the optional **Google Drive / Docs MCP**) is restricted to `owner` accounts in v1 so other users can never access the owner's files; non-owner users use paste/upload `.md` or Gemini plan generation until per-user Google OAuth is added in a future phase.
  - Internal Stride state tools (reading course/journal, proposing patches) run as native built-in tools strictly scoped to the authenticated `userId` rather than exposing multi-tenant DB access over a shared MCP process.
  - Prefer configuring existing maintained MCP servers over building custom MCP servers from scratch unless a thin adapter is needed.

### Domain Widgets (`apps/web/src/widgets/<widget-type>/`)
- Self-contained directory exporting `{ type, label, propsSchema, Component }`.
- Auto-registered via Vite glob import in `apps/web/src/widgets/widgetRegistry.js`.
- Unknown `widgetType` values or invalid props render a graceful fallback card instead of crashing the session screen.

---

## 7. Auth, Hosting & Per-User Gemini Quotas

- **Environment Parity:**
  - Hosted Node.js server in production; local Node.js server + Vite dev proxy in development (`VITE_API_URL` / relative `/api` path).
  - Secrets (`GEMINI_API_KEY`, DB connection string, session secret, optional MCP tokens) live exclusively in `.env` on the server—never exposed to client bundles.
- **Accounts, Invite-Only Signup & Tenant Isolation:**
  - Multi-user accounts from day 1: email + password hashed with `crypto.scrypt` (per-user salt) + HTTP-only, `SameSite=Lax`, `Secure` (in prod) session cookies.
  - **Invite-Only Signup (v1):** Registration requires a valid invite code stored in an `invites` table (`id`, `code`, `createdByUserId`, `assignedTier`, `maxUses`, `usedCount`, `expiresAt?`, `createdAt`). The `owner` creates invite codes via CLI or owner settings. This avoids needing a transactional email/verification provider at launch while protecting the shared `.env` `GEMINI_API_KEY`.
  - Auth layer structured behind a small provider interface so Google OAuth and open signup can be added later without changing course/agent logic.
  - Every API query, SSE stream, and built-in agent tool strictly filters by the authenticated `userId`.
- **Database Portability *(Architect Call)*:**
  - Single **SQLite / libSQL** dialect everywhere via **Drizzle ORM (`drizzle-orm/libsql`)**: local `.db` file in development (zero setup) and hosted Turso / libSQL in production. One schema and one migration tree across all environments (avoids maintaining parallel `sqlite-core` and `pg-core` schemas).
- **Quotas & Tier Readiness:**
  - `users.tier`: `owner | free | pro`.
  - `user_quotas`: `userId`, `maxCourses`, `monthlyTokenLimit`, `tokensUsedPeriod`, `periodResetAt`.
  - `usage_events`: `id`, `userId`, `courseId?`, `agentId`, `inputTokens`, `outputTokens`, `totalTokens`, `createdAt`.
  - Defaults *(Architect Call, env-configurable)*:
    - `owner` (seeded initial account via env/CLI script): unlimited courses and tokens.
    - `free` (default signup): `FREE_MAX_COURSES=1`, `FREE_MONTHLY_TOKENS=150000`.
  - Enforced server-side **before** course creation/import and before Gemini calls; returns structured `402` (course limit) or `429` (token budget) responses including remaining quota metadata for clear UI messaging and future billing hooks.
  - Living Recap auto-refresh runs **only** on explicit session wrap-up (or manual user trigger)—never silently on every checkbox or journal edit—so background calls don't drain a user's monthly token budget.
  - Course limits count total non-deleted courses created/imported (so archiving doesn't bypass the free-tier limit on the shared key; `FREE_MAX_COURSES_POLICY` is env-configurable).
  - Token usage is recorded from Gemini response `usageMetadata` after every turn (including streamed turns).

---

## 8. AI-Discoverability & External Agent Interop

- **`AGENTS.md` (repo root):** Explains Stride's purpose, architecture map, monorepo commands, plugin authoring contracts (agents, skills, MCPs, widgets), doc layout, "no implementation plans in repo" policy, and the per-feature Definition of Done.
- **`llms.txt` (repo root & served at `/llms.txt`):** Concise, LLM-friendly index of Stride's architecture, schema, plugin runtime, docs, and API/MCP/WebMCP capabilities.
- **Stride MCP Server (`packages/mcp-server`, Milestone 4):**
  - Exposes Stride itself as an authenticated MCP server (`streamable-http` endpoint on the hosted server + optional local `stdio` wrapper) backed by the same user-scoped API/service layer and non-destructive patch invariants.
  - Lets external AI agents (e.g., Antigravity, Claude, Cursor) interact with Stride directly: read courses/plans, check current progress and journal notes, recommend next steps, and submit non-destructive plan adaptations (respecting the same completed-item immutability and approval rules).
- **WebMCP (`navigator.modelContext`, Milestone 4):**
  - Progressive feature-detected registration of safe, authenticated browser tools when a WebMCP-capable browser/agent visits Stride:
    - `stride_get_course_state`
    - `stride_toggle_milestone`
    - `stride_add_journal_entry`
    - `stride_request_adaptation`
  - Clean no-op on browsers without `navigator.modelContext`.

---

## 9. UI Design Gate (`impeccable`) & Repo Workflow Rules

### Pre-Code UI Mock Gate
Immediately after this spec is approved and **before any product code is written**:
1. Run the `impeccable` workflow (`init` -> `new-work` / `shape`) to lock down Stride's visual identity and design direction (`PRODUCT.md` / direction pick).
2. Produce and review responsive UI mocks for **mobile**, **tablet (iPad)**, and **desktop** covering:
   - Course Home (Instant Resume + Living Recap + Module Timeline)
   - Focused Session Mode + `step-sequencer` Widget + Wrap-up flow
   - Learning Journal & Proof Shelf ("Things I Made")
   - Contextual Agent Actions & Chat Drawer (incl. "Review & Apply" patch preview card)
3. Proceed to implementation only after the mocks are approved.

### Documentation & Repository Policy
- `docs/specs/` — Design specs (this document and future feature specs).
- `docs/architecture/` — Schema reference, plugin contracts, API/hosting docs.
- `docs/testing/` — Manual test plans (`<feature>-manual-test.md`).
- **No implementation plans in the repo:** Step-by-step execution/implementation plans are never saved or committed to git.

### Per-Feature Definition of Done
Every developed feature must include:
1. Updated `README.md` (reflecting the new feature, usage, or env vars).
2. Updated `AGENTS.md` (feature summary and pointers to its docs/files).
3. A manual test plan in `docs/testing/<feature>-manual-test.md` with step-by-step verification across **mobile**, **tablet (iPad)**, and **desktop**.

---

## 10. Project Sizing & Phased Milestones

**Size:** Full multi-phase project — broken into 1 Pre-Code Gate + 4 deliverable milestones:

1. **Pre-Code Gate — `impeccable` UI Design Direction & Responsive Mocks**
   - Agree on visual world and responsive mocks (mobile, tablet, desktop) for core screens.
2. **Milestone 1 — Repo Foundation & Schema**
   - `AGENTS.md`, `llms.txt`, updated `README.md`.
   - `packages/schema` (Zod schemas + patch contract) plus committed *Koala Sampler* source Markdown and validated JSON seed fixture under `packages/schema/fixtures/`.
   - `packages/runtime/skills/stride-learning-plan/SKILL.md`.
   - Initial `docs/architecture/` and `docs/testing/` docs.
3. **Milestone 2 — Core App MVP**
   - `apps/web` (React + Vite + Tailwind + PWA) implementing the approved mocks.
   - `apps/api` (Fastify + Drizzle `libsql` + invite-only Auth + Quota schema/enforcement scaffolding).
   - Course Library, Course Home (Instant Resume + Living Recap display), Focused Session Mode + Wrap-up (plus clickable past-session review), **References & Completed History** ("All References So Far" + completed work archive), full manual CRUD & reordering for course structure, Milestones/Practice Targets + Proof Shelf, Learning Journal, Widget Registry (`step-sequencer`, `reference-card`, `practice-timer`).
4. **Milestone 3 — Gemini Agent & Modular Plugin Runtime**
   - `packages/runtime` (Agent, Skill, MCP registries via `@google/genai` and `@modelcontextprotocol/sdk`).
   - `plan-architect` (plan creator + Markdown/Google Doc importer & exporter) and `study-coach` (persistent multi-thread `Conversation`/`ChatMessage` SSE chat drawer, contextual actions, Living Recap generator, non-destructive plan adaptation with `PlanRevision` preview/audit).
   - Live per-user Gemini token/course quota enforcement + usage logging.
5. **Milestone 4 — Hosted Production Readiness, Stride MCP Server, WebMCP & Final Docs**
   - Hosted deployment configuration (Turso/libSQL DB config, secure cookies, static `/llms.txt` route, PWA asset caching polish).
   - **Stride MCP Server** (`packages/mcp-server`): authenticated `streamable-http` (+ optional local `stdio`) MCP server letting external agents read plans/progress/journal, recommend next steps, and propose non-destructive adaptations.
   - WebMCP (`navigator.modelContext`) progressive tool registration.
   - Final end-to-end manual test plan across mobile, iPad PWA, and desktop.

---

## 11. Architect Calls & What's Left to the Builder

### Architect Calls (Defaults Chosen — Easy to Override)
| Area | Default Chosen | Why |
|---|---|---|
| Language | Modern JavaScript (ESM) + Zod + JSDoc where helpful | Matches user preference for JS while retaining runtime schema safety across frontend, API, and Gemini outputs. |
| Backend framework & ORM | Fastify + Drizzle ORM (`libsql`: local SQLite file / hosted Turso) | Fast, lightweight Node server with clean SSE streaming and a single schema + migration tree across dev and prod. |
| Auth v1 | Email + password (`scrypt` salted hash) + HTTP-only session cookie | Works identically in local dev and hosted prod with zero external OAuth setup; adapter allows Google OAuth later. |
| Free-tier quota defaults | `FREE_MAX_COURSES=1` (non-deleted), `FREE_MONTHLY_TOKENS=150000` (env-configurable); `owner` unlimited | Protects the shared `.env` `GEMINI_API_KEY` from day 1 and is ready for future billing tiers. |
| Import / Export contract | Milestone 2 loads JSON/seed fixtures; Milestone 3 adds Gemini Markdown/Drive import. Export offers clean human-readable `.md` + optional lossless `.json` backup; generated/imported plans preview before saving. | Avoids brittle regex parsers before the Gemini agent exists, and prevents half-parsed imports from consuming a user's course slot. |
| `.env` MCP scoping | Credentialed `.env` MCPs (e.g., Google Drive) are `owner`-only in v1; prefer existing MCP servers over custom builds | Keeps tenant isolation airtight without pulling per-user Google OAuth into v1. |
| Agent patch confirmation | Additive micro-updates (`add_drills`, `add_resource`, `update_recap`) auto-apply with audit log; structural changes show "Review & Apply" preview card; stale patches fail atomically | Keeps small helpful tweaks frictionless while protecting course structure and completed progress from surprising rewrites. |
| Widget architecture | Curated registry (`step-sequencer`, `reference-card`, `practice-timer`) selected by schema | Guarantees polished responsive UX and prevents executing untrusted AI-generated code. |
| Optional MCP failure mode | Graceful degradation (log disabled, keep server running) | Lets Stride run locally or in hosted envs even before optional external MCPs like Google Drive are configured. |

### Left to the Builder
- Exact CSS tokens, typography, color palette, and spacing details (decided in the `impeccable` Pre-Code Mock Gate).
- Concrete SQL migration files and Drizzle config wiring.
- Exact REST pagination shapes, rate-limiting headers, and SSE event framing conventions.
- Choice of unit/integration test runner (e.g., `node:test` or `vitest`).
- Specific deployment platform config (e.g., Fly.io, Railway, Render, Docker Compose).
