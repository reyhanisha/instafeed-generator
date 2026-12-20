# Handoff Report: Milestone M2 — Controllers, APIs, and Blade UI Investigation

**Agent:** explorer_m2_3  
**Role:** explorer, investigation, synthesis  
**Working Directory:** `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m2_3`  
**Milestone:** M2 (Features F07, F08, F10, F11, F12, F13, F14, F15, F16, F23)  
**Date:** 2026-10-02  

---

## 1. Observation

1. **Database Schema Verification (`vouchers` and `voucher_affiliates`):**
   - Executed schema inspection via `php artisan tinker`:
     * `vouchers` table contains 14 columns: `id`, `user_id`, `code`, `discount_type`, `discount_amount`, `pool_allocations` (json), `match_condition` (varchar), `is_pool_based` (boolean), `valid_from`, `valid_until`, `usage_limit`, `status`, `created_at`, `updated_at`.
     * `voucher_affiliates` pivot table exists with 8 columns: `id`, `voucher_id`, `user_id`, `affiliate_code`, `usage_count`, `is_active`, `created_at`, `updated_at`.
   - Verified that models `App\Models\Voucher` and `App\Models\VoucherAffiliate` exist with proper `$casts` (`pool_allocations => array`, `is_pool_based => boolean`), default attributes (`match_condition => any`, `is_pool_based => false`), Spatie ActivityLog integration, and Eloquent relationships (`Voucher::affiliates()`, `VoucherAffiliate::voucher()`, `VoucherAffiliate::user()`).

2. **Domain Actions and Services Verification:**
   - `App\Domain\Voucher\Actions\VoucherPoolSimulationAction`:
     * Located at `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`.
     * Takes `$variantIds`, `$allocations`, and optional `$variantPriceData`.
     * Resolves product prices and variant names from database when not provided in `$variantPriceData`.
     * Evaluates `nominal` vs `percent` allocations across `marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool`, and `margin`.
     * Generates severity warnings:
       - Green (`severity => 'green'`) when only Campaign Pool is deducted.
       - Blue (`severity => 'blue'`) when Marketing Pool is deducted.
       - Amber (`severity => 'amber'`) when Platform Margin is deducted.
       - Amber (`severity => 'amber'`, `level => 'high'`) when License Pool is deducted.
       - Red (`severity => 'red'`, `level => 'blocker'`) and `is_valid = false` when allocation exceeds pool capacity.
     * Computes `commission_impact` for both `referral` and `feedback_session`.
   - `App\Domain\Voucher\Actions\GenerateAffiliateVoucherCodeAction`:
     * Located at `app/Domain/Voucher/Actions/GenerateAffiliateVoucherCodeAction.php`.
     * Cleans base code (`strtoupper(preg_replace('/[^a-zA-Z0-9_-]/', '', $baseCode))`).
     * Creates name slug from user name (`strtoupper(preg_replace('/[^a-zA-Z0-9]+/', '-', $userName))`).
     * Checks collisions against database table `voucher_affiliates` and provided array `$existingCodes`, incrementing suffix counter (`-2`, `-3`, etc.) upon collision.

3. **Current Controller Implementation (`app/Http/Controllers/Admin/AdminVoucherController.php`):**
   - Method `index()`:
     * Already loads active products with variants and prices:
       ```php
       $products = Product::with(['variants' => function($q) {
               $q->select('id', 'product_id', 'variant_name')->with('prices');
           }])->select('id', 'name')->where('status', 'active')->get();
       ```
     * Already loads active users for affiliates:
       ```php
       $affiliates = \App\Models\User::select('id', 'name', 'email')
           ->where('status', 'active')->orderBy('name')->get();
       ```
     * Both `$products` and `$affiliates` are passed to `pages.voucher.voucher` Blade view.
   - Method `add(Request $request)` (lines 50-134):
     * Current validation strictly enforces legacy fields:
       Requires either `discount_type` and `discount_amount` (when `!$request->has('has_spesific_product')`) or `products.*.discount_type` and `products.*.discount_amount` (when `$request->has('has_spesific_product')`).
     * It does not currently accept or validate `pool_allocations`, `match_condition`, or `affiliate_user_ids`.
   - Method `update(Request $request)` (lines 136-231):
     * Calls `$this->voucherRepository->update($details['item_id'], $details)`.
     * `VoucherRepository::update` already includes the reactivation guard:
       ```php
       if ($data['status'] === 'active' && !$voucher->is_pool_based) {
           return [
               'status' => false,
               'message' => 'Voucher legacy non-pool tidak dapat diaktifkan kembali.',
           ];
       }
       ```
     * Returns `status: false, message: ...` when repository blocks reactivation.
   - Method `datatable(Request $request)`:
     * Calls `$this->voucherRepository->getDataTable($dtRequest, $type)`.
     * `VoucherRepository::getDataTable` currently eager loads `['products', 'redemptions']`, but not yet `['affiliates.user']`.

