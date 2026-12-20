# Antigravity PRD Quality & Readiness Checklist

Use this checklist before finalizing any PRD or handing it off to `/plan`, `/teamwork`, or `/goal`.

---

## 1. Problem & Scoping Gate (`/grill-me`)
- [ ] **Single Job Defined:** The core problem statement clearly states what pain is being solved and for whom.
- [ ] **Explicit Invariants & Boundaries:** Strict in-scope vs out-of-scope lists are specified (no speculative scope creep).
- [ ] **Interviews Completed:** Ambiguities were systematically resolved using targeted multiple-choice queries (`ask_question`).
- [ ] **Measurable Success Metrics:** Success criteria contain verifiable metrics (no ungrounded "make it 10x faster").

---

## 2. UI/UX & Design Gate (`/ui-ux-pro-max` & `/hallmark`)
- [ ] **Structural Variety Selected:** Macrostructure explicitly chosen from Hallmark (e.g. Bento, Workbench, Long Document, etc.) instead of generic layouts.
- [ ] **Token System Bound:** Specific color variables (paper, ink, accent, focus) and font stacks declared without hard-coded random hex values.
- [ ] **Complete 8-State Specification:** Every interactive element defines styling for `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`, `error`, and `success`.
- [ ] **Responsive Breakpoints:** Explicit rules defined for 320px, 375px, 768px, and 1024px+.
- [ ] **Anti-Slop Compliance:** No fabricated metrics ("trusted by 50k+"), no italic headers, no fake browser chrome wrappers.

---

## 3. Architecture & Invariant Gate (`/boost`)
- [ ] **Causal Proof on High-Stakes Tech:** Dual-track hypothesis & adversarial falsification performed on risky logic (locking, caching, auth, migrations).
- [ ] **Data Model & Schema:** Tables, foreign keys, indexes, and nullability explicitly listed.
- [ ] **API Contract Defined:** Endpoints, HTTP verbs, payload parameters, and response status codes specified.
- [ ] **Security & RBAC:** Authorization policies and permission checks documented for all endpoints/actions.

---

## 4. Execution Readiness Gate (`/plan`, `/teamwork`, `/goal`)
- [ ] **Atomic Subtask Decomposition:** Tasks are classified as Independent (parallelizable) vs Dependent (sequential).
- [ ] **Model Tier Allocation:** Architecture/complex logic assigned to `deep-reasoner` (Gemini Pro), surgical code/tests assigned to `fast-worker` (Flash).
- [ ] **Verification Hooks:** Concrete shell commands (`php artisan test ...`, `npm run ...`) provided to verify completion objectively.
- [ ] **Blast Radius Assessment:** Affected files identified, minimal-edit philosophy preserved (`replace_file_content` over complete rewrites).
- [ ] **Rollback Strategy:** Clear rollback plan in case of failure or regression.
