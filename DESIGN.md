---
name: Stride
description: Enamel Route Map design system for adaptive self-directed learning dashboards across light and dark modes.
colors:
  rail-enamel: "#102347"
  rail-enamel-dark: "#080E1E"
  rail-surface: "#173162"
  rail-surface-dark: "#0F1A33"
  rail-active: "#1E3E7B"
  rail-active-dark: "#17284E"
  rail-border: "#25447F"
  rail-border-dark: "#20335C"
  rail-ink: "#F8FAFC"
  rail-muted: "#B6CAE8"
  rail-muted-dark: "#B4C6E4"
  canvas-porcelain: "#F4F6FA"
  canvas-midnight: "#0B1224"
  surface-card: "#FFFFFF"
  surface-card-dark: "#121E3A"
  surface-alt: "#EEF2F8"
  surface-alt-dark: "#182748"
  border-default: "#D5DCE8"
  border-default-dark: "#23355E"
  border-strong: "#B8C4D8"
  border-strong-dark: "#324A7E"
  ink-primary: "#0F172A"
  ink-primary-dark: "#F8FAFC"
  ink-soft: "#334155"
  ink-soft-dark: "#DCE6F7"
  ink-muted: "#52627A"
  ink-muted-dark: "#B4C6E4"
  action-primary: "#102347"
  action-primary-hover: "#1A3569"
  action-primary-dark: "#2563EB"
  action-primary-hover-dark: "#3B82F6"
  action-ink: "#FFFFFF"
  route-bg: "#102347"
  route-bg-dark: "#0E1933"
  route-border: "#1E3A73"
  route-border-dark: "#233868"
  route-muted: "#BFD2EE"
  signal-done-ink: "#15803D"
  signal-done-ink-dark: "#4ADE80"
  signal-done-bg: "#ECFDF3"
  signal-done-bg-dark: "rgba(22, 163, 74, 0.16)"
  signal-done-border: "#BBF7D0"
  signal-done-border-dark: "rgba(74, 222, 128, 0.35)"
  signal-active-ink: "#9A3412"
  signal-active-ink-dark: "#FCD34D"
  signal-active-dot: "#D97706"
  signal-active-dot-dark: "#F59E0B"
  signal-active-bg: "#FFFBEB"
  signal-active-bg-dark: "rgba(245, 158, 11, 0.16)"
  signal-active-border: "#FCD34D"
  signal-active-border-dark: "rgba(251, 191, 36, 0.35)"
  signal-upcoming-ink: "#1D4ED8"
  signal-upcoming-ink-dark: "#93C5FD"
  signal-upcoming-dot: "#2563EB"
  signal-upcoming-dot-dark: "#3B82F6"
  signal-upcoming-bg: "#EFF6FF"
  signal-upcoming-bg-dark: "rgba(59, 130, 246, 0.16)"
  signal-upcoming-border: "#BFDBFE"
  signal-upcoming-border-dark: "rgba(147, 197, 253, 0.32)"
  signal-target-ink: "#B91C1C"
  signal-target-ink-dark: "#FCA5A5"
  signal-target-dot: "#DC2626"
  signal-target-dot-dark: "#EF4444"
  signal-target-bg: "#FEF2F2"
  signal-target-bg-dark: "rgba(239, 68, 68, 0.16)"
  signal-target-border: "#FECACA"
  signal-target-border-dark: "rgba(252, 165, 165, 0.35)"
typography:
  display:
    fontFamily: "Public Sans, system-ui, -apple-system, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Public Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: 1.375
    letterSpacing: "0em"
  title:
    fontFamily: "Public Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0em"
  body:
    fontFamily: "Public Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.625
    letterSpacing: "0em"
  label:
    fontFamily: "Public Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "0em"
  mono-metric:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
    fontFeature: "\"tnum\""
  mono-clock:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.025em"
    fontFeature: "\"tnum\""
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "12px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  base: "16px"
  lg: "20px"
  xl: "24px"
  2xl: "28px"
