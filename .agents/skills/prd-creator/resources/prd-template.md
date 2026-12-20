# Antigravity Product Requirements Document (PRD)

> **Document Status:** Draft | In Review | Approved  
> **Target Release:** v1.0.0 / Milestone  
> **Authors & Roles:** Product Architect (Lead)  
> **Integrated Workflows:** `/grill-me` (Scoping) · `/boost` (Spikes) · `/ui-ux-pro-max` (Design System) · `/hallmark` (UX Discipline) · `/plan` (Roadmap) · `/teamwork` (Delegation) · `/goal` (Autonomous Run)

---

## 1. Executive Summary & Problem Statement

### 1.1 Objective
- [1–2 sentence high-level summary of what is being built and the target business/user outcome]

### 1.2 The Problem
- **Current State:** [What does the system do right now? What are the limitations or pain points?]
- **Negative Impact:** [Why is this a problem? Data loss, friction, slow workflows, churn?]
- **Success Criteria:** [Measurable outcome defining when this feature is declared successful]

---

## 2. Target Users & Personas

| Persona | Core Needs | Technical Literacy | Frequency of Use | Primary Device |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Actor** | Fast data entry, reliable reporting | Intermediate | Daily (Power user) | Desktop (1920x1080) |
| **Secondary Actor** | Read-only executive dashboard | Low | Weekly | Mobile / Tablet |

---

## 3. Functional Requirements & User Stories

### 3.1 User Stories & Acceptance Criteria
- **US-01: [Feature Title]**
  - **As a** [user persona]
  - **I want to** [perform specific action]
  - **So that** [achieve specific value/outcome]
  - **Acceptance Criteria (Gherkin format):**
    - `Given` [initial state or preconditions]
    - `When` [action triggered]
    - `Then` [expected observable outcome]

### 3.2 Feature Scope Boundaries
- **In-Scope (Must Have for MVP):**
  - [Core capability 1]
  - [Core capability 2]
- **Out-of-Scope (Deferred to v2):**
  - [Speculative feature or nice-to-have]
  - [Complex edge cases deferred by agreement]

---

## 4. UI/UX & Design Specification

