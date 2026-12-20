---
name: tm-frontend-craft
description: Hybrid anti-slop frontend craft system combining Hallmark structural rigor, UI/UX Pro Max design intelligence, and Taste Skill's local multi-viewport Finish Gate checker. Use for building, redesigning, or verifying frontend pages and UI components (Laravel Blade, Vue 3 + Inertia, Tailwind CSS, Bootstrap/Metronic) with mandatory rendered verification.
---

# TM Frontend Craft (Hallmark × UI/UX Pro Max × Taste Finish Gate)

A unified, security-hardened frontend engineering workflow tailored for `tm-web`:
- **Structural Anti-Slop & Token Discipline** from [hallmark](../hallmark/SKILL.md)
- **Domain Design Intelligence** from [ui-ux-pro-max](../ui-ux-pro-max/SKILL.md)
- **Calibrated Staging & Mechanical Multi-Viewport Finish Gate** inspired by Taste Skill—implemented locally with **zero external URL scraping**, **zero unverified scripts**, and **zero indirect prompt-injection surface**.

---

## Mandatory Calibration Before Coding

Before editing or generating any UI, inspect the target view/component and state these calibration knobs in 1 compact block:

1. **Pre-Flight Check (Existing Tokens & Pitfalls):**
   - Identify active stack: `Blade + Canvas/Bootstrap 5` (`resources/views/front/**`), `Vue 3 + Inertia + Tailwind v4` (`resources/js/Pages/**`), or `Admin Metronic` (`resources/views/pages/**`).
   - Preserve existing brand/root tokens (`--tm-primary`, `--tm-navy`, `--tm-ocean`, `--tm-border`, or Tailwind `@theme`).
   - Check layout-level global overrides (e.g. `front/layouts/base.blade.php` sets `@media (max-width: 991px) { section, .py-5 { margin-top: -3rem !important; } }` — every inner `<section>` or `.py-5` MUST reset or avoid this negative pull!).
2. **Design Dials:**
   - `PAGE_KIND`: `editorial | product-landing | app-dashboard | checkout-flow | component`
   - `DESIGN_VARIANCE`: `low | medium | asymmetric`
   - `VISUAL_DENSITY`: `airy | balanced | compact`
   - `MOTION_INTENSITY`: `minimal | purposeful | expressive`

---

## Stage 1 — Design Intelligence (`ui-ux-pro-max`)

When designing a new page, choosing a visual direction, pairing typography/palettes, or designing charts/UX flows, query the local searchable database first instead of guessing:

```bash
cmd /c python .agents/skills/ui-ux-pro-max/src/ui-ux-pro-max/scripts/search.py "<query>" --domain <product|style|color|typography|ux|chart>
cmd /c python .agents/skills/ui-ux-pro-max/src/ui-ux-pro-max/scripts/search.py "<keyword>" --stack <vue|laravel|html-tailwind>
```

---

## Stage 2 — Anti-Slop & Taste Rules

### 1. Structural Anti-Slop (Hallmark Core)
- **Banned AI Tells:** Never emit purple-cyan SaaS gradient heroes, identical 3-column icon-above-heading feature boxes, nested card-in-card wrappers without semantic purpose, thick colored left side-stripe cards, pure `#000000` / un-tinted `#FFFFFF` surfaces when warmth/tint fits, fake statistics (`+47%`), or italic display headings (`h1..h4` always `font-style: normal`).
- **Locked Tokens:** All new colors, spacing, radii, and font stacks must reference `:root` variables or project utility tokens. Never scatter one-off hex colors mid-component.
- **8 Interactive States:** Interactive components (buttons, links styled as controls, inputs, tabs, toggles) must handle `default · hover · :focus-visible · :active · disabled · loading · error · success`.

### 2. First Screen & Section Rhythm (Taste Discipline)
- **First Screen (`hero-screen`, `fold-action`):** Communicate clearly what is offered, for whom, with real product context and a visible primary action inside the initial desktop and mobile viewport—no bloated empty spacer heroes.
- **Section Pacing (`section-height`, `empty-area`):** Each section serves one clear visual job under one clear heading (`h2` -> `h3` -> `h4`, never skipping levels). Avoid dead whitespace voids (>50% empty) and avoid identical back-to-back section rhythms.
- **Equal Edges & Zero Spill (`container-edges`, `off-grid`, `spill`):** Align content edges cleanly with the page grid container (`.container`), use `minmax(0, 1fr)` on all image/card grid tracks so long titles/images never blow out track widths, and set `overflow-x: clip` (never `overflow-x: hidden` on `html/body` which breaks `position: sticky`).