components:
  button-primary:
    backgroundColor: "{colors.action-primary}"
    textColor: "{colors.action-ink}"
    rounded: "{rounded.md}"
    padding: "0px 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.action-primary-hover}"
  button-secondary:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "0px 16px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-alt}"
  button-ghost:
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
    padding: "6px 8px"
  input-field:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
    height: "44px"
  panel-card:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.xl}"
    padding: "20px"
  route-banner:
    backgroundColor: "{colors.route-bg}"
    textColor: "{colors.rail-ink}"
    rounded: "{rounded.xl}"
    padding: "16px 24px"
  pill-done:
    backgroundColor: "{colors.signal-done-bg}"
    textColor: "{colors.signal-done-ink}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  pill-active:
    backgroundColor: "{colors.signal-active-bg}"
    textColor: "{colors.signal-active-ink}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  pill-upcoming:
    backgroundColor: "{colors.signal-upcoming-bg}"
    textColor: "{colors.signal-upcoming-ink}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  pill-target:
    backgroundColor: "{colors.signal-target-bg}"
    textColor: "{colors.signal-target-ink}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  nav-rail:
    backgroundColor: "{colors.rail-enamel}"
    textColor: "{colors.rail-ink}"
    width: "236px"
    padding: "20px 14px"
  nav-rail-item-active:
    backgroundColor: "{colors.rail-active}"
    textColor: "{colors.rail-ink}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
    height: "40px"
---

# Design System: Stride

## Overview

**Creative North Star: "Enamel Route Map"**

Stride borrows its discipline from public transit cartography and enameled station signage: calm, high-contrast, built to re-orient a returning learner in seconds. Deep midnight-blue enamel frames navigation and the horizontal Course Route Map, while porcelain reading planes in light mode—and stepped midnight-navy planes in dark mode—hold session recaps, checklists, references, journal notes, and practice widgets with zero decorative clutter.

Every surface earns its signal color. Instead of XP bars, streaks, badges, or confetti, progress is communicated strictly through four wayfinding inks—emerald for completed stops, amber for the single active stop, cobalt for upcoming work, and ringed scarlet for real-world practice targets—paired with humanist sans prose (`Public Sans`) and tabular monospace metrics (`JetBrains Mono`) for durations, versions, dates, and BPM clocks.

The system maintains full light and dark mode parity (`data-theme="light"` and `data-theme="dark"` with native `color-scheme` declarations) because learners practice in both bright daytime rooms and dim evening studios on iPad, phone, and desktop. Controls remain calm and tactile: crisp 1px borders, gentle 8px–12px rounding, subtle surface shifts, and generous touch targets (`>=44px` on mobile and tablet interactive controls).

**Key Characteristics:**
- Midnight-enamel structural framing (`#102347` light, `#080E1E` dark) paired with quiet porcelain (`#F4F6FA`) or deep midnight (`#0B1224`) reading grounds.
- Strict four-ink signal grammar (emerald, amber, cobalt, scarlet) reserved solely for progress, current focus, links/upcoming items, and practice targets.
- Humanist sans-serif readability (`Public Sans`) anchored by tabular monospace (`JetBrains Mono`) for session lengths, counts, BPM, timestamps, and plan versions.
- Zero gamification: progress lives in completed stops, checklists, proof artifacts, and journal reflections.
- First-class light and dark parity driven by semantic CSS custom properties on `:root` and `[data-theme="dark"]`, including browser `color-scheme`.

## Colors

A restrained maritime-navy foundation supports four disciplined transit-signal inks whose luminance and surface opacity adapt automatically between light and dark modes.

