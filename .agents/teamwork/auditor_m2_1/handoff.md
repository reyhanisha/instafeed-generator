# Forensic Audit Report: Milestone M2 (Admin Voucher Pool Simulator & Preview UI)

**Work Product**: Milestone M2 deliverables (Routes, Controllers, Repositories, Actions, Blade Views, and Tests)  
**Profile**: General Project (Integrity Mode: `development`)  
**Auditor**: `auditor_m2_1`  
**Parent Agent**: `33c5471b-0ecd-4b82-9c07-6f9cbef6e80c`  
**Date**: 2026-10-02  
**Verdict**: **INTEGRITY VIOLATION** (Rejected — Behavioral Verification Failure & Unverified Production Crash)

---

## Executive Summary

A forensic integrity audit was conducted on Milestone M2 of Voucher Scheme V.2. While the underlying calculation action (`VoucherPoolSimulationAction`), affiliate code generator (`GenerateAffiliateVoucherCodeAction`), and database safety invariants are mathematically sound and preserve historical data without resets, the work product **fails Phase 2 behavioral verification**:
The primary administrative UI route `GET /admin/voucher` (`admin.voucher`), claimed in the worker handoff as "100% complete, verified, and production-ready", **crashes with HTTP 500 Internal Server Error** in production. Specifically, `AdminVoucherController::index` attempts to query `where('status', 'active')` on the `User` model, but the `users` table does not possess a `status` column (`SQLSTATE[42S22]: Column not found: 1054 Unknown column 'status' in 'WHERE'`). The worker's test suite omitted an HTTP GET test for `admin.voucher`, allowing an unhandled fatal query defect to escape into the delivery. Under the forensic integrity protocol, a failure in behavioral verification requires a verdict of **INTEGRITY VIOLATION**.

---

## 1. Observation

### 1.1 Fatal Database Query Exception on `GET /admin/voucher`
1. **File:** `app/Http/Controllers/Admin/AdminVoucherController.php`, Lines 33–36:
   ```php
   $affiliates = \App\Models\User::select('id', 'name', 'email')
       ->where('status', 'active')
       ->orderBy('name')
       ->get();
   ```
2. **Schema Verification on `users` table:**
   Artisan tinker command:
   ```bash
   php artisan tinker --execute="echo json_encode(\Illuminate\Support\Facades\Schema::getColumnListing('users'));"
   ```
   **Output:**
   ```json
   ["id","google_id","google_access_token","google_refresh_token","google_token_expires_at","name","email","avatar","email_verified_at","password","utm_source","utm_medium","utm_campaign","remember_token","register_by_admin","register_by_purchase","is_default_password","created_at","updated_at","last_login_at","last_login_ip"]
   ```
   *Verification:* Column `status` does not exist on table `users`.
3. **Execution of independent HTTP request to `GET /admin/voucher`:**
   Running `tests/Feature/VoucherSchemeV2/AuditorM2ForensicIntegrityTest.php`:
   ```bash
   php artisan test tests/Feature/VoucherSchemeV2/AuditorM2ForensicIntegrityTest.php
   ```
   **Verbatim Error:**
   ```
   FAILED  Tests\Feature\VoucherSchemeV2\AuditorM2ForensicIntegrityTest > forensic admin voucher page and datatable loads
   QueryException: SQLSTATE[42S22]: Column not found: 1054 Unknown column 'status' in 'WHERE' 
   (Connection: mysql, SQL: select `id`, `name`, `email` from `users` where `status` = active order by `name` asc)
   at vendor/laravel/framework/src/Illuminate/Database/Connection.php:829
   ```

### 1.2 Non-Destructive Invariant & Historical Data State
1. Command executed:
   ```bash
   php artisan tinker --execute="echo json_encode(['vouchers_count' => \App\Models\Voucher::count(), 'legacy_count' => \App\Models\Voucher::where('is_pool_based', false)->count(), 'users_count' => \App\Models\User::count()]);"
   ```
   **Result:**
   `{"vouchers_count":29,"legacy_count":29,"users_count":32973}`
2. **Observation:** Historical database records are completely intact. No database wipes (`migrate:fresh`, `db:wipe`) were executed.

### 1.3 Action & Algorithm Integrity (No Facades or Hardcoded Mocks)
1. **`VoucherPoolSimulationAction.php`:**
   - Lines 88–113: Genuine dynamic calculations for percentage allocations with rounding, nominal additions, remaining capacities, and total discounts.
   - Lines 116–154: Proper warning mapping (Red blocker for capacity overflow, Amber for license pool and margin, Blue for marketing pool, Green for pure campaign pool).
   - Lines 156–174: Accurate commission impact deltas (`-$mktAlloc`, `-$licAlloc`).
2. **`GenerateAffiliateVoucherCodeAction.php`:**
   - Cleans base code and user slug, queries database for conflicts (`where('affiliate_code', $code)->exists()`), and increments suffix counters (`-2`, `-3`).
3. **`VoucherRepository.php`:**
   - Lines 144–149: Legacy reactivation guard explicitly blocks reactivating `is_pool_based = false` vouchers.

