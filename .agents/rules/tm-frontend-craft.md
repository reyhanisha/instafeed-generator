---
trigger: always_on
description: Mandatory frontend craft rules and local multi-viewport Finish Gate verification for tm-web UI changes.
---

# TM Frontend Craft & Finish Gate Rule

Whenever creating, modifying, or reviewing frontend views, templates, Vue components, or CSS (`resources/views/**`, `resources/js/**`, `resources/css/**`, `public/**/css/**`):

1. **Follow Skill [tm-frontend-craft](.agents/skills/tm-frontend-craft/SKILL.md):**
   - Preserve existing brand/CSS tokens and declare `PAGE_KIND`, `DESIGN_VARIANCE`, `VISUAL_DENSITY`, and `MOTION_INTENSITY` before editing.
   - Check global mobile layout overrides in `resources/views/front/layouts/base.blade.php` (`@media (max-width: 991px) { section, .py-5 { margin-top: -3rem !important; } }`) and ensure inner sections/containers never pull upward or overlap siblings.
   - Enforce anti-slop discipline, 8 interactive states, WCAG AA contrast, `>= 44px` comfortable mobile touch targets, and `prefers-reduced-motion` visibility.

2. **Mandatory Local Finish Gate Verification:**
   - Before marking a frontend task complete, run the Finish Gate checker against the affected local route(s) on the active dev server (`localhost` / `127.0.0.1` only):
     ```bash
     node .agents/skills/tm-frontend-craft/scripts/finish-gate.mjs --url http://localhost:8000/<route>
     ```
     (Or `npm run ui:gate -- --url http://localhost:8000/<route>` — multiple `--url` flags allowed.)
   - Fix every reported `FAIL` (`spill-horizontal`, `negative-margin-collision`, `no-element-overlap`, `images-loaded`, `tap-targets-mobile`, `reduced-motion-safe`, etc.) and re-run until `GATE: PASS` (`0 FAIL`).
   - **Security Invariant:** Never pass non-local/external URLs to `finish-gate.mjs`. If the local server is not running, verify with `php artisan view:cache; php artisan view:clear` / relevant feature tests and report that Finish Gate requires a running local server.
