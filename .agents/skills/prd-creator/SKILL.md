---
name: prd-creator
description: >-
  Architect comprehensive, production-ready Product Requirement Documents (PRDs)
  integrated with /grill-me, /boost, /ui-ux-pro-max, /hallmark, /plan, /teamwork, and /goal.
  Use when the user asks to write, generate, or review a PRD, scope a new product feature,
  design end-to-end specifications, or align business requirements with technical architecture.
---

# PRD Creator — End-to-End Product & Architecture Engine

This skill transforms raw product ideas into battle-tested, production-ready Product Requirement Documents (PRDs). It bridges business intent, anti-slop UI/UX design, deep architectural proof, and multi-agent execution plans.

---

## 1. Integrated Tooling Matrix

| Integrated Skill / Workflow | Phase in PRD Lifecycle | Role & Purpose |
| :--- | :--- | :--- |
| **`/grill-me`** | Phase 1: Scoping | Systematically interviews the user to resolve branching decisions using `ask_question`. |
| **`/ui-ux-pro-max`** | Phase 2: Design Intelligence | Queries design database for tokens, palettes, font pairings, charts, and stack rules. |
| **`/hallmark`** | Phase 2: UX Discipline | Enforces anti-AI-slop design, macrostructures, locked tokens, and strict 8-state UI. |
| **`/boost`** | Phase 3: Architectural Spikes | Performs dual-track hypothesis & adversarial falsification for high-risk data/concurrency. |
| **`/plan`** | Phase 4: Implementation Roadmap | Translates the approved PRD into an atomic, phased `<appDataDir>/brain/<id>/plan.md`. |
| **`/teamwork`** | Phase 5: Multi-Agent Handoff | Decomposes tasks for `deep-reasoner` (Pro), `fast-worker` (Flash), and `gatekeeper`. |
| **`/goal`** | Phase 6: Autonomous Execution | Orchestrates long-running, self-auditing execution verified by tests and exit codes. |

---

## 2. The 5-Phase PRD Lifecycle

```mermaid
flowchart TD
    Idea["Raw Feature Ask"] --> P1["Phase 1: Discovery & Clarification\n(/grill-me + Codebase Reconnaissance)"]
    P1 --> P2["Phase 2: UI/UX & Design Specification\n(/ui-ux-pro-max + /hallmark Macrostructure)"]
    P2 --> P3["Phase 3: Deep Technical Invariant Spikes\n(/boost Dual-Track Architecture & Causal Proof)"]
    P3 --> P4["Phase 4: PRD Assembly & Automated Audit\n(Template Population + validate_prd.py)"]
    P4 --> P5["Phase 5: Execution Handoff\n(/plan Artifact & /teamwork Delegation Briefs)"]
```

### Phase 1: Discovery & Interactive Interview (`/grill-me`)
- Before asking questions, inspect existing code (`list_dir`, `grep_search`, `view_file`) — never ask what the codebase already answers.
- For ambiguous scope, actors, or business invariants, trigger the [`/grill-me` protocol](./references/grill-me-integration.md) using `ask_question` with structured options and `(Recommended)` choices.

### Phase 2: UI/UX Specification (`/ui-ux-pro-max` & `/hallmark`)
- Run UI Pro Max CLI to query design systems, palettes, and stack conventions:
  `python .agents/skills/ui-ux-pro-max/src/ui-ux-pro-max/scripts/search.py "<product_type>" --design-system -p "<Project>"`
- Enforce Hallmark principles: pick a concrete macrostructure (Bento, Workbench, Long Document, etc.), lock tokens in `:root`, mandate all 8 component interactive states, and verify mobile breakpoints (320px–768px). Details in [`design-integration.md`](./references/design-integration.md).

### Phase 3: Technical Spikes & Causal Proof (`/boost`)
- For risky architecture (locking, migrations, caching, auth boundaries), run [`/boost` dual-track investigation](./references/boost-spikes.md):
  - **Track A (Pro):** Hypothesis generator (optimal pattern).
  - **Track B (Pro):** Adversarial falsifier (edge cases, race conditions, memory leaks).
  - **Synthesis:** Document unified causal proof in PRD § 5.2.

### Phase 4: PRD Assembly & Automated Audit
- Draft the PRD using [`resources/prd-template.md`](./resources/prd-template.md).
- Run the validation tool to check section completeness and readiness:
  ```bash
  python .agents/skills/prd-creator/scripts/validate_prd.py path/to/draft-prd.md
  ```
- Verify all gates in [`resources/prd-checklist.md`](./resources/prd-checklist.md).

### Phase 5: Execution Handoff (`/plan`, `/teamwork`, `/goal`)
- Generate the Antigravity Plan Artifact at `<appDataDir>\brain\<conversation-id>/plan.md` ([`plan-and-teamwork-handoff.md`](./references/plan-and-teamwork-handoff.md)).
- If running under `/goal`, proceed autonomously through implementation, continuous testing, and gatekeeper audit ([`autonomous-goal-mode.md`](./references/autonomous-goal-mode.md)), concluding with `<!-- GOAL_COMPLETE -->`.

---

## 3. Quick Reference Assets

- **Gold-Standard Sample:** [`examples/sample-prd.md`](./examples/sample-prd.md)
- **Standard PRD Template:** [`resources/prd-template.md`](./resources/prd-template.md)
- **Quality Checklist:** [`resources/prd-checklist.md`](./resources/prd-checklist.md)
- **Validation Script:** [`scripts/validate_prd.py`](./scripts/validate_prd.py)