### Structural & Canvas Neutrals
- **Rail Enamel** (`#102347` light / `#080E1E` dark): Left desktop navigation rail, mobile top bar, mobile bottom tab bar, and AuthGate narrative column.
- **Rail Surface** (`#173162` light / `#0F1A33` dark): Secondary elevated controls inside enamel chrome (Study Coach preview box, mobile top-bar icon buttons, theme toggle on AuthGate).
- **Rail Active** (`#1E3E7B` light / `#17284E` dark): Selected navigation item fill in the desktop rail.
- **Rail Border** (`#25447F` light / `#20335C` dark): Hairline dividers and button outlines inside enamel chrome.
- **Rail Ink / Muted** (`#F8FAFC` / `#B6CAE8` light, `#B4C6E4` dark): Primary text and quiet metadata on enamel chrome.
- **Canvas Porcelain / Midnight** (`#F4F6FA` light / `#0B1224` dark): Main workspace background behind cards.
- **Surface Card** (`#FFFFFF` light / `#121E3A` dark): Primary `.panel` cards, secondary buttons, form fields, tablet header/tabs, and the Study Coach drawer.
- **Surface Alt** (`#EEF2F8` light / `#182748` dark): Inactive switcher pills, progress-bar tracks, reference-card headers, metadata chips, and hover backgrounds.
- **Border Default / Strong** (`#D5DCE8` / `#B8C4D8` light, `#23355E` / `#324A7E` dark): Card frames, list row dividers, form inputs, and secondary button borders.
- **Ink Primary / Soft / Muted** (`#0F172A` / `#334155` / `#52627A` light, `#F8FAFC` / `#DCE6F7` / `#B4C6E4` dark): Three-step reading hierarchy for headings, prose, and secondary metadata.

### Primary Action
- **Action Primary** (`#102347` light, hover `#1A3569` / `#2563EB` dark, hover `#3B82F6`): High-contrast primary CTAs (`.btn-primary`), active week/filter pills, and active segmented tabs. Paired with **Action Ink** (`#FFFFFF`) in both themes.

### Route Map Banner
- **Route Ground** (`#102347` light / `#0E1933` dark), **Route Border** (`#1E3A73` light / `#233868` dark), **Route Muted** (`#BFD2EE` light / `#B4C6E4` dark): Dedicated dark enamel strip keeping the horizontal SVG route map legible and iconic in both light and dark modes.

### Signal Inks (Progress & Wayfinding)
- **Done Emerald** (`#15803D` text, `#ECFDF3` bg, `#BBF7D0` border light; `#4ADE80` text, `rgba(22, 163, 74, 0.16)` bg, `rgba(74, 222, 128, 0.35)` border dark): Completed sessions, shipped proof artifacts, checked milestones, progress fill bars, and reflection tags.
- **Active Amber** (`#9A3412` text, `#D97706` dot, `#FFFBEB` bg, `#FCD34D` border light; `#FCD34D` text, `#F59E0B` dot, `rgba(245, 158, 11, 0.16)` bg, `rgba(251, 191, 36, 0.35)` border dark): Current session highlight, active navigation indicator bar (`#F59E0B`), brand emblem ring (`#F59E0B`), Instant Resume card border, coach-added drill tag, and conflict banner.
- **Upcoming Cobalt** (`#1D4ED8` text, `#2563EB` dot, `#EFF6FF` bg, `#BFDBFE` border light; `#93C5FD` text, `#3B82F6` dot, `rgba(59, 130, 246, 0.16)` bg, `rgba(147, 197, 253, 0.32)` border dark): Pending sessions, external link icons, keyboard focus rings (`2px solid var(--up-dot)`), `mix-note` tags, and default progress bar state.
- **Target Scarlet** (`#B91C1C` text, `#DC2626` dot, `#FEF2F2` bg, `#FECACA` border light; `#FCA5A5` text, `#EF4444` dot, `rgba(239, 68, 68, 0.16)` bg, `rgba(252, 165, 165, 0.35)` border dark): Open practice targets, destructive delete buttons, validation errors, `blocker` tags, and exhausted invite states.

