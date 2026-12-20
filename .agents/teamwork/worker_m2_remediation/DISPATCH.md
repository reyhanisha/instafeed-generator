## 2026-10-02T07:19:44Z
You are worker_m2_remediation, the implementation worker for Milestone M2 Audit Remediation.

Your working directory is:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m2_remediation

Authoritative References to read first:
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_2/PROJECT.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/auditor_m2_1/handoff.md
- d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m2_remediation/handoff.md (Contains the exact before/after code blueprint)

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

CRITICAL SAFETY RULES:
- Non-Destructive Environment: NEVER run `migrate:fresh`, `db:wipe`, or commands that reset the active database.
- All automated tests must use DatabaseTransactions or mocks so data changes rollback automatically.

File Write Ownership:
You have exclusive write ownership over:
- `app/Http/Controllers/Admin/AdminVoucherController.php`
- `app/Repositories/Voucher/VoucherRepository.php`
- `tests/Feature/Admin/VoucherPoolSimulationTest.php`
- Files in your working directory `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m2_remediation/`

Scope of Work (strictly follow explorer_m2_remediation/handoff.md §4):
1. Fix `AdminVoucherController::index` (lines 33–36):
   Replace the defective `where('status', 'active')` query with the safe scoped query for affiliators and fallback:
   ```php
   $affiliates = \App\Models\User::whereHas('roles', function ($q) {
           $q->where('name', 'affiliator');
       })
       ->orWhereIn('id', \App\Models\VoucherAffiliate::select('user_id'))
       ->select('id', 'name', 'email')
       ->orderBy('name')
       ->get();

   if ($affiliates->isEmpty()) {
       $affiliates = \App\Models\User::select('id', 'name', 'email')
           ->orderBy('name')
           ->take(50)
           ->get();
   }
   ```
2. Update `app/Repositories/Voucher/VoucherRepository.php`:
   - Wrap `create()` and `update()` multi-table operations in `DB::transaction(...)`.
   - Implement 3-way lifecycle synchronization for `voucher_affiliates` in `update()`: deactivate unselected affiliates (`is_active = false`), reactivate returning affiliates (`is_active = true`), and generate suffix codes for new affiliates.
3. Update `tests/Feature/Admin/VoucherPoolSimulationTest.php`:
   - Add `test_admin_voucher_index_page_loads_successfully_for_authenticated_admin()` asserting that authenticated admin access to `GET route('admin.voucher')` returns HTTP status 200, renders `pages.voucher.voucher`, and supplies `products` and `affiliates`.
4. Verification:
   - Run `php artisan test tests/Feature/VoucherSchemeV2/AuditorM2ForensicIntegrityTest.php` (must pass 100% green, including `test_forensic_admin_voucher_page_and_datatable_loads`).
   - Run `php artisan test tests/Feature/Admin/VoucherPoolSimulationTest.php`
   - Run `php artisan test tests/Feature/VoucherSchemeV2/`
   - Verify 100% PASS with zero database wipes.
5. Write `handoff.md` in your working directory following the Handoff Protocol and message parent.