### 3. Visuals, Motion & Mobile Ergonomics
- **Images (`visual-empty`, `images-alt`):** Every `<img>` must load validly (`naturalWidth > 0`), carry meaningful `alt` text, maintain proper aspect ratio (`object-fit: cover` or `contain`), and never duplicate showcase photos within the same band.
- **Motion (`reduced-motion`):** Keep animations purposeful (transitions on hover/focus, single subtle hero entrance). Under `@media (prefers-reduced-motion: reduce)`, all content and headings must remain visible (`opacity: 1`, `visibility: visible`).
- **Accessibility & Phones (`tap-targets`, `no-overlap`):**
  - Single visible `<h1>` per page.
  - Clear `:focus-visible` outlines.
  - WCAG AA contrast (`>= 4.5:1` normal text, `>= 3.0:1` large text >= 18.66px bold or 24px).
  - Mobile primary action buttons/controls comfortably sized (`>= 44px` height recommended; never cramped `< 32px` targets).
  - **Zero overlap** between consecutive blocks, cards, headers, or floating action triggers at `375px`, `768px`, and `1440px`.

---

## Stage 3 — Mandatory Local Finish Gate (`finish-gate.mjs`)

Before reporting any frontend/UI change as complete, run the local Finish Gate checker against the running local server (`http://127.0.0.1` / `http://localhost`):

```bash
node .agents/skills/tm-frontend-craft/scripts/finish-gate.mjs --url http://localhost:8000/<route>
```

Multiple routes can be checked in one pass:

```bash
node .agents/skills/tm-frontend-craft/scripts/finish-gate.mjs --url http://localhost:8000/blogs --url http://localhost:8000/blogs/contoh-slug
```

Options:
- `--viewports 1440x900,768x1024,375x812` (default viewports tested for every URL)
- `--json` (machine-readable output)
- `--timeout 15000` (navigation settle timeout in ms)

### Gate Rules Evaluated Automatically Across Every Viewport
| Rule ID | Severity | What It Verifies |
| --- | --- | --- |
| `mobile-viewport-meta` | FAIL | Page defines `<meta name="viewport" content="width=device-width...">` |
| `spill-horizontal` | FAIL | `documentElement.scrollWidth` and `window.innerWidth` match target viewport width |
| `negative-margin-collision` | FAIL | Inner `<section>` elements on `<= 991px` do not pull `margin-top < -8px` into prior content |
| `no-element-overlap` | FAIL | Sequential cards, sections, headers, and author/contributor boxes do not intersect (`> 4px`) |
| `container-overflow-clip` | FAIL | Non-scrollable elements do not clip child text/cards beyond `clientWidth` |
| `images-loaded` | FAIL | Visible `<img>` tags load completely (`complete && naturalWidth > 0`) |
| `images-alt` | WARN | Non-decorative visible `<img>` tags have an `alt` attribute |
| `images-aspect-sanity` | WARN | Non-covered images do not stretch >1.8x from natural aspect ratio |
| `heading-single-h1` | FAIL | Single visible `<h1>` (fails when `> 1` `<h1>` exists) |
| `heading-hierarchy` | WARN | Heading outline does not skip levels (e.g. `h2 -> h4`) |
| `interactive-accessible-name` | FAIL | Visible buttons and links expose readable text or `aria-label` / `title` / icon `alt` |
| `tap-targets-mobile` | FAIL / WARN | Mobile (`<= 480px`) primary action buttons/CTA controls meet touch ergonomics (FAIL `< 32px`, WARN `< 44px`) |
| `contrast-check` | WARN | Text contrast meets WCAG AA against resolved background luminance |
| `reduced-motion-safe` | FAIL | Emulating `prefers-reduced-motion: reduce` leaves no main sections/headings stuck invisible |
| `zero-placeholder-copy` | FAIL | No `Lorem ipsum`, `[placeholder]`, or `insert text here` artifacts remain |
| `console-and-network-errors` | FAIL | Zero uncaught runtime JS errors and zero same-origin HTTP `>= 400` resource failures |

### Gate Exit Contract
- **`GATE: PASS` (exit code `0`)**: Zero `FAIL` findings across all URLs and viewports (`WARN` items summarized for polish).
- **`GATE: FAIL` (exit code `1`)**: Fix every reported `FAIL` rule in CSS/HTML/Vue and re-run (up to 3 fix-verify rounds) before concluding.

### Security Guarantee
`finish-gate.mjs` **strictly permits `localhost`, `127.0.0.1`, and `[::1]` URLs only**, uses zero external npm/CDN downloads, and never forwards raw DOM prose into agent instructions—eliminating external malware and indirect prompt-injection risks.