### Named Rules
**The Four-Ink Signal Rule.** Reserve emerald, amber, cobalt, and scarlet strictly for wayfinding state (Done, Active, Upcoming, Target) and semantically mapped tags. Never deploy them as arbitrary decorative accents or gamified reward colors.
**The Theme-Aware Pair Rule.** Every surface, text, border, and signal pill uses paired `:root` light and `[data-theme="dark"]` CSS custom properties with matching `color-scheme` values so dark mode maintains crisp legibility without blinding flat white fills or invisible dividers.
**The Single-Beacon Focus Rule.** Within any view, only the current active session receives the amber accent border (`--active-border`) and highlighted row background (`--active-bg`), preventing visual competition between stops.

## Typography

**Display & Body Font:** `Public Sans` (`system-ui, -apple-system, sans-serif`), loaded at weights `400`, `500`, `600`, and `700`. A clean, neutral humanist sans designed for civic wayfinding and calm extended reading.
**Label & Metric Mono Font:** `JetBrains Mono` (`ui-monospace, monospace`), loaded at weights `400`, `500`, and `600`, always paired with `font-variant-numeric: tabular-nums` via the `.mono` utility class so durations, step numbers, BPM readouts, version tags, and dates align vertically without jitter.

### Hierarchy
- **Display** (`700`, `30px–36px` / `1.875rem–2.25rem`, line-height `1.25`, tracking `-0.025em`): Authentication hero headline on `AuthGate` only.
- **Headline** (`700`, `19px–24px` / `1.1875rem–1.5rem`, line-height `1.375`): Instant Resume session heading on `CourseHome` (`19px` mobile / `21px` tablet+) and active session title on `SessionMode` (`20px` mobile / `24px` tablet+).
- **Title** (`700`, `15.5px–17px`, line-height `1.4`): Panel headers (`Learned so far`, `Up next`, `Week Milestones`, `Learning Journal`, `Proof Shelf`, `All References So Far`, top-bar course title at `16px`).
- **Body** (`400–500`, `13.5px–14px`, line-height `1.625`): Prose recaps, exercise instructions, journal reflections, resource descriptions, and form labels.
- **Label & Micro** (`600`, `11px–13px`, line-height `1.33`): Status pills, day badges, tab labels, button text (`12px–14px`), and filter chips.
- **Mono Metric** (`500–600`, `11px–12.5px`, `tabular-nums`): Session counts (`2/4`), plan version (`Plan v1`), duration hints (`35m`, `start 24:01`), dates, and step-sequencer indices.
- **Mono Clock** (`600`, `24px` / `1.5rem`, tracking `-0.025em`, `tabular-nums`): Countdown display inside the `practice-timer` widget.

### Named Rules
**The Tabular Metric Rule.** Apply `.mono` (`JetBrains Mono` with `tabular-nums`) to every changing count, duration, timestamp, BPM value, date, and plan version so rows and timers stay rhythmically steady.
**The Calm Scale Rule.** Keep workspace headings compact (`16px–24px`, bold `700`) and reserve display scale (`30px–36px`) exclusively for the unauthenticated entry view. Inside cards, rely on weight and contrast rather than oversized headlines.

## Layout

Stride uses an adaptive three-tier shell spanning mobile, tablet, and desktop with a `1220px` maximum content container inside `<main>`:

- **Desktop (`>=1024px`, `lg:`):** Persistent sticky `236px` left Midnight-Enamel rail (`h-screen`), `62px` top workspace header (`px-7`), and scrollable `<main>` (`px-7 pt-6 pb-10`, `gap-5`).
  - Instant Resume + Living Recap band uses a 3-column asymmetrical grid (`xl:grid-cols-[1.4fr_1fr_1fr]`, `gap-4`).
  - Course Plan and right-hand context stack (Milestones, References summary, Latest Journal Note) use `xl:grid-cols-[1.65fr_1fr]`.
  - Session Mode splits `xl:grid-cols-[1.1fr_1fr]` (Resources + Drills vs. Domain Widgets).
  - References & History splits `xl:grid-cols-[1.45fr_1fr]`.
  - Journal & Proof Shelf splits `xl:grid-cols-[1.15fr_1fr]`.
