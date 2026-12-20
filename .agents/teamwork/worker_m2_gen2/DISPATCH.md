## 2026-10-02T06:39:02Z

You are worker_m2_gen2, the implementation worker for Milestone M2 of Voucher Scheme V.2.

Your working directory is:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m2_gen2

Authoritative References to read first:
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_2/PROJECT.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m2_1/handoff.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m2_2/handoff.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m2_3/handoff.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/TEST_READY.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

CRITICAL SAFETY RULES:
- Non-Destructive Environment: NEVER run `migrate:fresh`, `db:wipe`, or commands that reset the active database.
- Database migrations for M2 are ALREADY RUN. Do NOT run destructive commands.
- All automated tests must use `DatabaseTransactions` or mocks so data changes rollback automatically.

File Write Ownership:
You have exclusive write ownership over:
- `routes/api.php`
- `routes/web.php`
- `app/Http/Controllers/Admin/AdminVoucherController.php`
- `app/Repositories/Voucher/VoucherRepository.php`
- `resources/views/pages/voucher/voucher.blade.php`
- `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php`
- `tests/Feature/Admin/VoucherPoolSimulationTest.php`
- Files in your working directory `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m2_gen2/`

Scope of Work for Milestone M2 (Features F07, F08, F10, F11, F12, F13, F14, F15, F16, F23):
1. Route Registration (F12):
   - In `routes/api.php`: Register `Route::post('vouchers/simulate-pools', [VoucherSimulationApiController::class, 'simulate'])->name('api.admin.vouchers.simulate-pools');` inside the admin prefix group.
   - In `routes/web.php`: Register `Route::post('/simulate-pools', [\App\Http\Controllers\Api\Admin\VoucherSimulationApiController::class, 'simulate'])->name('admin.voucher.simulate-pools');` inside the admin voucher route group.
2. Controller & Repository Validation & Creation (F10, F14, F16):
   - In `app/Http/Controllers/Admin/AdminVoucherController.php`:
     Update `add()` validation and payload merging: when `is_pool_based` or `pool_allocations` is present, validate `pool_allocations` (array), `match_condition` (in:any,all), `affiliate_user_ids` (array, exists:users,id). Merge fallback discount fields and pass to `VoucherRepository::create()`. Ensure `update()` handles pool updates and preserves the legacy reactivation guard.
   - In `app/Repositories/Voucher/VoucherRepository.php`:
     Ensure `getDataTable()` eager loads `['products', 'redemptions', 'affiliates.user']`.
3. Admin UI Integration in `resources/views/pages/voucher/voucher.blade.php` (F13, F15, F23):
   - Affiliate Association Section: checkbox toggle `#enable_affiliate_association`, Select2 multi-select `#affiliate_user_ids`, and live suffix code preview badges.
   - Match Condition Selector: radio toggle for `match_condition` (`any` vs `all`).
   - Per-Product Variant Pool Allocation Cards: replace the flat discount row with pool allocation inputs (Campaign, Marketing, Platform Margin, License Pool with Rp / % toggle).
   - Dynamic Simulation & Color-Coded Warnings: JavaScript listener with debounce calling `/api/admin/vouchers/simulate-pools` (or `admin.voucher.simulate-pools`), rendering Green (campaign only), Blue (marketing pool), Amber (margin / license pool with payout warning), and Red (blocker for over-capacity / negative margin, which disables submit button).
   - DataTable status switch: disable reactivation switch with tooltip for inactive legacy vouchers (`is_pool_based = false`).
4. Dedicated Automated Tests:
   - Create `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php` testing nominal, percent, remaining capacity, severity mapping, and over-capacity blocker.
   - Create `tests/Feature/Admin/VoucherPoolSimulationTest.php` testing `POST /api/admin/vouchers/simulate-pools` endpoint with authentication, validation, and JSON response structure.
5. Verification:
   - Execute:
     `php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php tests/Feature/Admin/VoucherPoolSimulationTest.php tests/Feature/VoucherSchemeV2/`
   - Ensure 100% PASS with zero database wipes.
6. Handoff:
   - Write a complete `handoff.md` in your working directory following the Handoff Protocol (Observation, Logic Chain, Caveats, Conclusion, Verification Method).
   - Send a message to parent with your completion report.
