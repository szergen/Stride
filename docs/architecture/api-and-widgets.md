# API & Domain Widget Architecture (`@stride/api` + `@stride/web`)

This document describes the shipped Milestone 2 backend API, SQLite/libSQL database schema, authentication and quota scaffolding, and pluggable frontend Domain Widget Registry.

## Database Dialect & Schema (`@stride/api`)

Stride uses a single SQLite/libSQL dialect via `drizzle-orm/libsql` and `@libsql/client`:

- **Unit/integration tests:** `file::memory:` for schema smoke checks; per-test temp SQLite files for transactional API tests (because `@libsql/client@0.14.0` resets the underlying connection handle after `transaction()`).
- **Local development:** `file:./data/stride.db` (git-ignored)
- **Hosted production (M4):** Turso / libSQL (`libsql://...` with `DATABASE_AUTH_TOKEN`)

`initDb(client)` in [`apps/api/src/db/client.js`](../../apps/api/src/db/client.js) creates all 10 tables and indexes idempotently:

| Table | Purpose |
| --- | --- |
| `users` | Account credentials (`scrypt` salted hash) and `tier` (`owner` \| `free`). |
| `user_sessions` | Opaque session tokens stored as SHA-256 hashes with expiry timestamps. |
| `invites` | Invite-only signup codes with `assigned_tier`, `max_uses`, `used_count`, and optional `expires_at`. |
| `user_quotas` | Per-user course cap (`max_courses`) and monthly token budget (`monthly_token_limit`, `tokens_used_period`, `period_reset_at`). |
| `usage_events` | Audit log schema prepared for Milestone 3 Gemini token usage tracking. |
| `courses` | Indexed course metadata plus validated `@stride/schema` `Course` JSON in `data_json`. |
| `journal_entries` | Course- and optional session-scoped reflections with tag filtering. |
| `plan_revisions` | Versioned audit trail for manual edits, wrap-ups, and future agent patches. |
| `conversations` | Multi-thread Study Coach conversation headers (wired in Milestone 3). |
| `chat_messages` | Persistent thread messages, tool call JSON, and token counts (wired in Milestone 3). |

## Authentication, Invites & Tenant Isolation

- **Password hashing:** [`apps/api/src/auth/password.js`](../../apps/api/src/auth/password.js) uses Node `crypto.scryptSync` with a random per-user salt and `crypto.timingSafeEqual`.
- **Sessions:** `POST /api/auth/login` and `POST /api/auth/register` set an HTTP-only `SameSite=Lax` cookie (`Secure` when `NODE_ENV=production`). Tokens are stored hashed (SHA-256) in `user_sessions`.
- **Owner seeding:** `npm run seed:owner` executes [`apps/api/src/cli/seed-owner.js`](../../apps/api/src/cli/seed-owner.js) using `OWNER_EMAIL` and `OWNER_PASSWORD` from `.env`.
- **Invite-only signup:** `POST /api/auth/register` requires a valid, unexpired invite code with `used_count < max_uses`. Invalid, expired, or exhausted codes return `403` and insert zero `users`, `user_sessions`, or `user_quotas` rows.
- **Tenant isolation:** Every course, revision, artifact, export, and journal query filters by `req.user.id`. Accessing another user's resource returns `404` without leaking existence.

## Quota Enforcement

Implemented in [`apps/api/src/services/quota.js`](../../apps/api/src/services/quota.js):

- `owner` accounts have unlimited courses and tokens.
- `free` accounts default to `FREE_MAX_COURSES=1` and `FREE_MONTHLY_TOKENS=150000`.
- Creating, importing, or seeding a second course while a non-deleted course already exists (including `archived` courses) returns `402 Payment Required` with code `COURSE_LIMIT_REACHED` and quota metadata.

## REST API Contract

All routes except `/api/health`, `/api/auth/login`, and `/api/auth/register` require a valid session cookie.

### Health, Auth & Invites

- `GET /api/health` — Service health probe.
- `POST /api/auth/register` — `{ email, password, inviteCode }` → sets session cookie, returns `{ user }`.
- `POST /api/auth/login` — `{ email, password }` → sets session cookie, returns `{ user }`.
- `POST /api/auth/logout` — Invalidates session row and clears cookie.
- `GET /api/auth/me` — Returns `{ user }` or `401`.
- `GET /api/me/quota` — Returns flat quota object `{ tier, maxCourses, coursesUsed, monthlyTokenLimit, tokensUsedPeriod, periodResetAt }`.
- `GET /api/invites` *(owner only)* — Lists generated invite codes (`403` for non-owners).
- `POST /api/invites` *(owner only)* — `{ maxUses?, expiresAt?, assignedTier? }` → creates invite code (`403` for non-owners).

