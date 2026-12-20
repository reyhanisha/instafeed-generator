# Dispatch for challenger_m3_2

## Mission
Adversarial Commission Decoupling & Legacy Reactivation Attack Testing for Milestone M3.

## Target Areas:
- `InitializeReferralCommissionAction.php`
- `InitializeFeedbackSessionCommissionAction.php`
- Legacy Reactivation Guard at all 4 layers (Model saving hook, Repository update & updateReferral, Blade UI, Database query)

## Instructions:
1. Initialize `progress.md` in your directory.
2. Adversarially challenge the commission cascade and legacy protection:
   - Attempt to reactivate a legacy voucher via Eloquent `$voucher->update(['status' => 'active'])`, `$voucher->save()`, and direct repository methods. Confirm they are strictly rejected.
   - Test commission calculations when voucher deduction exceeds raw commission (ensure floored at 0, no negative payouts).
   - Test that campaign pool and margin deductions DO NOT reduce referral or feedback session commissions under any circumstances.
3. Author and execute an empirical test script or test case (e.g. in `tests/Feature/VoucherSchemeV2/ChallengerM3CommissionTest.php` with `DatabaseTransactions`).
4. Write `handoff.md` with explicit binary verdict: **APPROVE** or **REQUEST_CHANGES**.
5. Notify parent via `send_message`.

## 2026-10-02T08:21:28Z
[Message] timestamp=2026-10-02T08:21:28Z sender=33c5471b-0ecd-4b82-9c07-6f9cbef6e80c priority=MESSAGE_PRIORITY_HIGH content=You are challenger_m3_2, Challenger 2 for Milestone M3 of Voucher Scheme V.2.

Your working directory is:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/challenger_m3_2

Authoritative References to read:
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/challenger_m3_2/DISPATCH.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_2/PROJECT.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m3/handoff.md

CRITICAL SAFETY INVARIANT:
- Non-destructive database operations ONLY. NEVER run migrate:fresh, db:wipe, or reset database. All tests must use DatabaseTransactions.

Task:
1. Initialize progress.md in your working directory.
2. Adversarially challenge the commission cascade and legacy protection:
   - Attempt to reactivate a legacy voucher via Eloquent $voucher->update(['status' => 'active']), $voucher->save(), and direct repository methods. Confirm they are strictly rejected.
   - Test commission calculations when voucher deduction exceeds raw commission (ensure floored at 0, no negative payouts).
   - Test that campaign pool and margin deductions DO NOT reduce referral or feedback session commissions under any circumstances.
3. Author and execute an empirical test script or test case (e.g. in tests/Feature/VoucherSchemeV2/ChallengerM3CommissionTest.php with DatabaseTransactions).
4. Write your challenge report to d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/challenger_m3_2/handoff.md with explicit verdict: APPROVE or REQUEST_CHANGES.
5. Message parent with your verdict and summary.
