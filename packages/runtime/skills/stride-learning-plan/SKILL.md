---
name: stride-learning-plan
description: Author or convert natural-language learning plans into practice-driven, milestone-oriented Stride Course structures ready for @stride/schema validation.
version: 1.0.0
---

# Stride Learning Plan Authoring Skill

Use this skill whenever creating a brand-new learning plan or converting an existing document (Google Doc, Markdown guide, notes, or syllabus) into a **Stride** `Course`. It works identically inside Stride's Gemini `plan-architect` agent and inside external coding agents.

## Core Design Philosophy

- **Practice over passive reading:** Every module drives toward concrete skills and tangible output (`PracticeTarget` deliverables people can finish, record, export, or share—never vague "understand X" slogans).
- **Zero gamification:** Do not invent XP points, streaks, badges, or fake scores. Motivation comes from real completed sessions, milestones, and proof artifacts.
- **Fast re-orientation:** Session labels, goals, exercises, and resource hints must be concise enough to scan in under 10 seconds on an iPad or phone.
- **Preserve real detail:** When converting an existing document, keep every verified link, duration hint (e.g., `~12 min`), timestamp hint (e.g., `24:01`), and hands-on exercise verbatim rather than paraphrasing them away.

## Required Stride Schema Structure (`@stride/schema`)

Produce a valid `Course` object containing:

1. **`Course`**
   - `id`: stable, readable, globally unique slug (e.g., `koala-sampler-techno-dnb`).
   - `title`, `domain` (e.g., `music-production`, `embedded-hardware`, `game-dev`, `language`), `description`.
   - `status`: `active`, `version`: `1`, `sourceType`: `generated | markdown | gdoc`.
   - `recapLearned` & `recapNext`: short, crisp plain-text summaries (1–2 sentences each).
   - `overarchingTargets`: 2–5 course-wide `PracticeTarget` objects (`scope: "course"`, `completed: false`, `artifacts: []`).
   - `modules`: ordered list of `Module` items.

2. **`Module` (weeks / stages)**
   - Unique `id`, sequential `order` (`1, 2, 3...`), clear `title` (e.g., `Week 1: Foundations & Your First Beat`), concrete `goal`, optional `summary`.
   - `sessions`: 3–5 focused `Session` items per module.
   - `milestones`: 2–5 checkable `Milestone` skill checkpoints per module (`moduleId` matching parent).
   - `practiceTargets`: at least 1 real-world `PracticeTarget` (`scope: "module"`) per module describing something tangible the learner makes, records, exports, or shares.
   - `widgets`: optional module-level `WidgetConfig` items.

3. **`Session` (daily / focused practice blocks)**
   - Unique `id`, sequential `order`, short `label` (`Day 1`, `Day 2 & 3`), action-oriented `title`, `estimatedMinutes` (typically `20–45`).
   - `goal`: single crisp sentence defining what done looks like.
   - `resources`: list of `Resource` objects (`id`, `title`, verified `url`, `type`: `video | interactive | article | download | tool`, optional `durationHint`, `timestampHint`, `note`). Never fabricate URLs.
   - `exercise`: short, direct hands-on task.
   - `drills`: 1–3 checkable `Drill` items (`id`, `title`, `description`, `origin: "plan"`, `completed: false`) giving extra reps or variations.
   - `widgets`: optional `WidgetConfig` items attached directly to the session.
   - `status`: `pending` for new plans (`completed` only when preserving imported history).

4. **`WidgetConfig` (curated domain widgets only)**
   Suggest only known registry widgets—never generate executable code:
   - `step-sequencer`: `{ bpm: 40..300, presetLabel?, tracks: [{ name, steps: [16 values of 0 or 1] }] }` (ideal for rhythm/music production).
   - `reference-card`: `{ items: [{ label, value, note? }] }` (ideal for cheat sheets, pinouts, shortcuts, key phrases).
   - `practice-timer`: `{ durationMinutes: 1..240, label? }` (ideal for timed drills, jams, or speaking sprints).

## Unique ID Convention

Every `id` across `Course`, `overarchingTargets`, `modules`, `sessions`, `resources`, `drills`, `milestones`, `practiceTargets`, `artifacts`, and `widgets` MUST be globally unique within the course. Use hierarchical prefixes:
- Course: `<slug>`
- Module: `<slug>-w1`
- Session: `<slug>-w1-d2`
- Resource: `<slug>-w1-d2-res-1`
- Drill: `<slug>-w1-d2-drill-1`
- Milestone: `<slug>-w1-ms-1`
- PracticeTarget: `<slug>-w1-pt-1` (or `<slug>-target-1` for course scope)
- Widget: `<slug>-w1-d2-widget-1`

## Quality Checklist Before Returning a Plan

- Every module has a concrete `goal`, at least one `Milestone`, and at least one tangible `PracticeTarget`.
- Every session fits comfortably in a real practice window (`20–45` min typical) and specifies a concrete `exercise` or `drills`.
- All resource URLs are real and correctly typed (`video`, `interactive`, `article`, `download`, `tool`), preserving timestamps like `24:01`.
- All IDs are unique across the entire JSON document.
- No fake testimonials, XP, streaks, or placeholder URLs (`https://example.com/...`) appear in real user plans.
- Validate the final JSON with `validateCourse(plan)` from `@stride/schema` before saving.

## Adapting Existing Plans

When updating a live course that already has learner progress, NEVER regenerate the full course. Emit typed non-destructive patch ops (`add_drills`, `add_resource`, `insert_session`, `update_upcoming_session`, `reorder_upcoming_sessions`, `add_module`, `add_milestone`, `add_practice_target`, `archive_upcoming_item`, `update_recap`) validated by `applyPlanPatch()` so completed sessions, drills, milestones, practice targets, artifacts, and journal entries remain untouched.