> Guided by **[`ui-ux-pro-max`](file:///d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/skills/ui-ux-pro-max/SKILL.md)** and **[`hallmark`](file:///d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/skills/hallmark/SKILL.md)**.

### 4.1 Visual System & Archetype
- **Hallmark Macrostructure:** [Bento Grid | Workbench | Long Document | Marquee Hero | Stat-Led | etc.]
- **Genre & Theme:** [Editorial | Modern-Minimal | Atmospheric | Playful] · Theme: [e.g. Cobalt / Coral / Atelier / etc.]
- **UI/UX Pro Max Stack:** [laravel | react | nextjs | html-tailwind | etc.]

### 4.2 Design Tokens & Visual Hierarchy
```css
/* Hallmark & UI Pro Max Design Tokens */
:root {
  --color-paper: oklch(...);
  --color-ink: oklch(...);
  --color-accent: oklch(...);
  --color-focus: oklch(...);
  
  --font-display: '...', sans-serif;
  --font-body: '...', sans-serif;
  --font-mono: '...', monospace;
  
  --space-unit: 4px;
}
```

### 4.3 Component Interactive States (Strict 8 States)
Every interactive element (buttons, cards, inputs, selects) must implement all 8 states:
1. `default`: Baseline rest state.
2. `hover`: Subtle elevation or accent shift (transition: 150ms ease-out).
3. `:focus-visible`: 2px solid `--color-focus` outline (never outline: none).
4. `:active`: 1px translateY compression.
5. `disabled`: 40% opacity, pointer-events: none, aria-disabled="true".
6. `loading`: Skeleton placeholder or inline spinner (`data-state="loading"`).
7. `error`: Red accent border + inline feedback message (`data-state="error"`).
8. `success`: Green confirmation checkmark + notification (`data-state="success"`).

### 4.4 Responsive Verification Gates
- [ ] **320px (Narrow Mobile):** No horizontal scroll (`overflow-x: clip`), single-column layout.
- [ ] **375px (Standard Mobile):** Touch targets ≥ 44x44px, no two-line clickable buttons.
- [ ] **768px (Tablet):** Collapsed navigation transitions to drawer/pill.
- [ ] **1024px+ (Desktop):** Full multi-pane workbench or bento grid view.

---

## 5. Technical Architecture & Spikes

> For high-risk decisions, run **[`/boost`](file:///C:/Users/reyha/.gemini/config/global_workflows/boost.md)** dual-track spikes before freezing this section.

### 5.1 Architecture & Data Flow
```mermaid
flowchart LR
    Client["Client / Blade View"] --> Controller["Controller / Action"]
    Controller --> Service["Domain Service"]
    Service --> Repo["Repository / Eloquent Model"]
    Repo --> DB[("Database")]
```

### 5.2 Technical Spikes & Causal Proof (`/boost`)
- **Investigation / Trade-off:** [Describe high-risk technical question, e.g. Locking mechanism or pagination vs cursor]
- **Track A (Hypothesis):** [Proposed solution architecture]
- **Track B (Adversarial Falsifier):** [Edge case, race condition, or failure scenario tested]
- **Synthesis:** [Verified proof why this architecture is immune to race conditions/bottlenecks]

### 5.3 Data Schema & Contracts
- **Database Tables / Migrations:**
  - `table_name`: Columns, indexes, constraints, foreign keys.
- **API Contracts / Payload:**
  - `POST /api/v1/resource` -> Request payload & response schema.

---

## 6. Edge Cases, Security & Non-Functional Requirements

### 6.1 Edge Cases & Failure Handling
- **Empty State:** [What does the user see when zero records exist? Actionable empty state graphic + CTA]
- **Offline / Network Drops:** [How does the UI handle 500 error or network timeout?]
- **Concurrency & Race Conditions:** [Optimistic locking or DB transaction isolation level]

### 6.2 Security & Permissions
- **Authorization Gate:** [Policies, roles, RBAC checks: `can('manage-feature')`]
- **Input Sanitization:** [Strict form validation rules, CSRF token, XSS escaping]
- **Audit Logging:** [Sensitive operations recorded with actor_id, timestamp, IP]

### 6.3 Performance Budgets
- **Response Time:** API p95 < 200ms.
- **Query Count:** Zero N+1 queries. Eager loading enforced on all relation calls.

---

## 7. Execution Plan & Multi-Agent Delegation

> Bridges directly to **[`/plan`](file:///C:/Users/reyha/.gemini/config/global_workflows/plan.md)** and **[`/teamwork`](file:///C:/Users/reyha/.gemini/config/global_workflows/teamwork.md)**.

### 7.1 Role Allocation & Model Tiers
| Task Package | Primary Role | Model Tier | Scope / Target Files |
| :--- | :--- | :--- | :--- |
| **Phase 1: DB & Core Services** | `deep-reasoner` | Gemini Pro (`'pro'`) | Migrations, Domain Models, Service Logic |
| **Phase 2: UI Views & Components** | `fast-worker` | Flash (`'flash'`) | Blade/React views, CSS tokens, Components |
| **Phase 3: Integration & Tests** | `fast-worker` | Flash (`'flash'`) | Unit tests, Feature tests, Seeders |
| **Phase 4: Acceptance Audit** | `gatekeeper` | Flash / Pro (`'flash'`) | Fresh-context verification & DoD audit |

### 7.2 Verification Commands (Hooks)
```bash
# Verification 1: Run feature test suite
php artisan test --filter=FeatureNameTest

# Verification 2: Check code style and linter
composer check-style

# Verification 3: Validate PRD adherence
python .agents/skills/prd-creator/scripts/validate_prd.py path/to/prd.md
```

### 7.3 Definition of Done (DoD)
- [ ] All functional acceptance criteria pass with exit code 0.
- [ ] All 8 component states implemented and visually verified.
- [ ] No N+1 queries detected.
- [ ] Unit & integration test coverage ≥ 80% on new paths.
- [ ] Gatekeeper approval verified with tool execution evidence.