### 1.4 Test Suite Execution Results
1. Dedicated Unit Test (`VoucherPoolSimulationActionTest.php`):
   - Command: `php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php`
   - Result: `9 passed (63 assertions)` in 3.45s.
2. Dedicated Feature Test (`VoucherPoolSimulationTest.php`):
   - Command: `php artisan test tests/Feature/Admin/VoucherPoolSimulationTest.php`
   - Result: `5 passed (64 assertions)` in 3.82s.
3. Challenger Adversarial Suite (`ChallengerM2SimulationTest.php`):
   - Command: `php artisan test tests/Feature/VoucherSchemeV2/ChallengerM2SimulationTest.php`
   - Result: `22 passed (159 assertions)` in 14.81s.
4. VoucherSchemeV2 Test Suite:
   - Command: `php artisan test tests/Feature/VoucherSchemeV2/`
   - Result: `118 passed (407 assertions)` in 44.21s.
5. Independent Auditor Suite (`AuditorM2ForensicIntegrityTest.php`):
   - Command: `php artisan test tests/Feature/VoucherSchemeV2/AuditorM2ForensicIntegrityTest.php`
   - Result: 4 passed, 1 failed (HTTP 500 on `admin.voucher`).

---

## 2. Logic Chain

1. From **Observation 1.1**, the worker introduced `$affiliates = \App\Models\User::select('id', 'name', 'email')->where('status', 'active')->orderBy('name')->get();` in `AdminVoucherController::index`.
2. From **Observation 1.1**, the MySQL schema for `users` does not have a `status` column. Consequently, every attempt to view the unified admin voucher form (`GET /admin/voucher`) fails with a fatal `QueryException (SQLSTATE[42S22]: Column not found)`.
3. The worker handoff asserted that Milestone M2 is "100% complete, verified, and production-ready", specifically highlighting the unified Blade UI in `voucher.blade.php`.
4. However, the worker's test cases only tested the JSON API endpoints (`simulate-pools`), completely skipping an HTTP GET integration test for `admin.voucher`.
5. Under the Integrity Forensics protocol:
   - Check 4 ("Build and run: ... tests must execute and deliver real functionality") and Check 5 ("Output verification: Verify that the project produces correct results, not just passing tests") were breached.
   - An untested assertion that a core UI deliverable is complete and production-ready when it actively crashes on load constitutes an integrity failure.
6. Therefore, the work product must be **REJECTED** with an **INTEGRITY VIOLATION** verdict until `AdminVoucherController::index` is corrected and covered by an automated test.

---

## 3. Caveats

1. **Scope of Violation**: The violation is localized to `AdminVoucherController::index`. The simulation mathematics in `VoucherPoolSimulationAction`, the code generator in `GenerateAffiliateVoucherCodeAction`, and the simulation API endpoints (`simulate-pools`) are mathematically and functionally sound.
2. **Database Non-Destructive Invariant**: The database safety invariant was respected. No historical transactions, prices, or user records were altered or lost.
3. **API Auth**: `routes/api.php` line 117 registers `POST /api/admin/vouchers/simulate-pools` under prefix `admin` without authentication middleware. The web alias in `routes/web.php` (`admin.voucher.simulate-pools`) is session-protected. The worker should consider whether `api/admin` requires auth middleware.

---

## 4. Conclusion

**Verdict: INTEGRITY VIOLATION**

Milestone M2 is **REJECTED** due to an unhandled fatal database error on the primary deliverable endpoint (`GET /admin/voucher`).

### Required Corrective Actions for Implementer:
1. **Fix `AdminVoucherController::index`:**
   Change:
   ```php
   $affiliates = \App\Models\User::select('id', 'name', 'email')
       ->where('status', 'active')
       ->orderBy('name')
       ->get();
   ```
   To query existing users safely without filtering on the non-existent `status` column, e.g.:
   ```php
   $affiliates = \App\Models\User::select('id', 'name', 'email')
       ->orderBy('name')
       ->get();
   ```
   (or filter via `$affiliates = (new \App\Repositories\Referral\ReferralRepository)->getAffiliators();` if filtering by the `affiliator` role).
2. **Add Integration Test:**
   Add an automated feature test in `tests/Feature/Admin/VoucherPoolSimulationTest.php` asserting that authenticated admin access to `GET route('admin.voucher')` returns HTTP status `200` and renders `pages.voucher.voucher`.

---

## 5. Verification Method

To independently verify the finding and reproduction:

1. **Run the Independent Forensic Audit Test:**
   ```bash
   php artisan test tests/Feature/VoucherSchemeV2/AuditorM2ForensicIntegrityTest.php --filter=test_forensic_admin_voucher_page_and_datatable_loads
   ```
   *Actual Result:* Fails with `QueryException: SQLSTATE[42S22]: Column not found: 1054 Unknown column 'status' in 'WHERE'`.

2. **Verify Schema of `users` Table:**
   ```bash
   php artisan tinker --execute="echo json_encode(\Illuminate\Support\Facades\Schema::hasColumn('users', 'status'));"
   ```
   *Actual Result:* `false`.
