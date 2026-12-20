# Integrating `/ui-ux-pro-max` & `/hallmark` into PRD

A great PRD never says "make the interface clean and modern." It specifies exact visual structures, token sets, interactive states, and anti-slop rules.

---

## 1. UI/UX Pro Max Database Integration

Use the local UI/UX Pro Max search engine to enrich Section 4 of the PRD:

### 1.1 Generate Stack-Specific Guidelines
```bash
cmd /c python .agents/skills/ui-ux-pro-max/src/ui-ux-pro-max/scripts/search.py "<product_type> <industry>" --design-system -p "Project Name" --stack laravel
```

### 1.2 Domain Searches for Key Artifacts
- **Color Palettes:** `python .agents/skills/ui-ux-pro-max/src/ui-ux-pro-max/scripts/search.py "<vibe>" --domain color`
- **Typography Pairings:** `python .agents/skills/ui-ux-pro-max/src/ui-ux-pro-max/scripts/search.py "<genre>" --domain typography`
- **Chart Selection:** `python .agents/skills/ui-ux-pro-max/src/ui-ux-pro-max/scripts/search.py "<metric_type>" --domain chart`
- **UX Best Practices:** `python .agents/skills/ui-ux-pro-max/src/ui-ux-pro-max/scripts/search.py "<flow_type>" --domain ux`

---

## 2. Hallmark Anti-Slop Disciplines

Embed these concrete design rules into the PRD:

### 2.1 Macrostructure Selection (Structural Variety)
Select one named macrostructure from Hallmark:
- **Bento Grid:** Information-dense, modular tile dashboard.
- **Workbench:** Side-rail tool navigation with high-density inspection panels.
- **Long Document:** Editorial, text-and-table narrative flow.
- **Stat-Led:** Key performance indicator cards anchored with real trends.
- **Marquee Hero:** Prominent feature showcase with interactive preview.

### 2.2 Locked Tokens
- Every color must be defined in CSS custom properties using OKLCH or project variables.
- No inline or hard-coded hex codes in component specifications.

### 2.3 Strict 8 Component Interactive States
The PRD must mandate all 8 states for every interactive UI element:
1. `default`: Rest state.
2. `hover`: Subtle brightness/shadow delta (150ms transition).
3. `:focus-visible`: High-contrast 2px focus ring (`--color-focus`).
4. `:active`: Click compression / translateY(1px).
5. `disabled`: Opacity 40%, `aria-disabled="true"`.
6. `loading`: Non-blocking progress indicator (`data-state="loading"`).
7. `error`: Explicit error state with contextual validation hint.
8. `success`: Clear checkmark confirmation.

### 2.4 Slop-Test Verification Gates in PRD
- **Honest Copy:** No fabricated numbers (`trusted by 50,000+`, `10x faster`). Real data or explicit placeholders only.
- **No Italic Headers:** Display headings are upright (`font-style: normal`).
- **No Fake Chrome:** No drawn fake browser bars or mock laptop frames.
- **Mobile Responsive Floor:** Verified at 320px, 375px, 414px, and 768px with zero horizontal scroll (`overflow-x: clip`).
