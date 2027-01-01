# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Modular JavaScript (ESM) monorepo: React + Vite + Tailwind CSS PWA (`apps/web`), Fastify + Drizzle ORM `libsql` SQLite local / Turso hosted (`apps/api`), Zod schemas (`packages/schema`), Gemini + Skills + MCP plugin runtime (`packages/runtime`), and outbound Stride MCP server (`packages/mcp-server`). Hosted server in production; localhost in development.

## Users

Primary users are self-directed hobbyist and skill learners—starting with the owner learning electronic music production on iPad with Koala Sampler, then expanding via invite-only accounts to learners across domains such as Arduino/hardware, Godot game dev, languages, and fitness. They pick up an iPad, phone, or laptop for 20–45 minute practice sessions and need immediate clarity on where they left off, what they learned, and what to practice next.

## Product Purpose

Stride transforms unstructured natural-language learning plans (Google Docs, Markdown guides, or prompts) into reactive, living dashboards. It tracks modules, sessions, mini-milestones, and real-world practice targets with attached proof artifacts, captures reflections in a learning journal, hosts domain-specific practice widgets, and pairs with a Gemini agent that non-destructively adapts upcoming sessions based on real progress. Success means returning after several days away, re-orienting in under 10 seconds, practicing smoothly on iPad/phone/desktop, and evolving the plan over time without losing completed work.

## Positioning

Unlike static documents, rigid LMS courses, or gamified quiz apps, Stride pairs natural-language plan ingestion with a modular Gemini + Skills + MCP runtime that evolves future sessions non-destructively around the learner's actual journal notes and practice proof while keeping completed achievements immutable.

## Operating Context

Hosted multi-user responsive web app (PWA-installable on iPad Home Screen alongside hands-on tools like Koala Sampler with wired headphones), also used on phone for quick recaps/journal entries and on desktop for plan creation, manual structure editing, and import/export. Used equally in bright daytime environments and dim evening sessions, requiring full support for both light and dark modes.

## Capabilities and Constraints

- Core capabilities: Course Library + Gemini/Markdown/Google Doc plan creation & import (with preview before save); Course Home (Instant Resume, Living Recap "Learned so far" & "Up next", module timeline); Focused Session Mode (typed resource links with duration/timestamp hints, core exercise, checkable extra drills, attached domain widget, 1-tap wrap-up); full manual CRUD and reordering of course structure; Mini-Milestones & Practice Targets with a Proof Shelf ("Things I Made") for attached links/notes; Learning Journal; persistent multi-thread Gemini agent chat and 1-tap contextual actions with non-destructive patch previews; Pluggable Widget Registry (`step-sequencer`, `reference-card`, `practice-timer`).
- Technical constraints: Invite-only user accounts in v1; server-side `GEMINI_API_KEY` in `.env` with per-user course and monthly token quotas (`FREE_MAX_COURSES=1`, `FREE_MONTHLY_TOKENS=150000`; `owner` unlimited); completed items, artifacts, and journal entries are immutable to agent patches; modular drop-in plugin architecture for agents, `SKILL.md` skills, MCPs, and widgets; `AGENTS.md`, `llms.txt` (repo root and `/llms.txt`), outbound Stride MCP server, and WebMCP (`navigator.modelContext`).
- Explicit anti-goals: No gamification clutter (no XP points, streaks, badges, or confetti); no AI-generated arbitrary executable widget code; no continuous two-way live Google Docs prose sync in v1; no implementation plans committed to the git repository.

## Brand Commitments

- Name: **Stride**.
- Fresh visual identity (no existing logo, color system, or legacy brand guide).
- Grounded, calm, practical tone—progress is communicated through real completed sessions, milestones, and tangible practice proof rather than gimmicky rewards.

## Evidence on Hand

- Approved design specification: `docs/specs/2027-01-01-stride-design.md`.
- Real first case study (committed under `packages/schema/fixtures/`): *Music Production Learning Plan – Koala Sampler (iPad)* — 4 weeks, 4 overarching practice targets, 15 sessions (Week 3 combines Day 2 & 3) with YouTube/Ableton Learning Music/App Store/sample-pack links, timestamp hints (e.g., `24:01`), hands-on exercises, extra drills, weekly mini-milestones & practice targets, and 132 BPM Techno / 172 BPM DnB drum patterns.
- Absences not to fabricate: No user testimonials, paid plan pricing or checkout copy, customer logos, or usage benchmarks.

## Product Principles

1. **Orientation in seconds:** Always surface where the learner left off, what they have learned so far, and the single clearest next session first.
2. **Tangible proof over passive checkboxes:** Highlight real finished artifacts and hands-on practice targets rather than gamified vanity metrics.
3. **Non-destructive evolution:** Adapt upcoming sessions and drills freely while preserving every completed milestone, artifact, and journal entry untouched.
4. **Plug-and-play modularity:** Agents, skills, MCPs, and domain widgets snap in cleanly via declarative folders/registries without rewriting core code.
5. **Equal poise across devices and light:** Designed for comfortable touch use on iPad/phone and fast editing on desktop, in both light and dark modes.

## Accessibility & Inclusion

Comfortable touch targets for iPad and mobile practice sessions, crisp readable contrast in both light and dark modes, clear keyboard/focus states on desktop, and structural responsive layouts across mobile, tablet, and desktop.
