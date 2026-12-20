# BRIEFING — 2026-10-02T07:51:50Z

## Mission
Investigate checkout engine and voucher redemption breakdown for Milestone M3 of Voucher Scheme V.2.

## 🔒 My Identity
- Archetype: explorer
- Roles: [explorer, investigator]
- Working directory: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m3_checkout
- Original parent: 33c5471b-0ecd-4b82-9c07-6f9cbef6e80c
- Milestone: M3 (Checkout Engine & Voucher Redemption Breakdown)

## 🔒 Key Constraints
- Read-only investigation — do NOT implement or modify project source code
- Non-destructive database operations ONLY. NEVER run migrate:fresh, db:wipe, or reset database.
- Output comprehensive findings in handoff.md and report to parent via send_message.

## Current Parent
- Conversation ID: 33c5471b-0ecd-4b82-9c07-6f9cbef6e80c
- Updated: 2026-10-02T07:51:50Z

## Investigation State
- **Explored paths**:
  - `voucher_redemptions` table schema and migrations: Column `pool_deduction_breakdown` does not exist in any migration yet. `VoucherRedemption` model lacks JSON cast. Migration is required: `database/migrations/YYYY_MM_DD_HHMMSS_add_pool_deduction_breakdown_to_voucher_redemptions_table.php`.
  - `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`: Traced entire voucher lifecycle, price calculation, bundle proration, `TransactionItem` voucher assignment, `VoucherRedemption` persistence, and commission initialization waterfall.
  - `InitializeReferralCommissionAction.php` and `InitializeFeedbackSessionCommissionAction.php`: Traced legacy waterfall where referral commission consumes voucher first, and remainder is passed to practitioner session. In V2, marketing pool deduction reduces referral commission directly, and license pool deduction reduces feedback session commission directly.
  - `tests/Feature/VoucherSchemeV2/Support/VoucherSchemeV2TestHarness.php`: Traced oracle implementation of `applyCheckoutPoolDeduction` and `calculateEffectiveCommission`.
  - `VoucherPoolSimulationAction.php` and `AdminVoucherController.php`: Inspected snapshot structure and legacy voucher reactivation guard.
- **Key findings**:
  1. `pool_deduction_breakdown` JSON column must be added to `voucher_redemptions` via migration and cast to array in `VoucherRedemption`.
  2. Voucher discount must be determined prior to transaction creation to compute `sub_total`, `total`, and payment gateway payloads.
  3. `ApplyPoolBasedVoucherDeductionAction` should accept cart items (`array|Collection`) and voucher / snapshot (`Voucher|array`), returning `PoolDeductionResultDTO` with array access for 100% interoperability with test suite assertions.
  4. Commission reduction in V2 eliminates waterfall cascade: `marketing_pool_deducted` reduces referral commission, `license_pool_deducted` reduces practitioner commission, while `campaign_pool` and `margin` deductions absorb their own shares without affecting commissions.
  5. Legacy voucher deactivation script and reactivation guard in `AdminVoucherController` must prevent `is_pool_based = false` vouchers from being reactivated.
- **Unexplored areas**: None. All tasks for M3 checkout engine investigation scoped.

## Key Decisions Made
- `ApplyPoolBasedVoucherDeductionAction` designed to normalize both array cart items and Eloquent `TransactionItem`s, and both `Voucher` model and raw snapshot arrays.
- `PoolDeductionResultDTO` designed to implement `\ArrayAccess` and `toArray()` for seamless compatibility with test assertions and Eloquent persistence.
- Backward compatibility: when voucher is legacy (`!$voucher->is_pool_based`), Preserve existing waterfall behavior and store `null` for `pool_deduction_breakdown`.

## Artifact Index
- DISPATCH.md — Stored dispatch instructions
- BRIEFING.md — Persistent context & state
- progress.md — Liveness & task execution tracking
- handoff.md — Final investigation report