4. **API Controller and Route Structure:**
   - Dedicated Simulation Controller:
     * `app/Http/Controllers/Api/Admin/VoucherSimulationApiController.php` is implemented.
     * Method `simulate(Request $request, VoucherPoolSimulationAction $simulationAction)` validates `variant_ids` (array, min 1) and `allocations` (array).
     * Returns JSON response: `{ "status": true, "data": $simulationResult }`.
   - Route Registration:
     * Route `POST /api/admin/vouchers/simulate-pools` is NOT yet registered in `routes/api.php` or `routes/web.php`.
     * In `routes/api.php`, line 114-116 defines:
       ```php
       Route::prefix('admin')->group(function () {
           Route::put('product-prices/{priceId}/pools', [ProductPricePoolApiController::class, 'update'])->name('api.admin.product-prices.pools.update');
       });
       ```
       Since `routes/api.php` is prefixed with `/api` by `RouteServiceProvider`, adding `vouchers/simulate-pools` under this group registers the exact endpoint `POST /api/admin/vouchers/simulate-pools` with name `api.admin.vouchers.simulate-pools`.
     * For authenticated admin session calls from the web Blade UI, an alias in `routes/web.php` inside `Route::prefix('admin')->middleware(['auth', 'verified', 'is_not_front_user_roles'])` can also be registered:
       ```php
       Route::post('voucher/simulate-pools', [VoucherSimulationApiController::class, 'simulate'])->name('admin.voucher.simulate-pools');
       ```

5. **Current Blade View (`resources/views/pages/voucher/voucher.blade.php`):**
   - Modal Form `#modal_voucher` / `#form-voucher`:
     * Line 59-62: Voucher code text input.
     * Line 64-76: Scope radio (`global` vs `spesific`).
     * Line 78-88: Dynamic product selection `#product-selection` with template `#dynamic-product-row-template`.
     * Line 90-105: Global flat discount inputs (`discount_type`, `discount_amount`).
     * Line 107-118: `valid_from`, `valid_until`, `usage_limit`.
     * Lines 162-198: Dynamic product row template currently only has `product_select`, `variant_select`, `discount_type` (`nominal`/`percent`), and single `discount_amount`.
     * Completely lacks:
       1. Affiliate association checkbox and multi-affiliate select.
       2. Dynamic affiliate suffix code preview badges.
       3. Match condition selector (`any` vs `all`).
       4. Per-product variant pool allocation cards with inputs for Campaign, Marketing, Margin, License, and Tx fee pools.
       5. Real-time AJAX simulation triggers and color-coded warning alert cards (Green, Blue, Amber, Red).
   - DataTable `#table_voucher`:
     * Lines 142-155: Columns for No, Kode, Spesifik Product & Variant, Tipe Diskon, Jumlah Diskon, Berlaku Dari, Berlaku Hingga, Batas Penggunaan, Penggunaan Voucher, Status, Action.
     * Lines 328-338: Status switch does not check `row.is_pool_based` to disable reactivation for inactive legacy vouchers.

6. **Test Verification Suite Status:**
   - Ran `php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php`:
     * `40 passed (64 assertions)` in 11.93s.
   - Ran `php artisan test tests/Feature/VoucherSchemeV2/Tier2BoundaryCornerCasesTest.php tests/Feature/VoucherSchemeV2/Tier3CrossFeatureCombinationsTest.php tests/Feature/VoucherSchemeV2/Tier4RealWorldWorkloadsTest.php`:
     * `45 passed (114 assertions)` in 13.63s.
   - Total current passing tests: 85 tests (178 assertions), 100% green.

---

## 2. Logic Chain

