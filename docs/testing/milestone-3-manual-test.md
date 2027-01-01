# Milestone 3 Manual Test Plan — Gemini Agent & Modular Plugin Runtime

Use this checklist to verify Stride's Gemini runtime, multi-thread Study Coach drawer, non-destructive patch review dialog, Plan Architect generator, and Plugins & AI panel across **desktop** (`>=1024px`), **iPad tablet** (`640–1023px`), and **mobile** (`<640px`), in both **light** and **dark** modes.

## Prerequisites

1. Run automated tests & build:
   ```bash
   npm test
   npm run build --workspace=@stride/web
   ```
   Confirm all tests pass across `@stride/schema`, `@stride/runtime`, `@stride/api`, and `@stride/web`.
2. Ensure `.env` has `SESSION_SECRET`, `OWNER_EMAIL`, `OWNER_PASSWORD`, and (for live Gemini tests) `GEMINI_API_KEY` + optional `GEMINI_MODEL` (default `gemini-2.5-flash`).
3. Start the app:
   ```bash
   npm run seed:owner
   npm run dev
   ```

## 1. Plugins & AI Runtime View (With or Without API Key)

- [ ] Sign in as owner and open **Plugins & AI** (desktop rail or tablet tab).
- [ ] Confirm **Agents** lists `plan-architect` and `study-coach` with their skills and built-in tools.
- [ ] Confirm **Skills** lists `stride-learning-plan`.
- [ ] Confirm **MCP Servers** lists `gdrive` as `disabled` and `owner-only` (server boots cleanly even without Drive credentials).
- [ ] Confirm quota readout shows `Unlimited (owner tier)` for owner and `used / 150,000` bar for free accounts.
- [ ] When `GEMINI_API_KEY` is blank, confirm badge reads `GEMINI_API_KEY not set` and the Study Coach composer shows an honest offline notice.

## 2. Plan Architect — AI Course Generation & Markdown Import

*(Requires `GEMINI_API_KEY`)*

- [ ] Open **All Courses** → **Generate / Import with AI**.
- [ ] On **Describe a goal**, enter a short learning goal (e.g., `"2-week beginner watercolor urban sketching, 30 min/day"`) and click **Generate Preview**.
- [ ] Confirm a validated course preview appears inside expandable Radix Accordion sections **without** consuming a course slot yet.
- [ ] Click **Discard** or **Save Course** (confirm saving persists the course and opens it).
- [ ] Test **Import Markdown / Notes** with a pasted or uploaded `.md` file and confirm preview preserves real links and exercises.

## 3. Live Study Coach Drawer & Multi-Thread Chat

*(Requires `GEMINI_API_KEY`)*

- [ ] Open **Study Coach** from the rail, top bar, Session Mode, or mobile bottom tab bar.
- [ ] Send a message (e.g., `"Give me 2 extra drills for my current session"`) and confirm:
  - [ ] Text streams live (SSE deltas).
  - [ ] Tool badges (`get_course_context`, `propose_plan_patch`) appear.
  - [ ] Additive `add_drills` updates appear immediately inside the active session without erasing completed drills.
- [ ] Create a **+ New** conversation thread, send a question, switch back to the first thread, refresh the browser, and confirm both threads persist independently.
- [ ] Delete a thread and confirm it disappears cleanly.

## 4. Non-Destructive Structural Patch Review & Recap Refresh

- [ ] Ask Study Coach to make a structural change (e.g., `"Add a bonus Day 5 session to Week 1"`).
- [ ] Confirm the top bar shows the amber **Review Coach patch** pill and the coach drawer displays a **Needs review** card (the course plan is **not** modified yet).
- [ ] Click **Review & Apply** → verify the focus-trapped Radix Dialog lists the proposed ops and the completed-item safety banner; test closing via `Escape` and clicking **Apply patch** (or **Reject**).
- [ ] Confirm completed sessions, drills, milestones, artifacts, and journal notes remain unchanged after applying.
- [ ] On **Route & Plan**, click **Refresh** on the **Up next** Living Recap card → confirm recap updates and **Undo** restores the previous recap.
- [ ] **Stale patch check:** Stage a pending structural patch, manually edit the plan (incrementing `Plan v`), then try to apply the pending patch → confirm `409` conflict message appears with a **Regenerate patch** action.

## 5. Free-Tier Token Quota (`429`)

- [ ] Temporarily test with a free account whose `FREE_MONTHLY_TOKENS` is small (e.g., `250`) and confirm subsequent AI calls return `429 TOKEN_LIMIT_REACHED` with clear messaging.

## 6. Responsive Layout & Mobile Header Fix

- [ ] **Desktop (`1440×900`):** Rail shows `Widget Catalog` and `Plugins & AI`; Study Coach opens as a `460px` right slide-over drawer.
- [ ] **iPad Tablet (`820×1080`):** Tablet tab bar shows compact `Widgets` and `Plugins` tabs (no stretched full-width button); touch targets remain comfortable (`>=44px`).
- [ ] **Mobile (`390×844`):** Mobile header is compact with NO duplicated `Widget Catalog` button; Study Coach opens full-screen with safe-area-aware composer padding in both light and dark modes.
