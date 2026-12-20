# Handing Off PRD to `/plan` and `/teamwork`

Once a PRD is approved, it seamlessly bridges into execution without manual re-typing.

---

## 1. Bridging PRD to `/plan`

The PRD author converts the PRD into an Antigravity Plan Artifact located at `<appDataDir>\brain\<conversation-id>/plan.md`.

### Mapping Matrix
| PRD Section | Plan Artifact Equivalent |
| :--- | :--- |
| **§ 1: Executive Summary** | Executive Summary & Business Outcome |
| **§ 5: Technical Architecture** | Architecture & Data Flow Mermaid Diagram |
| **§ 3 & 4: Requirements & UI Specs** | Phase-by-Phase Roadmap with Target Files |
| **§ 7.2: Verification Commands** | Verification Commands (`run_command`) per Phase |
| **§ 6: Edge Cases & Security** | Risk & Blast Radius Assessment |

---

## 2. Multi-Agent Delegation via `/teamwork`

The PRD decomposes work into specialized subagent packages:

```mermaid
flowchart TD
    PRD["Approved PRD"] --> Orch["Orchestrator (Lead)"]
    Orch --> DR["deep-reasoner (Gemini Pro)\n(Data migrations, domain logic, auth)"]
    Orch --> FW["fast-worker (Gemini Flash)\n(Blade/React views, CSS tokens, unit tests)"]
    FW --> GK["gatekeeper (Flash/Pro)\n(Fresh-context audit & test run)"]
    DR --> GK
```

### Delegation Briefs
Every subagent dispatched by the Orchestrator receives a structured brief:
- **Goal:** Specific user story from PRD (e.g. US-01).
- **Target Scope:** Exact files (e.g. `app/Services/AnalyticsService.php`, `resources/views/partials/header.blade.php`).
- **Constraints:** Minimal blast radius (`replace_file_content`), zero unrequested refactoring.
- **Verification Hook:** Concrete command to execute (e.g. `php artisan test --filter=AnalyticsTest`).

### Gatekeeper Verification Gate
Before declaring any PRD phase complete, the `gatekeeper` runs fresh-context checks:
1. Executes verification shell commands and confirms exit code 0.
2. Checks git diff to ensure no out-of-scope edits or accidental file deletions occurred.
3. Certifies all acceptance criteria from the PRD are met.