1. From **Observation 1 & 2**, the underlying data model, database tables (`vouchers`, `voucher_affiliates`), casts, and domain calculation actions (`VoucherPoolSimulationAction`, `GenerateAffiliateVoucherCodeAction`) are already present, tested, and pass all 85 specification oracle tests.
2. From **Observation 3**, `AdminVoucherController::add` currently validates requests using legacy assumptions (`discount_type` + `discount_amount` or flat `products.*.discount_amount`). When `is_pool_based` is true or `pool_allocations` is submitted, the controller must accept `pool_allocations`, `match_condition`, and `affiliate_user_ids`. Because `VoucherRepository::create` already parses `$data['pool_allocations']`, `$data['match_condition']`, and `$data['affiliate_user_ids']` and creates `Voucher` + `VoucherAffiliate` records, adapting `AdminVoucherController` validation and request merging directly unlocks unified voucher creation.
3. From **Observation 4**, `VoucherSimulationApiController` is already implemented and expects `variant_ids` and `allocations`. Adding the route definition `Route::post('vouchers/simulate-pools', [VoucherSimulationApiController::class, 'simulate'])` to `routes/api.php` satisfies PRD §8.2, while adding an alias to `routes/web.php` guarantees session-authenticated AJAX calls from the Blade UI succeed.
4. From **Observation 5**, `resources/views/pages/voucher/voucher.blade.php` must be refactored into the unified V.2 form:
   - Adding the Affiliate Association section with live suffix previews allows admins to generate multiple affiliate-linked codes in a single operation (PRD §7.2, D11, D12).
   - Adding the Match Condition toggle (`any` vs `all`) allows cart-wide vs subset validation (PRD §6.6, F15).
   - Upgrading the dynamic product row from a flat discount input to a **Pool Allocation Card** allows administrators to configure nominal and percentage deductions across Campaign, Marketing, Margin, and License pools (PRD §7.2, F13, F16).
   - Calling `/api/admin/vouchers/simulate-pools` on debounced input updates provides immediate visual feedback and enforces safety by disabling the submit button on red blocker warnings (PRD §7.3, §7.4, F23).
   - Adding a legacy reactivation lock in the DataTable rendering protects existing inactive vouchers from being reactivated (PRD §6.5, F22).
5. From **Observation 6**, the comprehensive test suite in `tests/Feature/VoucherSchemeV2/` already provides end-to-end mathematical and invariant assertions for all M2 behaviors.

---

## 3. Caveats

1. **Non-destructive Invariant:**
   All changes must strictly preserve existing data. Migrations for `vouchers` and `voucher_affiliates` are already in place and have been run; no additional migrations or schema adjustments are needed for M2.
2. **Backwards Compatibility:**
   Legacy voucher creation (if any automated legacy scripts call `add` without pools) must continue to function gracefully by permitting fallback to global or flat specific discounts.
3. **Client-side vs Server-side Simulation:**
   Client-side JavaScript should compute basic math (total discount, local subtraction) instantly for zero latency, while debouncing the AJAX call (300ms) to `VoucherSimulationApiController` for authoritative commission impact and server-side warning evaluation.
4. **License Pool Impact Sensitivity:**
   License Pool deduction is sensitive (directly impacting practitioner/DPP payouts). Visual treatment must display prominent Amber warning cards so admins have full awareness before saving.

---

## 4. Conclusion & Concrete Implementation Blueprint

### 4.1 Route Registration (`routes/api.php` and `routes/web.php`)

1. In `routes/api.php`:
   Import `App\Http\Controllers\Api\Admin\VoucherSimulationApiController`.
   Inside `Route::prefix('admin')->group(...)`:
   ```php
   Route::post('vouchers/simulate-pools', [VoucherSimulationApiController::class, 'simulate'])->name('api.admin.vouchers.simulate-pools');
   ```
2. In `routes/web.php`:
   Inside `Route::prefix('admin')->middleware(['auth', 'verified', 'is_not_front_user_roles'])->group(...)`, inside `Route::controller(AdminVoucherController::class)->prefix('voucher')->group(...)`:
   ```php
   Route::post('/simulate-pools', [\App\Http\Controllers\Api\Admin\VoucherSimulationApiController::class, 'simulate'])->name('admin.voucher.simulate-pools');
   ```

### 4.2 Controller Updates (`app/Http/Controllers/Admin/AdminVoucherController.php`)

1. In `add(Request $request)`:
   - Check if request is pool-based (`$isPoolBased = $request->boolean('is_pool_based') || $request->has('pool_allocations');`).
   - If `is_pool_based`:
     * Validation rules:
       ```php
       $rules = [
           'item_id' => 'nullable',
           'code' => 'required|min:3|max:50|unique:vouchers,code',
           'valid_from' => 'required',
           'valid_until' => 'required',
           'usage_limit' => 'nullable',
           'match_condition' => 'nullable|in:any,all',
           'affiliate_user_ids' => 'nullable|array',
           'affiliate_user_ids.*' => 'exists:users,id',
           'pool_allocations' => 'required|array|min:1',
       ];
       ```
     * Automatically merge:
       - `discount_type = 'nominal'`
       - Calculate total discount amount across variants as `discount_amount` fallback.
   - If not pool-based (legacy fallback):
     * Retain existing rules for backward compatibility.
   - Pass merged payload to `$this->voucherRepository->create($details)`.

2. In `update(Request $request)`:
   - Ensure `pool_allocations`, `match_condition`, and `affiliate_user_ids` are handled when updated.
   - Retain legacy reactivation guard preventing `is_pool_based = false` vouchers from changing status to `active`.

3. In `VoucherRepository::getDataTable`:
   - Eager load `['products', 'redemptions', 'affiliates.user']` to supply affiliate counts and codes to the table.

### 4.3 Blade UI Updates (`resources/views/pages/voucher/voucher.blade.php`)

