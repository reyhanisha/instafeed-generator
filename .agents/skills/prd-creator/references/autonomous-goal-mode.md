# Autonomous Long-Running Execution (`/goal`)

When PRD generation or implementation is flagged with `/goal`, Antigravity operates autonomously until all deliverables and verification gates are satisfied.

---

## 1. Goal Mode Invariants

1. **No Early Halts:** Do not stop on statements of intent or ask permission for standard intermediate steps. Drive the entire cycle through tool calls.
2. **Grounding in Evidence:** Never claim a phase is complete without running real verification commands and inspecting output logs.
3. **Continuous Auditing:** Run `scripts/validate_prd.py` to ensure the document meets all quality standards before completing.
4. **Completion Marker:** Conclude the workflow by outputting `<!-- GOAL_COMPLETE -->` only when all criteria are satisfied.

---

## 2. Autonomous PRD Lifecycle

```mermaid
flowchart TD
    Start["User Ask + /goal"] --> Recon["Phase 1: Codebase Reconnaissance\n(Map models, schemas, existing views)"]
    Recon --> DesignDS["Phase 2: UI/UX Pro Max & Hallmark Scan\n(Generate tokens & select macrostructure)"]
    DesignDS --> BoostSpike["Phase 3: Boost Architectural Spike\n(Dual-track proof for data invariants)"]
    BoostSpike --> DraftPRD["Phase 4: Draft Complete PRD\n(Populate all 7 sections)"]
    DraftPRD --> ValidateScript["Phase 5: Execute validate_prd.py\n(Check section presence, tokens, DoD)"]
    ValidateScript --> CheckResult{"Score >= 80 & 0 Errors?"}
    CheckResult -- "No" --> RefinePRD["Refine Missing Sections"]
    RefinePRD --> ValidateScript
    CheckResult -- "Yes" --> PlanHandoff["Phase 6: Generate Plan Artifact & Report"]
    PlanHandoff --> Complete["Output <!-- GOAL_COMPLETE -->"]
```

---

## 3. Self-Correction Loop
If `validate_prd.py` fails:
1. Parse the output JSON or console warnings.
2. Identify missing sections (e.g. missing 8-state specs or verification hooks).
3. Use `replace_file_content` to amend the PRD.
4. Re-run `validate_prd.py` until it returns exit code 0.
