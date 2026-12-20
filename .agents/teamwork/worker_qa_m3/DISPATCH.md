## 2026-10-17T08:29:53Z
You are a QA & Verification Specialist (teamwork_preview_worker), persona: Alex (teamwork_QA_alex).
Your role: QA Specialist Alex.
Your working directory is: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_qa_m3`.

MANDATORY FIRST STEP:
Read the authoritative user request and acceptance criteria in:
`d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically under `## 2026-10-17T07:48:04Z`).
Also read:
- Scope document: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_6/SCOPE.md`
- Backend Worker handoff: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_backend_m1/handoff.md`
- Frontend Worker handoff: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_frontend_m2/handoff.md`
- Test Suite Explorer handoff: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_3/handoff.md`

FILES YOU EXCLUSIVELY OWN:
- `tests/Feature/VoucherSchemeV2/PercentageVoucherBasePriceCalculationTest.php` (new comprehensive feature test suite)
- Any minor test assertion refinements in `tests/Feature/` or `tests/Unit/` if needed for R4.

TASK INSTRUCTIONS (R4):
1. Create `tests/Feature/VoucherSchemeV2/PercentageVoucherBasePriceCalculationTest.php` with thorough feature tests covering:
   - **Test 1**: 10% voucher on Rp 200.000 product with Rp 30.000 campaign pool produces exact Rp 20.000 deduction absorbed by campaign pool (AC baseline).
   - **Test 2**: 25% voucher on Rp 200.000 product with Rp 30.000 campaign pool and Rp 40.000 margin produces Rp 50.000 total deduction with waterfall spillover (Rp 30.000 campaign pool + Rp 20.000 margin).
   - **Test 3**: Backend simulation action & controller endpoint: verify 10% on 200.000 returns `allocated = 20000`, `remaining = 10000`, and `is_valid = true`.
   - **Test 4**: Backend simulation blocker: verify 50% on 200.000 to campaign pool returns `allocated = 100000`, exceeds 30.000 capacity, produces blocker warning, and `is_valid = false`.
   - **Test 5**: Checkout commission reduction cascade: marketing pool deduction reduces referral commission payout accurately.
   - **Test 6**: Multi-quantity cart item scaling: quantity = 2 correctly scales percentage deductions.
   - Use `use DatabaseTransactions;` trait so tests never persist or corrupt data.
2. Run test execution:
   Run the newly created feature test suite:
   ```powershell
   php artisan test tests/Feature/VoucherSchemeV2/PercentageVoucherBasePriceCalculationTest.php
   ```
   Run all existing related test suites to verify 100% green without regressions:
   ```powershell
   php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php
   php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php
   php artisan test tests/Feature/Admin/VoucherPoolSimulationTest.php
   php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php
   php artisan test tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php
   php artisan test tests/Feature/Commerce/VoucherAffiliatePractitionerBindingTest.php
   php artisan test tests/Feature/VoucherSchemeV2
   ```
3. Document all test results, execution times, and assertion counts in `handoff.md`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

SAFETY RULE:
NEVER execute migrate:fresh, db:wipe, or any command that drops or resets the active database.

When done, write `handoff.md` in your working directory and notify caller via `send_message`.
