## 2026-10-17T08:49:30Z
You are an Independent Reviewer (teamwork_preview_reviewer).
Your role: Backend & Domain Reviewer.
Your working directory is: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/reviewer_backend_r1`.

MANDATORY FIRST STEP:
Read the authoritative user request and acceptance criteria in:
`d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically under `## 2026-10-17T07:48:04Z`).
Also read:
- Scope document: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_6/SCOPE.md`
- Backend Worker handoff: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_backend_m1/handoff.md`
- QA Worker handoff: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_qa_m3/handoff.md`

TARGET FILES TO REVIEW:
- `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`
- `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`
- `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`

REVIEW OBJECTIVES:
1. Objectively review backend percentage calculation:
   - Is `type === 'percent'` calculated from genuine `base_price` of the product rather than individual pool capacity `$capacity`?
   - In simulation mode, is `$allocated` left unclamped prior to warning checks so that `$allocated > $capacity` raises a blocker warning?
   - In checkout deduction, is percentage deduction capped at available pool capacity via `min($rawDeduction, $capacity)`?
   - Did query hoisting eliminate N+1 queries for `ProductPrice`?
   - Are all 5 pool keys present in `$breakdown` including `'transaction_fee_pool' => 0`?
2. Verify downstream integrations:
   - Does `PrepareCheckoutAction` correctly forward `marketingPoolDeducted` to referral commission and `licensePoolDeducted` to practitioner fee?
3. Execute verification commands:
   ```powershell
   php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php
   php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php
   php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php
   ```
4. Deliver your clear verdict in `handoff.md`:
   - State `VERDICT: APPROVE` or `VERDICT: REQUEST_CHANGES`.
   - Provide concrete evidence for your verdict.

SAFETY RULE:
NEVER execute migrate:fresh, db:wipe, or any command that drops or resets the active database.

When done, write `handoff.md` in your working directory and notify caller via `send_message`.
