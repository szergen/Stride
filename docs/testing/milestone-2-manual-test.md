# Milestone 2 Manual Test Plan — Core App MVP

Use this checklist to verify Stride's full-stack Core App MVP across **desktop** (`>=1024px`), **iPad tablet** (`640–1023px`), and **mobile** (`<640px`), in both **light** and **dark** modes.

## Prerequisites

1. Copy `.env.example` to `.env` and set `OWNER_EMAIL`, `OWNER_PASSWORD`, and `SESSION_SECRET`.
2. Run automated checks:
   ```bash
   npm test
   npm run build --workspace=@stride/web
   ```
   Confirm all tests pass across `@stride/schema`, `@stride/runtime`, `@stride/api`, and `@stride/web`.
3. Seed the owner account and start dev servers:
   ```bash
   npm run seed:owner
   npm run dev
   ```
   API runs on `http://127.0.0.1:3001`; Web app runs on `http://localhost:5173` (proxying `/api` to `3001`).

## 1. Auth, Invites & Free-Tier Quota

- [ ] **Unauthenticated gate:** Opening `http://localhost:5173` shows the *Enamel Route Map* login/register screen with working light/dark toggle.
- [ ] **Owner sign-in:** Sign in with `OWNER_EMAIL` / `OWNER_PASSWORD` and confirm the session persists across a full page refresh.
- [ ] **Invite creation:** Open **Invites** (visible only to `owner`), create an invite with `Max uses: 1`, and copy the code.
- [ ] **Invalid invite rejected:** Sign out, switch to **Use invite code**, submit a bogus code → shows clear error (`403`) and does not log in.
- [ ] **Valid invite signup:** Register a second learner with the copied code → lands on **All Courses** showing `0/1 courses used`.
- [ ] **Invite exhaustion:** Sign out and attempt registering again with the same code → rejected with error.
- [ ] **Free-tier cap (`402`):** As the free user, click **Load Koala Sampler Demo** (succeeds, `1/1 courses used`), then try **Create blank course** → shows a clear `402` quota message without adding a second course.
- [ ] **Tenant isolation:** Confirm the free user cannot see the owner's courses or the **Invites** nav item.

## 2. Course Library, Import & Export

- [ ] **Load Koala Sampler Demo:** Loads the 4-week, 15-session course with 2 starter journal notes.
- [ ] **Create blank course** *(as owner)*: Creates a new course and switches to it.
- [ ] **Import Stride JSON:** Export a course as `.json`, paste or upload it under **Import Stride JSON**, click **Validate JSON**, verify preview summary, and import *(as owner)*.
- [ ] **Export Markdown & JSON:** Click `.md` and `.json` on a course card; verify clean downloaded files.
- [ ] **Delete course:** Click trash icon → inline **Confirm delete** / **Cancel** appears (no browser popup).

## 3. Course Home, Route Map & Manual Edit Mode

- [ ] **Route Map banner:** Confirm completed stops (emerald), active stop (amber), upcoming stops (cobalt), and ringed scarlet practice targets are legible and clickable.
- [ ] **Instant Resume + Living Recap:** Verify active session title, duration, last completed label, **Continue Session**, **Learned so far**, and **Up next** cards align cleanly.
- [ ] **Week switcher:** Switch between `W1`, `W2`, `W3`, `W4` and confirm session list, milestones, and target strip update.
- [ ] **Manual Edit Mode:** Toggle **Edit Plan**:
  - [ ] Completed sessions (`D1`, `D2`) remain locked (no delete/move controls).
  - [ ] Add an upcoming session, rename it inline, move it up/down among upcoming sessions, and delete it.
  - [ ] Add a milestone, practice target, and new week module.
  - [ ] Toggle a milestone checkbox and refresh the page to confirm persistence (`Plan v` increments).

## 4. Focused Session Mode & Domain Widgets

- [ ] **Open active session (`W1·D3`):** Shows **Current session** pill, resources with duration/timestamp chips, core exercise, drills, and interactive **16-Step Pattern Reference** (`step-sequencer`).
- [ ] **Step Sequencer audio:** Toggle pads, adjust BPM, click **Play** (audible kick/snare/hi-hat pulse + playhead highlight), **Stop**, and **Reset**.
- [ ] **Session Switcher & Jump to current:** Select a completed session (`W1·D2`) from the dropdown → pill switches to `Completed · Reviewing` and **Jump to current** appears; clicking it returns to the active session.
- [ ] **Checkable drills:** Toggle a drill checkbox and refresh to confirm persistence.
- [ ] **Reference Card & Practice Timer:** Open `W1·D1` (`reference-card`) and `W1·D4` (`practice-timer`); test Start/Pause/Reset on the countdown timer.
- [ ] **Wrap up session:** Click **Wrap up session** on an active session, tick milestone(s), add a short reflection note, click **Complete & Save** → session advances to completed and note appears in **Learning Journal**.

## 5. References & Completed History

- [ ] **Scope toggle:** Defaults to **Up to now**; switching to **Entire course** reveals all W1–W4 links.
- [ ] **Search & type filters:** Filter by text (e.g., `Ableton`) and chips (`video`, `interactive`, `download`, `tool`).
- [ ] **Source-session jump:** Click a `W1·D2` badge → opens that exact session in **Session Mode**.
- [ ] **Completed So Far archive:** Lists finished sessions with drill fractions and working **Review** buttons.

## 6. Learning Journal, Proof Shelf & Coach Preview

- [ ] **Journal CRUD:** Add a new note with tag `mix-note`, edit its body/tag, filter by tag chip, refresh to verify persistence, and delete it.
- [ ] **Proof Shelf:** Click **Attach proof** on a practice target, enter title + optional URL + note, save → target turns **Shipped**; remove the artifact to confirm deletion works.
- [ ] **Study Coach Preview Drawer:** Click **Coach** / **Study Coach** → slide-over drawer opens explaining live Gemini streaming arrives in Milestone 3 (no fake AI replies). Closes cleanly via `X` or backdrop click.

## 7. Responsive Layout, Theme Parity & PWA

- [ ] **Desktop (`1440×900`):** Sticky `236px` midnight-enamel left rail, `62px` top bar, full horizontal Route Map, no horizontal overflow in light and dark modes.
- [ ] **iPad Tablet (`820×1080`):** Rail collapses into horizontal scrollable tabs (`>=44px` tap height), Route Map fits cleanly, stacked single-column plan/session grids remain readable.
- [ ] **iPad / Mobile PWA:** Verify `manifest.webmanifest`, icon, and service worker register in DevTools → Application (no `/api/*` responses cached).
- [ ] **Mobile (`390×844`):** `56px` midnight-enamel header, focused corridor Route Map, 5-tab fixed bottom bar (`Plan`, `Session`, `Refs`, `Journal`, `Coach`) with active amber indicator, `Journal | Proof Shelf` segmented toggle, full-screen Coach drawer, and zero horizontal overflow or overlapping controls in light and dark modes.