### Courses, Plan CRUD, Wrap-Up, Proof Shelf & Export

- `GET /api/courses` — Lists courses owned by `req.user.id`.
- `POST /api/courses` — Accepts `{ course }` validated with `validateCourse()`, or `{ title, domain, description?, sourceType? }` to create a starter course (enforces course quota → `402`).
- `POST /api/courses/seed/koala` — Clones the *Koala Sampler* fixture and 2 starter journal notes under `req.user.id` (enforces course quota → `402`).
- `GET /api/courses/:id` — Returns `{ course, revisions }`.
- `PUT /api/courses/:id/plan` — `{ expectedVersion, course, rationale? }` validates schema, enforces optimistic locking (`409` on stale `expectedVersion`), increments `version`, and records a `plan_revisions` entry (`actor: 'user'`).
- `PATCH /api/courses/:id/status` — Updates status (`active` \| `completed` \| `archived`).
- `DELETE /api/courses/:id` — Deletes course and cascading journal/revision/conversation rows.
- `POST /api/courses/:id/sessions/:sessionId/wrap-up` — `{ markCompleted, milestoneIds?, journalNote?, journalTag? }` marks session/milestones complete, optionally inserts a journal entry, increments `course.version`, and writes a `plan_revisions` row.
- `POST /api/courses/:id/targets/:targetId/artifacts` — `{ title, url?, note? }` attaches a proof artifact and marks the practice target completed.
- `DELETE /api/courses/:id/targets/:targetId/artifacts/:artifactId` — Removes an artifact from a practice target.
- `GET /api/courses/:id/export?format=md|json` — Exports Markdown summary or full lossless JSON backup (course, journal, revisions).

### Learning Journal

- `GET /api/courses/:id/journal?tag=&sessionId=&q=` — Lists entries with optional filters.
- `POST /api/courses/:id/journal` — `{ title?, body, tags?, sessionId? }`.
- `PUT /api/journal/:entryId` — Updates an entry owned by `req.user.id`.
- `DELETE /api/journal/:entryId` — Deletes an entry owned by `req.user.id`.

## Pluggable Domain Widget Registry (`@stride/web`)

Widgets are self-contained drop-in folders under [`apps/web/src/widgets/`](../../apps/web/src/widgets/):

```text
apps/web/src/widgets/
├── widgetRegistry.js       # registerWidget, getWidget, listWidgets, resolveWidgetConfig
├── WidgetRenderer.jsx      # Safe renderer with unknown/invalid-props fallback cards
├── step-sequencer/index.jsx
├── reference-card/index.jsx
└── practice-timer/index.jsx
```

- **Auto-discovery:** `registerBuiltins.js` executes an unconditional `import.meta.glob('./*/index.jsx', { eager: true })` and passes discovered modules to `registerWidgetsFromModules()` in `widgetRegistry.js` (keeping `widgetRegistry.js` pure ESM for Node tests).
- **Widget module contract:** Each folder exports a default object `{ type, label, propsSchema, Component }` plus optional catalog metadata (`category`, `description`, `demoTitle`, `demoProps`). `buildWidgetDemoConfig(widget)` converts that metadata into a renderable `WidgetConfig` snippet.
- **Safe resolution:** `resolveWidgetConfig(config, registry)` returns:
  - `{ mode: 'render', widget, props }` when registered and valid against `propsSchema`.
  - `{ mode: 'unknown', widgetType, reason }` when `widgetType` is unregistered.
  - `{ mode: 'invalid_props', widget, issues, reason }` when props fail Zod validation.
- **Public Widget & UI Catalog (`/widgets` & `/catalog`):** [`WidgetCatalog.jsx`](../../apps/web/src/components/WidgetCatalog.jsx) is a zero-auth route that skips `api.me()` and auto-renders every registered widget from `listWidgets()` alongside copyable JSON configs, interactive UI primitives, and fallback cards.
- **Selective `shadcn/ui` primitives (`apps/web/src/components/ui/`):** Plain ESM JSX Radix + Tailwind primitives (`Button`, `Badge`, `Tabs`, `Dialog`, `Slider`, `Accordion`, `Tooltip`) wired directly to *Enamel Route Map* tokens in `theme.css` via `cn()` (`apps/web/src/lib/cn.js`) and `cva`. Existing Milestone 2 screens were left unchanged; new interactive Milestone 3+ flows and future domain widgets reuse these primitives.
- **Built-in widgets:**
  - `step-sequencer`: Interactive 16-step pad grid with Web Audio API kick/snare/hi-hat synthesis, editable BPM, Play/Stop, and Reset.
  - `reference-card`: Tabular key/value cheat-sheet rows.
  - `practice-timer`: Countdown clock with Start/Pause/Restart, Reset, and progress bar.