- **Tablet (`640px–1023px`, `sm:`–`lg:`):** Desktop rail collapses into a horizontal scrollable tab bar beneath the `62px` top header (`px-5`). Active tabs mark position with a `2px` bottom amber border (`--active-dot`). Workspace padding is `px-5 pt-6 pb-10`. Instant Resume spans 2 columns above a paired 2-column Living Recap row (`md:grid-cols-2`).
- **Mobile (`<640px`):** Top bar adopts Midnight-Enamel chrome with safe-area top inset (`calc(3.5rem + env(safe-area-inset-top))`), left Courses icon button (`44×44px`), truncated course title, and right theme toggle (`44×44px`). Navigation moves to a fixed bottom 5-tab enamel bar (`calc(4rem + env(safe-area-inset-bottom))`) with a `3px` amber top indicator bar on the active tab. Workspace uses single-column stacking (`px-3.5 pt-4 pb-24`, `gap-4`). The Course Route Map swaps from the full `1080×106` horizontal SVG to a focused `360×88` corridor showing the active window and target. Journal & Proof Shelf switches between panes with a segmented toggle (`Journal` / `Proof Shelf`).

**Spacing Rhythm:** Base gap between sections is `16px` (`gap-4`) on mobile/tablet and `20px` (`gap-5`) on desktop. Standard card padding is `20px` (`p-5`), expanding to `24px` (`sm:p-6`) for library/invite headers and tightening to `16px` (`p-4`) inside domain widgets.

### Named Rules
**The Touch-Ready Target Rule.** Interactive controls on mobile and tablet maintain a minimum `44px` hit height (and `44×44px` for square icon actions); desktop (`lg:`) optionally tightens compact secondary controls and sequencer pads to `36px–40px`.

## Elevation & Depth

Stride relies primarily on **tonal layering and crisp 1px borders** rather than heavy drop shadows. Light mode separates white cards (`#FFFFFF`) from the cool porcelain ground (`#F4F6FA`) using `#D5DCE8` borders; dark mode steps luminance upward from rail (`#080E1E`) → ground (`#0B1224`) → card (`#121E3A`) → elevated controls (`#182748`) reinforced by `#23355E` borders.

### Shadow Vocabulary
- **Panel Low** (`--shadow-sm`): `0 1px 2px rgba(15, 23, 42, 0.05)` light / `0 2px 6px rgba(0, 0, 0, 0.25)` dark. Subtle grounding applied solely to `.panel` cards.
- **Drawer Overlay** (`--shadow-drawer`): `-12px 0 36px rgba(15, 23, 42, 0.18)` light / `-12px 0 40px rgba(0, 0, 0, 0.5)` dark. Used exclusively on the right-sliding `CoachPreviewDrawer` panel over a translucent backdrop (`rgba(2, 6, 23, 0.45)`).
- **Toast Floating:** Elevated transient notification (`shadow-lg`, `0 10px 15px -3px rgba(0,0,0,0.1)`), anchored `bottom-20` on mobile (above the tab bar) and `bottom-6` on tablet/desktop.

### Named Rules
**The Flat-First Layering Rule.** Establish hierarchy with surface tone shifts and full 4-sided 1px borders rather than decorative shadows or heavy elevation stacks. Reserve directional shadows exclusively for overlays (drawers and toasts).

## Shapes

Every container uses calm, moderate rounding inspired by physical station placards—never sharp industrial corners and never bloated pill cards:
- **Cards, Banners, Drawers & Alert Banners:** `12px` radius (`rounded-xl`, `.panel`).
- **Rail Feature Box:** `10px` radius (`rounded-[10px]`).
- **Buttons, Inputs, Icon Buttons, Week Switchers, Session Rows & Segmented Containers:** `8px` radius (`rounded-lg`).
- **Day Badges, Sequencer Pads & Compact Controls:** `6px` radius (`rounded-md`).
- **Duration/Meta Hint Chips:** `4px` radius (`rounded`).
- **Status Pills, Filter Chips, Progress Tracks & Route Map Nodes:** Full pill/circle (`9999px`).

