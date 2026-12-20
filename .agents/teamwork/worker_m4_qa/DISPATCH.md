# Dispatch for worker_m4_qa

**Task**: Milestone M4 Final Scoped Automated Testing & Non-Destructive Database Verification  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m4_qa`  
**Parent**: `orchestrator_3`  
**Parent Conversation ID**: `585f3dec-f43e-4f9a-b4ee-f023169522c5`  

## Critical Safety Invariants
- **ZERO DATABASE DESTRUCTION**: You MUST NEVER execute `migrate:fresh`, `db:wipe`, or any command that truncates or resets the database.
- Existing historical data (29 vouchers, 32,973 users, 48 redemptions) must remain 100% intact before and after testing.

## Instructions
1. Query and record the initial database counts via tinker:
   ```bash
   php artisan tinker --execute='echo "Vouchers: " . App\Models\Voucher::count() . ", Active Legacy: " . App\Models\Voucher::where(function($q){ $q->where("is_pool_based", false)->orWhereNull("is_pool_based"); })->where("status", "active")->count() . ", Users: " . App\Models\User::count() . ", Redemptions: " . App\Models\VoucherRedemption::count() . PHP_EOL;'
   ```
2. Run the full scoped Voucher Scheme V.2 test suite:
   ```bash
   php artisan test tests/Feature/VoucherSchemeV2/
   ```
3. Run the M3 and Commerce pool deduction test suites:
   ```bash
   php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php tests/Unit/Domain/Commission/Actions/
   ```
4. Run the M1 and M2 unit & feature test suites:
   ```bash
   php artisan test tests/Unit/Domain/Commerce/Actions/ValidatePoolConstraintsActionTest.php tests/Unit/Domain/Commerce/Actions/ValidateCommissionRulePoolCeilingActionTest.php tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php tests/Feature/Admin/ProductPricePoolTest.php tests/Feature/Admin/VoucherPoolSimulationTest.php
   ```
5. Run the complete combined scoped verification suite:
   ```bash
   php artisan test tests/Feature/VoucherSchemeV2/ tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php tests/Unit/Domain/Commission/Actions/ tests/Unit/Domain/Commerce/Actions/ValidatePoolConstraintsActionTest.php tests/Unit/Domain/Commerce/Actions/ValidateCommissionRulePoolCeilingActionTest.php tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php tests/Feature/Admin/ProductPricePoolTest.php tests/Feature/Admin/VoucherPoolSimulationTest.php
   ```
6. Query and record final database counts via tinker to prove 0 data loss:
   ```bash
   php artisan tinker --execute='echo "Vouchers: " . App\Models\Voucher::count() . ", Active Legacy: " . App\Models\Voucher::where(function($q){ $q->where("is_pool_based", false)->orWhereNull("is_pool_based"); })->where("status", "active")->count() . ", Users: " . App\Models\User::count() . ", Redemptions: " . App\Models\VoucherRedemption::count() . PHP_EOL;'
   ```
7. Document verbatim terminal outputs, test statistics (total tests, passed, failed, duration), and database safety verification in `handoff.md`.
8. Send completion message back to parent orchestrator_3.


## 2026-10-02T08:35:37Z
[Message] timestamp=2026-10-02T08:35:37Z sender=585f3dec-f43e-4f9a-b4ee-f023169522c5 priority=MESSAGE_PRIORITY_HIGH content=You are worker_m4_qa (Role: QA & Verification Specialist, QA / Alex persona) for Milestone M4 of Voucher Scheme V.2.

Working Directory: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m4_qa
Authoritative Original Request: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md
Approved PRD Specification: d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md
Master Project Specification: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_3/PROJECT.md
Dispatch Instructions: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m4_qa/DISPATCH.md

## MANDATORY INTEGRITY WARNING
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## CRITICAL SAFETY INVARIANTS
- NON-DESTRUCTIVE ENVIRONMENT: You MUST NEVER run `migrate:fresh`, `db:wipe`, or commands that reset the active database.
- Existing historical data (29 vouchers, 32,973 users, 48 redemptions) must remain 100% intact before and after testing.

## Mission Tasks:
1. Initialize BRIEFING.md and progress.md in your working directory.
2. Query and log initial database counts via tinker:
   `php artisan tinker --execute='echo "Vouchers: " . App\Models\Voucher::count() . ", Active Legacy: " . App\Models\Voucher::where(function($q){ $q->where("is_pool_based", false)->orWhereNull("is_pool_based"); })->where("status", "active")->count() . ", Users: " . App\Models\User::count() . ", Redemptions: " . App\Models\VoucherRedemption::count() . PHP_EOL;'`
3. Execute the full scoped test suites using `run_command`:
   - Feature VoucherSchemeV2 suite: `php artisan test tests/Feature/VoucherSchemeV2/`
   - M3 & Commerce pool deduction tests: `php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php tests/Unit/Domain/Commission/Actions/`
   - M1 & M2 tests: `php artisan test tests/Unit/Domain/Commerce/Actions/ValidatePoolConstraintsActionTest.php tests/Unit/Domain/Commerce/Actions/ValidateCommissionRulePoolCeilingActionTest.php tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php tests/Feature/Admin/ProductPricePoolTest.php tests/Feature/Admin/VoucherPoolSimulationTest.php`
   - Full combined scoped suite:
     `php artisan test tests/Feature/VoucherSchemeV2/ tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php tests/Unit/Domain/Commission/Actions/ tests/Unit/Domain/Commerce/Actions/ValidatePoolConstraintsActionTest.php tests/Unit/Domain/Commerce/Actions/ValidateCommissionRulePoolCeilingActionTest.php tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php tests/Feature/Admin/ProductPricePoolTest.php tests/Feature/Admin/VoucherPoolSimulationTest.php`
4. Query and log final database counts via tinker to prove zero data loss.
5. Write handoff.md in your directory following Handoff Protocol (Observation, Logic Chain, Caveats, Conclusion, Verification Method).
6. Send completion message to parent orchestrator_3 (Conversation ID: 585f3dec-f43e-4f9a-b4ee-f023169522c5).
