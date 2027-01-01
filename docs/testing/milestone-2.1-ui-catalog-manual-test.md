# Milestone 2.1 Manual Test Plan — Widget & UI Catalog (`/widgets`)

Use this checklist to verify the public, zero-auth Widget & UI Catalog route and selective `shadcn/ui` primitives across **desktop** (`>=1024px`), **iPad tablet** (`640–1023px`), and **mobile** (`<640px`), in both **light** and **dark** modes.

## Prerequisites

```bash
npm test
npm run build --workspace=@stride/web
npm run dev:web
```

Open `http://localhost:5173/widgets` (no backend API or sign-in required).

## 1. Zero-Auth Public Access & Navigation

- [ ] Opening `http://localhost:5173/widgets` (and `/catalog`) loads immediately with **no** `/api/auth/me` call in the browser Network tab.
- [ ] Light/dark toggle switches smoothly between porcelain light mode and midnight-enamel dark mode.
- [ ] Clicking **Open App** navigates cleanly to `/` (`AuthGate` when logged out, or workspace when signed in).
- [ ] On `AuthGate`, clicking **Browse Widget & UI Catalog** navigates back to `/widgets`.
- [ ] When signed in on desktop, clicking **Widget Catalog** in the left rail opens `/widgets`.

## 2. Domain Widgets Tab

- [ ] Displays all 3 auto-discovered widgets (`Practice Timer`, `Reference Card`, `Step Sequencer`) with mono `type` badge, category badge, and description.
- [ ] **Practice Timer:** Start, pause, reset, and watch the tabular clock count down cleanly.
- [ ] **Reference Card:** Displays structured key/value rows and notes cleanly.
- [ ] **Step Sequencer:** Toggle pads, adjust BPM, press **Play** (audible Web Audio synth + red `#EF4444` playhead), **Stop**, and **Reset**.
- [ ] **Show JSON / Hide JSON:** Toggles the formatted `WidgetConfig` JSON snippet cleanly with horizontal scroll on narrow screens.
- [ ] **Copy JSON:** Copies valid JSON to the clipboard and briefly flips button label to **Copied**.

## 3. UI Primitives Tab (Selective `shadcn/ui` / Radix)

- [ ] **Buttons & Tooltip:** `Primary`, `Secondary`, `Ghost`, and `Danger` variants match *Enamel Route Map* tokens; hovering or keyboard-focusing the info icon displays the Radix tooltip.
- [ ] **Four-Ink Signal Badges & Swatches:** `Done`, `Active`, `Upcoming`, `Target`, and `Neutral` chips match the swatches cleanly in both light and dark modes.
- [ ] **Sliders:** Dragging `Tempo` and `Swing` sliders updates the live tabular mono readouts cleanly via pointer and arrow keys.
- [ ] **Dialog:** Clicking **Preview Patch Dialog** opens the focus-trapped dialog; pressing `Escape`, clicking `X`, clicking **Cancel**, or clicking **Apply patch** dismisses it cleanly.
- [ ] **Accordion:** Expanding and collapsing both items smoothly reveals the documentation text.

## 4. Fallback States Tab

- [ ] **Unregistered `widgetType`:** Shows graceful fallback card for `chord-wheel-v2` without crashing.
- [ ] **Invalid props:** Shows graceful settings-warning card for malformed `step-sequencer` props (`bpm: 999`, short step array).

## 5. Responsive Layout

- [ ] **Desktop (`1440×900`):** Single-row tabs, 2-column primitives/fallbacks grids, crisp header subtitle.
- [ ] **iPad Tablet (`820×1080`):** Spacious `>=44px` controls, balanced padding, clean wrapping on widget headers.
- [ ] **Mobile (`390×844`):** Concise `Stride Catalog` header title (no truncation), single-row horizontal tabs (`Widgets (3)`, `Primitives`, `Fallbacks`), zero horizontal page overflow.