1. **Affiliate Association Section (PRD §7.2, §8.3):**
   - Place directly below `#code` input.
   - Checkbox toggle: `#enable_affiliate_association` ("Hubungkan dengan Affiliator").
   - Container `#affiliate_selection_section` (toggled by checkbox):
     * Select2 multi-select `#affiliate_user_ids` populated with `$affiliates` options:
       `<option value="{{ $a->id }}" data-name="{{ $a->name }}">{{ $a->name }} ({{ $a->email }})</option>`.
     * Dynamic badge preview container `#affiliate-preview-badges`:
       As user types code or selects affiliates, render live preview badges:
       `<span class="badge badge-light-primary me-2 mb-2 p-2"><i class="ki-duotone ki-user fs-7 me-1"></i> [Name]: <strong>[GENERATED-CODE]</strong></span>`.

2. **Match Condition Selector (PRD §6.6, F15):**
   - Placed inside the specific product section.
   - Radio buttons for `match_condition`:
     * `any` (Default): "Any — Diskon berlaku jika membeli SALAH SATU produk di daftar"
     * `all`: "All — Diskon berlaku HANYA JIKA SELURUH produk dibeli bersamaan"

3. **Per-Product Variant Pool Allocation Cards (PRD §7.2, §9.3):**
   - Replace the flat single discount input row with an interactive **Pool Allocation Card**:
     * Header: Selected Product & Variant name, Base Price (`Rp ...`), Base Margin (`Rp ...`).
     * Grid of Pool inputs:
       1. **Campaign Pool** (Tersedia: `Rp ...`): `[Rp / % dropdown]` + `[Input nominal/persen]`
       2. **Marketing Pool** (Tersedia: `Rp ...`): `[Rp / % dropdown]` + `[Input nominal/persen]`
       3. **Margin Platform** (Tersedia: `Rp ...`): `[Rp / % dropdown]` + `[Input nominal/persen]`
       4. **License Pool (DPP)** (Tersedia: `Rp ...`): `[Rp / % dropdown]` + `[Input nominal/persen]`
       5. **Transaction Fee Pool**: Disabled / read-only (`0`).
     * Total Variant Discount display.
     * Container for dynamic simulation severity cards.

4. **Dynamic Simulation & Color-Coded Warning Alert Cards (PRD §7.3, §7.4, F23):**
   - JavaScript event listener on pool inputs with 300ms debounce:
     * Calls `POST /api/admin/vouchers/simulate-pools` (or `route('admin.voucher.simulate-pools')`).
     * Payload: `{ variant_ids: [vId1, vId2], allocations: { ... } }`.
     * Parses warnings array:
       - Green (`alert-light-success`): Campaign Pool deduction only.
       - Blue (`alert-light-info`): Marketing Pool deduction ("Komisi affiliator akan berkurang sebesar Rp X...").
       - Amber (`alert-light-warning`): Platform Margin deduction ("Margin platform berkurang sebesar Rp X...").
       - Amber / High (`alert-warning`): License Pool deduction ("License Pool terpotong Rp X. Payout praktisi/LeadPro akan berkurang dari Rp A ke Rp B...").
       - Red / Blocker (`alert-danger`): Allocation exceeds pool capacity or negative margin.
     * When any red blocker is active: Disable submit button `#btn-submit-voucher` and show warning tooltip.
     * When valid: Enable submit button.

5. **DataTable Display Enhancements (PRD §6.5, F22):**
   - Add Badge in table: `Pool V.2` vs `Legacy`.
   - In status switch:
     If `row.is_pool_based === false && row.status === 'inactive'`:
     Render disabled switch with tooltip `"Voucher legacy non-pool tidak dapat diaktifkan kembali"` to prevent unauthorized reactivation.

---

## 5. Verification Method

To independently verify after implementation:

1. **Verify API Route Registration:**
   ```bash
   php artisan route:list --name=simulate-pools
   ```
   Confirm presence of `api.admin.vouchers.simulate-pools` (`POST /api/admin/vouchers/simulate-pools`).

2. **Verify API Simulation via Curl/Postman or Feature Test:**
   ```bash
   php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php
   ```

3. **Verify Full Tiered Test Suite (Non-destructive):**
   ```bash
   php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php tests/Feature/VoucherSchemeV2/Tier2BoundaryCornerCasesTest.php tests/Feature/VoucherSchemeV2/Tier3CrossFeatureCombinationsTest.php tests/Feature/VoucherSchemeV2/Tier4RealWorldWorkloadsTest.php
   ```

4. **Verify Blade Syntax and Asset Rendering:**
   ```bash
   php artisan view:clear
   ```
   Inspect `/admin/voucher` in browser to confirm modal rendering, affiliate badge previews, match condition toggle, pool allocation cards, and dynamic severity alerts.
