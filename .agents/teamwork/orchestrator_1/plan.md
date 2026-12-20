# Project Execution Plan: Voucher Scheme V.2

## Objectives
Implement Voucher Scheme V.2 on the `tm-web` platform according to the approved PRD (`voucher-scheme-v2-prd.md`) and original request (`ORIGINAL_REQUEST.md`), adhering to all non-destructive database safety rules and team orchestration patterns.

## Execution Sequence

### Phase 0: Survey & Reconnaissance
- Dispatch 3 parallel subagents:
  1. `teamwork_preview_spec_miner_survey`: Map exact schema, API, UI, and business rule specifications from `voucher-scheme-v2-prd.md` and `ORIGINAL_REQUEST.md`.
  2. `teamwork_preview_explorer_commerce`: Investigate current Commerce domain (`ProductPrice`, `PrepareCheckoutAction`, checkout flows, database migrations, controllers, and pricing APIs).
  3. `teamwork_preview_explorer_commission`: Investigate current Commission & Voucher models (`Voucher`, `CommissionRule`, `InitializeReferralCommissionAction`, `InitializeFeedbackSessionCommissionAction`, admin blade templates, tests).
- Synthesize findings into `PROJECT.md` at root/working directory with Feature Inventory and Interface Contracts.

### Phase 1: Milestone M1 — Financial Pool Model & Pricing Extension (R1)
- Sub-orchestration / Worker iteration loop:
  - Database migration: add pool columns to `product_prices` safely.
  - Model & Actions: `ProductPrice` computed margin, `ValidatePoolConstraintsAction`, `ValidateCommissionRulePoolCeilingAction`.
  - API & UI: Pool update API, admin pricing view integration, cross-validation warnings.
  - Verification: Reviewer, Challenger, and Forensic Auditor checks.

### Phase 2: Milestone M2 — Unified Voucher Management & Pool Allocation Snapshots (R2)
- Sub-orchestration / Worker iteration loop:
  - Database migrations: `vouchers` extension (`pool_allocations`, `match_condition`, `is_pool_based`), `voucher_affiliates` table.
  - Model & Actions: `Voucher`, `VoucherAffiliate`, `VoucherPoolSimulationAction`, affiliate code generator.
  - API & UI: Unified voucher form, simulation endpoint, License Pool severity warning visual indicators.
  - Verification: Reviewer, Challenger, and Forensic Auditor checks.

### Phase 3: Milestone M3 — Checkout Engine & Commission Deduction Cascade (R3)
- Sub-orchestration / Worker iteration loop:
  - Database migration: `voucher_redemptions` extension (`pool_deduction_breakdown`).
  - Actions refactor: `PrepareCheckoutAction` pool-based deduction cascade, `InitializeReferralCommissionAction`, `InitializeFeedbackSessionCommissionAction`.
  - Legacy isolation: Flag legacy vouchers as inactive and non-pool-based; guard against reactivation.
  - Verification: Reviewer, Challenger, and Forensic Auditor checks.

### Phase 4: Milestone M4 — Scoped Automated Testing & Safe Verification (R4)
- Run dual-track testing verification:
  - Scoped unit tests and feature tests executed strictly without `migrate:fresh` or `db:wipe`.
  - Complete verification of pool constraints, unified voucher simulation, checkout cascade, and legacy isolation.
  - Verification: Reviewer, Challenger, and Forensic Auditor checks.

### Phase 5: Synthesis & Final Presentation
- Compile complete documentation, verification results, and handoff report.
- Deliver executive summary and final status to the parent orchestrator.