Borders are strictly full 4-sided `1px` hairlines (`--border` or `--border-strong`) with one deliberate semantic exception: active horizontal tablet tab underline (`2px`) and active mobile bottom tab top indicator (`3px`). Never place one-sided thick accent stripes on rounded cards.

Focus rings are uniform and unmistakable: `2px solid var(--up-dot)` with `outline-offset: 2px` on `:focus-visible` across buttons, links, inputs, textareas, and selects.

## Components

### Course Route Map (`CourseRouteMap`)
*Signature wayfinding banner anchoring the top of Course Home.*
- **Shape & Color:** `12px` rounded enamel card (`--route-bg`, `1px solid --route-border`) housing title, 4-dot inline legend (`Done`, `Active`, `Upcoming`, `Target`), and an interactive SVG route line.
- **Desktop/Tablet SVG (`viewBox="0 0 1080 106"`):** Expands every non-archived session in the active module while collapsing other modules into single summary nodes; places practice targets below the line (`y=86`) as scarlet-ringed interchange circles (`r=10`, `3.5px` stroke). Active stop enlarges (`r=12`, white `3.5px` ring, amber `#F59E0B` fill) with `NOW:` prefix.
- **Mobile SVG (`viewBox="0 0 360 88"`):** Focuses on a 3-session corridor around the active stop plus the active target node. Clicking any node opens that session.

### Buttons (`.btn-primary`, `.btn-secondary`, `.btn-ghost`)
*Tactile, crisp, zero-gradient action controls with `150ms ease` background/color transitions.*
- **Primary:** `--primary` fill, `#FFFFFF` text, `8px` radius, `font-weight: 600`, `min-height: 44px` (`38px–40px` compact desktop variants). Hover shifts to `--primary-hover`. Disabled sets `opacity: 0.6` and `cursor: not-allowed`.
- **Secondary:** `--surface` fill, `--ink` text, `1px solid --border-strong`, `8px` radius. Hover shifts to `--surface-alt`.
- **Ghost:** Transparent fill, `--ink-soft` text, `8px` radius. Hover shifts to `--surface-alt` and `--ink`.

### Panels & Cards (`.panel`)
*Porcelain or deep-navy reading containers framing every module of content.*
- **Structure:** `--surface` fill, `1px solid --border`, `12px` radius, `--shadow-sm`, `20px` padding (`p-5`). Instant Resume card switches border to `--active-border` to spotlight the single next step.

### Status Pills (`.pill-done`, `.pill-active`, `.pill-up`, `.pill-target`)
*Compact semantic badges pairing tinted fills, readable foregrounds, and matching 1px borders.*
- **Structure:** `9999px` radius, `2px 10px` padding (`px-2.5 py-0.5`), `11px–12px` semi-bold text. Used for session status (`Done`, `Active`, `Upcoming`), target status (`Shipped`, `Open target`), journal tags (`reflection`, `mix-note`, `blocker`, `idea`), `coach` drill origin tag, and inline error/conflict notices.

### Form Fields (`.field`)
*Consistent accessible inputs, textareas, and selects.*
- **Structure:** `100%` width, `--surface` fill, `--ink` text, `1px solid --border-strong`, `8px` radius, `0.625rem 0.75rem` padding, `14px` text, `min-height: 44px`. Checkboxes use `18×18px` with `accent-[#15803D]`.

