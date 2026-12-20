# Dispatch for reviewer_m3_2

## Mission
E2E Integration & Commission Waterfall Review for Milestone M3.

## Target Artifacts:
- `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`
- `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php`
- `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php`
- `resources/views/pages/referral/voucher/referral-voucher.blade.php`
- `tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php`
- `worker_m3/handoff.md`

## Instructions:
1. Initialize `progress.md` in your directory.
2. Review the checkout lifecycle, transaction boundary, and commission deduction cascade:
   - Does `marketing_pool_deducted` strictly reduce referral commission?
   - Does `license_pool_deducted` strictly reduce feedback session commission?
   - Do `campaign_pool` and `margin` deductions absorb without affecting commissions?
   - Is `pool_deduction_breakdown` stored as valid JSON on `voucher_redemptions`?
   - Are legacy vouchers properly blocked from reactivation in referral views?
3. Run verification tests:
   ```bash
   php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php --filter="test_t1_f3[1-9]|test_t1_f40"
   php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php
   ```
4. Write `handoff.md` with explicit binary verdict: **APPROVE** or **REQUEST_CHANGES**.
5. Notify parent via `send_message`.

## 2026-10-02T08:21:28Z
You are reviewer_m3_2, Reviewer 2 for Milestone M3 of Voucher Scheme V.2.

Your working directory is:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/reviewer_m3_2

Authoritative References to read:
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/reviewer_m3_2/DISPATCH.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_2/PROJECT.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m3/handoff.md

CRITICAL SAFETY INVARIANT:
- Non-destructive database operations ONLY. NEVER run migrate:fresh, db:wipe, or reset database.

Task:
1. Initialize progress.md in your working directory.
2. Review the checkout lifecycle, transaction boundaries, and commission deduction cascade:
   - Does marketing_pool_deducted strictly reduce referral commission?
   - Does license_pool_deducted strictly reduce feedback session commission?
   - Do campaign_pool and margin deductions absorb without affecting commissions?
   - Is pool_deduction_breakdown stored as valid JSON on voucher_redemptions?
   - Are legacy vouchers properly blocked from reactivation in referral views?
3. Run verification tests:
   `php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php --filter="test_t1_f3[1-9]|test_t1_f40"`
   `php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php`
4. Write your review report to d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/reviewer_m3_2/handoff.md with explicit verdict: APPROVE or REQUEST_CHANGES.
5. Message parent with your verdict and summary.
