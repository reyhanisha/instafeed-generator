## 2026-10-02T04:21:04Z
You are spec_miner_survey_1, a Spec Miner subagent for Voucher Scheme V.2.

Your working directory is:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/spec_miner_survey_1

Authoritative Original Request path:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md

Approved PRD Specification path:
d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md

## Mission & Objective
Extract and systematically inventory all technical specifications, requirements, database schemas, invariants, mathematical formulas, API request/response contracts, UI behavior, and edge cases from `voucher-scheme-v2-prd.md` and `ORIGINAL_REQUEST.md`.

## Scope Boundaries
- You are read-only.
- Do NOT write or modify application source code or tests.
- Only write metadata and reports to your working directory: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/spec_miner_survey_1/`.

## Tasks & Deliverables
1. Update your `progress.md` with liveness timestamp `Last visited: [timestamp]` throughout execution.
2. Mine all specifications into `spec_report.md` in your working directory, covering:
   - Detailed Schema additions (`product_prices`, `vouchers`, `voucher_affiliates`, `voucher_redemptions`).
   - Strict Business Rules & Mathematical Invariants:
     * Pool sum constraint (`marketing_pool + campaign_pool + license_pool + transaction_fee_pool <= base_price`).
     * Computed margin (`base_price - sum(pools) >= 0`).
     * CommissionRule ceiling cross-validation (referral vs marketing_pool, feedback_session vs license_pool).
     * Voucher pool allocations snapshot integrity (nominal vs percent, frozen snapshot).
     * Match condition semantics (`any` vs `all`).
     * Checkout deduction cascade formulas.
     * Legacy voucher deactivation rules (`is_pool_based = false`, `status = inactive`).
   - API endpoints specifications (`PUT /api/admin/product-prices/{priceId}/pools`, `POST /api/admin/vouchers/simulate-pools`, `POST /api/admin/vouchers`).
   - Warning severity scale (Green, Blue, Amber, Red).
   - Complete Feature Inventory table: #, Feature Name, Description, Source Section, Acceptance Criteria.
3. Write `handoff.md` with hard handoff structure (Observation, Logic Chain, Caveats, Conclusion, Verification Method).
4. Send a completion message to your parent (`send_message`) with your report summary and file path.
