---
version: 1
slug: "apps-web"
primary_target: "apps/web"
related_targets: []
---

# Surface Brief — Stride App (`apps/web`)

- **Scope:** Core authenticated learning workspace (Route & Plan, Focused Session Mode, Learning Journal & Proof Shelf, Study Coach drawer).
- **Mode:** Operate
- **Audience:** Self-directed hobbyist and skill learners on iPad (PWA), phone, and desktop, in both bright daytime rooms and dim evening sessions.
- **Job:** Re-orient in under 10 seconds, complete a focused practice session with resources/drills/widgets, record real proof artifacts and journal reflections, manually refine plans, and let the Gemini Study Coach non-destructively adapt upcoming work.
- **Proof:** Real *Koala Sampler — Techno & DnB* 4-week plan (16 sessions, overarching targets, weekly milestones, 132/172 BPM beat sequencer, journal notes).
- **Constraints:** Light and dark mode parity; zero gamification clutter; zero eyebrows or one-sided borders on rounded cards; standard accessible web controls with >=44px touch targets on mobile/tablet.
- **Open decisions:** Final app implementation awaits user approval of the responsive mockups (`.impeccable/mocks/index.html`).

## Direction contract

- **THESIS:** Stride turns a self-directed learning plan into a live wayfinding route rather than a static document or generic grey task tracker, putting current position, living recap, and real practice targets in one immediate gaze.
- **OWN-WORLD:** Midnight-blue enamel navigation rail (`#102347` light / `#0B1224` full ground dark), porcelain reading canvas (`#F4F6FA` & `#FFFFFF` light / `#121E3A` surfaces dark), humanist transit sans (`Public Sans`) paired with tabular `JetBrains Mono` for timings/BPM, and four disciplined signal inks (emerald completed, amber current stop, cobalt upcoming, scarlet ringed practice-target interchanges) over standard responsive web controls.
- **STORY:** A learner opens Stride on iPad, phone, or laptop after days away, immediately sees their completed route, active stop, and next 35-minute session, practices with contextual drills and widgets, records proof artifacts and journal reflections, and lets the Gemini Study Coach non-destructively evolve upcoming stops.
- **FIRST VIEWPORT:** Desktop: left midnight-enamel rail (`236px`), clean top bar (`62px`) with course title, theme toggle, and Coach update indicator, full-width horizontal Course Route Map banner at the top of the workspace, Instant Resume + Living Recap band immediately below, and Week 1 session list alongside milestones and latest journal note. Tablet: collapsible rail / compact top navigation. Mobile: compact top bar + focused corridor map + bottom 5-item icon tab bar.
- **FORM:** `wayfinding-cartography-signage-midnight-transit-diagram` (competitive challenger selected over assigned index 7), `seed:d5fe442e8828f976`.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
