# Agent & Modular Plugin Runtime (`@stride/runtime` + `@stride/api`)

This document describes Stride's Milestone 3 Gemini runtime, declarative drop-in plugin registries (agents, skills, MCP servers), native user-scoped Study Coach tools, SSE streaming contract, and live token quota enforcement.

## Directory Layout (`packages/runtime/`)

```text
packages/runtime/
├── agents/
│   ├── plan-architect/          # Creates/imports validated Course JSON (outputSchema: Course)
│   │   ├── agent.json
│   │   └── system.md
│   └── study-coach/             # Q&A, extra drills, Living Recaps & non-destructive patches
│       ├── agent.json
│       └── system.md
├── skills/
│   └── stride-learning-plan/    # Shared SKILL.md usable by Gemini & external coding agents
│       └── SKILL.md
├── mcps/
│   └── mcps.config.json         # Optional declarative MCP servers (gdrive disabled by default)
└── src/
    ├── skill-loader.js          # parseSkillMarkdown, discoverSkills
    ├── agent-registry.js        # AgentManifestSchema, discoverAgents
    ├── mcp-bridge.js            # createMcpBridge (graceful degradation + ownerOnly gating)
    ├── gemini-runner.js         # createRuntime, runAgentTurn (bounded tool loop + usage tracking)
    └── index.js
```

## Plugin Contracts

1. **Agents (`agents/<id>/agent.json`):**
   - Required fields: `id`, `name`, `description`, `model`, `systemPromptPath`.
   - Optional arrays/fields: `skills[]`, `mcps[]`, `builtinTools[]`, `outputSchema?`.
   - `discoverAgents()` validates manifests via Zod, ensures prompt files exist and are non-empty, and rejects duplicate agent IDs.
2. **Skills (`skills/<name>/SKILL.md`):**
   - Standard YAML frontmatter (`name`, `description`) plus Markdown body injected automatically into the Gemini system instruction for every agent listing that skill.
3. **MCP Servers (`mcps/mcps.config.json`):**
   - Supports `stdio` and `streamable-http` transports via `@modelcontextprotocol/sdk`.
   - **Graceful degradation:** Disabled servers, servers missing `requiredEnv`, or servers that fail to connect log status (`disabled` / `error`) without preventing server boot.
   - **Tenant safety:** Any MCP server backed by shared server `.env` credentials (such as `gdrive`) sets `"ownerOnly": true`. `McpBridge` hides those tools from non-owner users and blocks `callTool()` for non-owner tiers.

## Built-In Coach Tools (`apps/api/src/services/coach-tools.js`)

Internal Stride state tools run natively inside `@stride/api`, strictly filtered by authenticated `req.user.id`:

- `get_course_context` — Returns the learner's course JSON, latest journal notes, and pending revisions.
- `propose_plan_patch` — Validates proposed ops through `applyPlanPatch()` from `@stride/schema`:
  - Invalid or destructive ops (e.g., `COMPLETED_ITEM_IMMUTABLE`, `IN_PROGRESS_REWRITE_FORBIDDEN`) return structured errors to Gemini with zero DB writes.
  - Pure additive ops (`add_drills`, `add_resource`, `update_recap`) auto-apply atomically inside a DB transaction (`status: 'applied'`, saving `previousRecap` for undo).
  - Structural ops (`insert_session`, `update_upcoming_session`, `reorder_upcoming_sessions`, `add_module`, `add_milestone`, `add_practice_target`, `archive_upcoming_item`) are staged as `status: 'pending_approval'` without mutating the course until the user confirms.

## Live Token Quotas (`apps/api/src/services/quota.js`)

- `owner` accounts have unlimited courses and monthly tokens (`null`).
- `free` accounts enforce `FREE_MAX_COURSES` (default `1`) and `FREE_MONTHLY_TOKENS` (default `150000`).
- `maybeResetQuotaPeriod()` automatically resets `tokensUsedPeriod = 0` once `periodResetAt` has passed.
- `assertCanUseTokens()` returns `429 TOKEN_LIMIT_REACHED` with quota metadata before calling Gemini.
- `recordTokenUsage()` atomically increments `user_quotas.tokensUsedPeriod` and inserts an audit row in `usage_events` after every turn.
- Living Recap refresh runs **only** when explicitly triggered by the user—never silently on checkbox/journal edits.

## REST & SSE Endpoints (`apps/api/src/routes/agents.js`)

All endpoints require an authenticated session cookie and scope queries by `req.user.id` (`404` on foreign resources):

- `GET /api/runtime/status` — Configured status, active model, agents, skills, and MCP server statuses.
- `POST /api/courses/generate-preview` — Runs `plan-architect` (`structuredJson: true`) from `{ prompt?, markdown?, domainHint? }`, validates via `validateCourse()`, logs token usage, returns `{ previewCourse, usage }` without persisting.
- `GET /api/courses/:id/conversations` — Lists persistent threads for a course.
- `POST /api/courses/:id/conversations` — Creates a new thread (`{ title?, sessionId? }`).
- `GET /api/conversations/:conversationId/messages` — Returns `{ conversation, messages, revisions }`.
- `DELETE /api/conversations/:conversationId` — Deletes a thread.
- `POST /api/conversations/:conversationId/messages` — Streams Server-Sent Events (`text/event-stream`):
  - `event: start` (`{ conversationId, userMessageId }`)
  - `event: delta` (`{ text }`)
  - `event: tool` (`{ name, ok }`)
  - `event: revision` (`PlanRevision` — either `applied` or `pending_approval`)
  - `event: usage` (`{ inputTokens, outputTokens, totalTokens }`)
  - `event: done` (`{ message, revision? }`)
  - `event: error` (`{ code, error }`)
- `POST /api/courses/:id/recap/refresh` — Explicit Living Recap refresh via `study-coach`.
- `POST /api/courses/:id/revisions/:revisionId/apply` — Applies a `pending_approval` revision atomically (`409 STALE_VERSION` if course version changed).
- `POST /api/courses/:id/revisions/:revisionId/reject` — Marks a pending revision `rejected`.
- `POST /api/courses/:id/revisions/:revisionId/undo-recap` — Restores `previousRecap` from an applied recap revision.