### Navigation (`AppShell`)
*Three-tier enamel-anchored shell adapting seamlessly from desktop rail to tablet tabs and mobile bottom bar.*
- **Desktop Rail (`236px`):** Brand mark (circular `26px` ring in `#F59E0B` with `#F8FAFC` core dot) + `Stride` wordmark, primary Course Line buttons (`Route & Plan`, `Session Mode`, `References`, `Journal & Proof`) with right-aligned `.mono` counts/labels, Workspace links (`Study Coach`, `All Courses`, owner-only `Invites`), Study Coach preview card, and tier/version footer with Sign out.
- **Tablet Bar:** White/navy top bar + horizontal `44px` tab row with `2px` amber bottom border on active tab.
- **Mobile Bars:** Enamel top bar + fixed bottom 5-tab bar (`Plan`, `Session`, `Refs`, `Journal`, `Coach`) with `3px` amber top bar on active tab.

### Coach Preview Drawer (`CoachPreviewDrawer`)
*Right-anchored slide-over dialog (`440px` max on tablet/desktop, full width on mobile).*
- **Structure:** Translucent slate backdrop, `--surface` panel, `1px solid --border-strong` left edge, `--shadow-drawer`, fixed header/footer with scrollable body highlighting planned non-destructive Gemini capabilities and a green immutability callout.

### Domain Practice Widgets (`WidgetRenderer` & Built-Ins)
*Self-contained `.panel` cards discovered dynamically from `apps/web/src/widgets/` with graceful unknown/invalid-props fallback cards.*
- **Step Sequencer (`step-sequencer`):** 16-step Web Audio API percussion grid (`kick` emerald, `snare`/`clap` amber, `hat`/other cobalt), inline BPM input (`40–300`), Play/Stop and Reset buttons, scrollable `min-w-[560px]` track matrix with `44px` touch-height step pads on mobile/tablet (`36px` desktop) and a `2px` scarlet playhead outline (`#EF4444`).
- **Reference Card (`reference-card`):** Flush-header `.panel` (`--surface-alt` header bar with bottom divider) containing responsive 2-column label/value rows (`150px` `.mono` key column on `sm:+`).
- **Practice Timer (`practice-timer`):** Compact countdown bar with `40×40px` state-colored icon tile, `24px` tabular `.mono` clock, Start/Pause/Restart + Reset controls (`44px` minimum height), and a `6px` full-width elapsed progress track shifting from cobalt → amber (running) → emerald (complete).
- **Fallback Cards:** Unknown or invalid widget props render a `role="status"` `.panel` with an icon tile (`--active-bg` or `--surface-alt`), clear explanation, and `.mono` type/issue summary.

## Do's and Don'ts

### Do:
- **Do** use semantic CSS custom properties (`--bg`, `--surface`, `--ink`, `--border`, `--done`, `--active`, `--up`, `--target`) so every new view inherits full light and dark mode parity automatically.
- **Do** pair `Public Sans` prose with `.mono` (`JetBrains Mono`, `tabular-nums`) for counts, BPM, durations, dates, versions, and step indices.
- **Do** restrict signal inks (emerald, amber, cobalt, scarlet) to their fixed meanings: completed, active/current, upcoming/link, and practice target/error.
- **Do** maintain at least `44px` touch target heights on mobile and tablet interactive controls, buttons, inputs, tabs, and sequencer steps.
- **Do** keep cards flat and calm with `1px` full borders, `12px` radius, and `--shadow-sm`, reserving directional shadows for drawers and transient toasts.
- **Do** preserve completed-item visual stability with muted checked styles and green `Done` / `Shipped` badges—never gamified counters or celebratory graphics.

### Don't:
- **Don't** add XP points, streaks, badges, leaderboards, or confetti anywhere in the UI or copy.
- **Don't** put decorative one-sided thick borders (`border-l-4`) on rounded cards; use full `1px` borders or subtle background tints (`--active-bg`) instead.
- **Don't** invent card eyebrows or uppercase micro-kickers above card titles; lead cards directly with their title or a single semantic status pill (`Up next`, `Done`, `Open target`).
- **Don't** use raw Tailwind utility grays or unmapped light-only hex values for surfaces and text, which break dark mode contrast.
- **Don't** stack multiple competing amber focus banners or active borders within the same view—highlight only the single next recommended stop.
