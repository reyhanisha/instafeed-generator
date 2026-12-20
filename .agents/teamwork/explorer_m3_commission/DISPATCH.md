## 2026-10-02T07:51:24Z
You are explorer_m3_commission, investigating commission waterfall reductions and legacy voucher deactivation for Milestone M3 of Voucher Scheme V.2.

Your working directory is:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m3_commission

Authoritative References to read:
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_2/PROJECT.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/TEST_READY.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/app/Domain/Commission/Actions/InitializeReferralCommissionAction.php
- d:/01_WORK/_Active/IAM/TM/development/tm-web/app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php

CRITICAL SAFETY INVARIANT:
- Non-destructive database operations ONLY. NEVER run migrate:fresh, db:wipe, or reset database.

Task:
1. Initialize progress.md in your working directory.
2. Inspect `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php`:
   - Trace how referral commission is currently calculated and persisted.
   - Determine how to accept and apply `$marketingPoolDeducted` to reduce the commission payout (`max(0, $rawCommission - $marketingPoolDeducted)`).
3. Inspect `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php`:
   - Trace how feedback session (practitioner) commission is calculated and persisted.
   - Determine how to accept and apply `$licensePoolDeducted` to reduce the commission payout (`max(0, $rawCommission - $licensePoolDeducted)`).
4. Inspect legacy vouchers in the database:
   - Check current count and attributes of vouchers where `is_pool_based = false`.
   - Determine how the legacy deactivation migration / command should be constructed (`UPDATE vouchers SET status = 'inactive' WHERE is_pool_based = 0`).
   - Check where the legacy reactivation guard is enforced and verify full coverage.
5. Write your handoff report to `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m3_commission/handoff.md` and message parent.
