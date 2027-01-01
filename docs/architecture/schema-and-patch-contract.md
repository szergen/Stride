# Schema & Non-Destructive Patch Contract (`@stride/schema`)

This document describes the canonical data model and patch safety rules implemented in [`packages/schema`](../../packages/schema/src/index.js).

## Canonical Entities (`entities.js`)

All entities use opaque, stable string IDs (`min(1)`). Every ID inside a `Course` tree is verified unique by `CourseSchema.superRefine(assertUniqueIds)` so patch targeting is never ambiguous.

| Entity | Role | Key Fields |
|---|---|---|
| `Course` | Root learning plan | `id`, `userId`, `title`, `domain`, `description`, `status` (`active \| completed \| archived`), `version` (monotonic int), `sourceType` (`generated \| markdown \| gdoc`), `sourceRef?`, `recapLearned`, `recapNext`, `recapUpdatedAt`, `overarchingTargets[]`, `modules[]` |
| `Module` | Week or major stage | `id`, `order`, `title`, `goal`, `summary?`, `sessions[]`, `milestones[]`, `practiceTargets[]`, `widgets[]` |
| `Session` | Focused study block | `id`, `order`, `label`, `title`, `estimatedMinutes?`, `goal?`, `resources[]`, `exercise?`, `drills[]`, `widgets[]`, `status` (`pending \| in_progress \| completed \| archived`), `completedAt?` |
| `Resource` | External learning link | `id`, `title`, `url`, `type` (`video \| interactive \| article \| download \| tool`), `durationHint?`, `timestampHint?`, `note?` |
| `Drill` | Checkable practice rep | `id`, `title`, `description`, `origin` (`plan \| agent`), `completed`, `completedAt?` |
| `Milestone` | Skill checkpoint | `id`, `title`, `moduleId?`, `completed`, `completedAt?` |
| `PracticeTarget` | Tangible deliverable | `id`, `title`, `description?`, `scope` (`course \| module`), `moduleId?`, `completed`, `completedAt?`, `artifacts[]` |
| `Artifact` | Proof of completion | `id`, `practiceTargetId`, `title`, `url?`, `note?`, `createdAt` |
| `JournalEntry` | Learner reflection note | `id`, `courseId`, `sessionId?`, `title?`, `body`, `tags[]` (`reflection \| mix-note \| blocker \| idea`), `createdAt`, `updatedAt` |
| `WidgetConfig` | Pluggable domain widget | `id`, `widgetType`, `title?`, `props` |
| `PlanRevision` | Immutable patch audit row | `id`, `courseId`, `baseVersion`, `newVersion`, `actor` (`user \| agent`), `agentId?`, `rationale`, `patchOps[]`, `previousRecap?`, `status`, `createdAt` |
| `Conversation` | Persistent chat thread | `id`, `userId`, `courseId`, `sessionId?`, `agentId`, `title`, `createdAt`, `updatedAt` |
| `ChatMessage` | Message inside a thread | `id`, `conversationId`, `role` (`user \| assistant \| tool`), `content`, `toolCallsJson?`, `planRevisionId?`, `tokenCount?`, `createdAt` |

### Widget Validation Strategy

Known widgets are strictly validated via `WidgetConfigSchema`:
- `step-sequencer`: `bpm` in `40..300`, optional `presetLabel`, `tracks[]` with 16-item arrays of `0 | 1`.
- `reference-card`: non-empty `items[]` of `{ label, value, note? }`.
- `practice-timer`: `durationMinutes` in `1..240`, optional `label`.

Unknown `widgetType` values parse safely with `z.record(z.unknown())` so future or external plugin widgets do not break course loading; the frontend renders a graceful fallback card when a widget type is not registered.

## Non-Destructive Plan Patch Contract (`patch.js`)

Stride owns the live structured plan once created or imported. AI agents evolve upcoming content via typed patch operations passed to `applyPlanPatch(course, patchInput)`.

### Confirmation Policy (`classifyPatchConfirmation`)

| Mode | Operations | Behavior |
|---|---|---|
| `auto_apply` | `add_drills`, `add_resource`, `update_recap` | Additive micro-updates apply immediately with agent attribution, audit log, and (for `update_recap`) a `previousRecap` snapshot for simple undo. |
| `requires_approval` | `insert_session`, `update_upcoming_session`, `reorder_upcoming_sessions`, `add_module`, `add_milestone`, `add_practice_target`, `archive_upcoming_item` | Stored as `pending_approval` and presented in the UI as a "Review & Apply" preview card. |

### Hard Server-Side Invariants

1. **Optimistic Version Locking:** `patchInput.baseVersion` must equal `course.version`; otherwise `applyPlanPatch` fails with `STALE_VERSION`.
2. **Atomic Execution:** The input course is deep-cloned via `structuredClone` before applying any operation. If any op fails (or final schema validation detects duplicate IDs), `applyPlanPatch` returns `{ ok: false, code, error }` with zero mutation to the caller's object.
3. **Completed-Item Immutability:** Any `completed` session, drill, milestone, practice target, or any target with attached `artifacts` cannot be rewritten, archived, removed, or reordered (`COMPLETED_ITEM_IMMUTABLE` / `INVALID_REORDER`).
4. **`in_progress` Boundary:** Sessions in `in_progress` status accept additive ops (`add_drills`, `add_resource`) without touching completed child drills, but reject structural rewrites or archiving (`IN_PROGRESS_REWRITE_FORBIDDEN`).
5. **Safe Reordering:** `reorder_upcoming_sessions` must list every existing session ID in the target module exactly once and keep every `completed` session at its original index (`INVALID_REORDER`).

### Error Codes

`INVALID_PATCH` · `STALE_VERSION` · `NOT_FOUND` · `COMPLETED_ITEM_IMMUTABLE` · `IN_PROGRESS_REWRITE_FORBIDDEN` · `DUPLICATE_ID` · `INVALID_REORDER`

## Case Study Fixture (*Koala Sampler*)

- Source Markdown: [`packages/schema/fixtures/koala-sampler-plan.md`](../../packages/schema/fixtures/koala-sampler-plan.md)
- Validated Seed JSON: [`packages/schema/fixtures/koala-sampler-course.json`](../../packages/schema/fixtures/koala-sampler-course.json)
- Loader: `loadKoalaSamplerFixture()` returns a fresh validated `Course` object with 4 modules, 4 overarching targets, 15 sessions (including Week 3 `Day 2 & 3`), real timestamps (`24:01`, `17:18`, `28:17`, `25:18`), and both `step-sequencer` widgets (`132` BPM Techno and `172` BPM DnB).
