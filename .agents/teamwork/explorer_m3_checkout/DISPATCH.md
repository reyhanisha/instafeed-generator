## 2026-10-02T07:51:24Z
You are explorer_m3_checkout, investigating the checkout engine and voucher redemption breakdown for Milestone M3 of Voucher Scheme V.2.

Your working directory is:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m3_checkout

Authoritative References to read:
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_2/PROJECT.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/TEST_READY.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/tests/Feature/VoucherSchemeV2/Support/VoucherSchemeV2TestHarness.php
- d:/01_WORK/_Active/IAM/TM/development/tm-web/app/Domain/Commerce/Actions/PrepareCheckoutAction.php

CRITICAL SAFETY INVARIANT:
- Non-destructive database operations ONLY. NEVER run migrate:fresh, db:wipe, or reset database.

Task:
1. Initialize progress.md in your working directory.
2. Inspect `voucher_redemptions` table schema and determine if column `pool_deduction_breakdown` (JSON nullable) exists or needs a migration.
3. Inspect `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`:
   - Trace how vouchers are currently applied to items and transactions.
   - Trace how discounts and transactions are calculated.
   - Trace where `VoucherRedemption` records are created and saved.
4. Inspect `VoucherSchemeV2TestHarness.php` (specifically `applyPoolBasedVoucherDeduction` and `calculateReferralCommission` / `calculateFeedbackSessionCommission`) to see exact expected interfaces and return types for M3.
5. Analyze `ApplyPoolBasedVoucherDeductionAction.php` design:
   - Input arguments: `Transaction $transaction, Voucher $voucher, Collection $items` (or DTO).
   - How frozen `pool_allocations` on the voucher are resolved against cart items.
   - Handling of nominal vs percent pool allocations.
   - Breakdown of deductions across `marketing_pool`, `license_pool`, `campaign_pool`, and `margin`.
6. Write your handoff report to `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m3_checkout/handoff.md` and message parent.
