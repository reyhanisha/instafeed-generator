# Milestone M2 Investigation Handoff Report: Domain Logic, Services & Test Harness

> **Role:** explorer_m2_2  
> **Target Milestone:** Milestone M2 (Unified Voucher Management, Pool Allocation Snapshots & Simulation)  
> **Reference Specifications:** `voucher-scheme-v2-prd.md`, `ORIGINAL_REQUEST.md`, `PROJECT.md`, `TEST_READY.md`  
> **Date:** 2026-10-02  

---

## 1. Observation

### 1.1 Test Harness & Core Test Coverage (`Tier1FeatureCoverageTest.php` & `VoucherSchemeV2TestHarness.php`)
Direct observation of `tests/Feature/VoucherSchemeV2/Support/VoucherSchemeV2TestHarness.php`:
- Lines 119–253 define `simulateVoucherPools(array $variantIds, array $allocations, array $variantPriceData): array`:
  - Directly attempts delegation to production action:
    ```php
    $actionClass = 'App\\Domain\\Voucher\\Actions\\VoucherPoolSimulationAction';
    if (class_exists($actionClass)) {
        $action = app($actionClass);
        if (method_exists($action, 'execute')) {
            return (array) $action->execute($variantIds, $allocations, $variantPriceData);
        }
    }
    ```
- Lines 258–285 define `evaluateMatchCondition(string $condition, array $targetVariantIds, array $cartVariantIds): bool`:
  - Directly attempts delegation to production service:
    ```php
    $serviceClass = 'App\\Services\\VoucherService';
    if (class_exists($serviceClass)) {
        $service = app($serviceClass);
        if (method_exists($service, 'evaluateMatchCondition')) {
            return (bool) $service->evaluateMatchCondition($condition, $targetVariantIds, $cartVariantIds);
        }
    }
    ```
- Lines 290–319 define `generateAffiliateCode(string $baseCode, string $userName, array $existingCodes = []): string`:
  - Directly attempts delegation to production action:
    ```php
    $actionClass = 'App\\Domain\\Voucher\\Actions\\GenerateAffiliateVoucherCodeAction';
    if (class_exists($actionClass)) {
        $action = app($actionClass);
        if (method_exists($action, 'execute')) {
            return (string) $action->execute($baseCode, $userName, $existingCodes);
        }
    }
    ```

In `tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php`:
- **Simulation tests (Lines 307–428)**:
  - `test_t1_f16_simulation_calculates_pool_breakdowns_and_remaining_capacities`: tests nominal and percentage allocations against product variant pools (`base_price: 200k, marketing: 30k, campaign: 30k, license: 100k, margin: 40k`). Asserts `total_discount = 25000` (10k nominal + 50% of 30k campaign), remaining marketing = 20k, remaining campaign = 15k.
  - `test_t1_f17_simulation_surfaces_amber_warning_when_license_pool_deducted`: allocates 40k to `license_pool`, asserts `pool = license_pool` and `severity = amber`.
  - `test_t1_f18_simulation_surfaces_blue_warning_when_marketing_pool_deducted`: allocates 15k to `marketing_pool`, asserts `pool = marketing_pool` and `severity = blue`.
  - `test_t1_f19_simulation_shows_green_when_only_campaign_pool_deducted`: allocates 20k to `campaign_pool` only, asserts `severity = green`.
  - `test_t1_f20_simulation_blocks_when_allocation_exceeds_pool_capacity`: allocates 50k when marketing capacity is 30k, asserts `is_valid === false`.
- **Affiliate Code Generator tests (Lines 430–469)**:
  - `test_t1_f21_affiliate_code_generator_creates_valid_suffix_code`: base `'PROMO-OCT'`, name `'John Doe'` -> `'PROMO-OCT-JOHN-DOE'`.
  - `test_t1_f22_affiliate_code_generator_resolves_collision_with_counter`: existing `['PROMO-OCT-JOHN-DOE']` -> `'PROMO-OCT-JOHN-DOE-2'`.
  - `test_t1_f23_affiliate_code_generator_resolves_multiple_collisions`: existing `['PROMO-OCT-ALICE', '...-2', '...-3']` -> `'PROMO-OCT-ALICE-4'`.
  - `test_t1_f24_affiliate_code_sanitizes_special_characters`: base `'PROMO-2026'`, name `"Dr. O'Connor & Sons!"` -> `'PROMO-2026-DR-O-CONNOR-SONS'`.
  - `test_t1_f25_affiliate_code_generator_handles_empty_name_with_fallback`: base `'DISCOUNT'`, name `'   '` -> `'DISCOUNT-USER'`.
- **Match Condition tests (Lines 471–523)**:
  - `test_t1_f26_match_condition_any_passes_with_single_matching_product`: target `['var-A', 'var-B']`, cart `['var-A', 'var-C']` -> `true`.
  - `test_t1_f27_match_condition_any_fails_when_no_cart_items_match`: target `['var-A', 'var-B']`, cart `['var-X', 'var-Y']` -> `false`.
  - `test_t1_f28_match_condition_all_passes_when_all_products_present`: target `['var-A', 'var-B']`, cart `['var-A', 'var-B', 'var-C']` -> `true`.
  - `test_t1_f29_match_condition_all_fails_when_subset_present`: target `['var-A', 'var-B']`, cart `['var-A', 'var-C']` -> `false`.
  - `test_t1_f30_match_condition_all_fails_when_cart_is_empty`: target `['var-A']`, cart `[]` -> `false`.

### 1.2 Boundary & Corner Cases Observed in `Tier2BoundaryCornerCasesTest.php`
- `test_t2_b05_zero_capacity_pool_cannot_be_allocated`: single allocation against pool capacity 0 fails validation.
- `test_t2_b11_percentage_allocation_rounds_correctly`: 33.333% of 100k -> 33,333 via `(int) round($capacity * ($val / 100))`.
- `test_t2_b12_allocation_exceeding_individual_pool_capacity_rejected`: allocating 30,001 against capacity 30,000 -> `is_valid = false`.
- `test_t2_b13_empty_allocations_handled_gracefully`: `total_discount = 0`, `is_valid = true`.
- `test_t2_b14_non_existent_variant_in_allocations_handled_gracefully`: variant key present in response, discount = 0.
- `test_t2_b15_all_zero_pool_allocation_is_valid`: all zero pools valid.
- `test_t2_b16` & `test_t2_b17`: empty cart returns `false` for both `'any'` and `'all'`.
- `test_t2_b18`: cart with superset of items satisfies `'all'`.
- `test_t2_b23`: collision check is case-insensitive (`'PROMO-john-doe'` matches `'John Doe'`).
- `test_t2_b24`: multi-word whitespace normalization (`'   Siti    Nurhaliza   '` -> `'SITI-NURHALIZA'`).
- `test_t2_b25`: unicode sanitation matches regex `/^[A-Z0-9_-]+$/`.

### 1.3 State of Production Action Files
- `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`:
  - Class exists.
  - Implements `public function execute(array $variantIds, array $allocations, array $variantPriceData = []): array`.
  - Preloads fallback prices from `ProductPrice` and variant names from `ProductVariant` if not explicitly supplied.
  - Generates full pool breakdowns (`allocated`, `available`, `remaining`), calculates commission impact (`referral` and `feedback_session`), surfaces warning severities (`red`, `amber`, `blue`, `green`), and checks over-capacity.
- `app/Domain/Voucher/Actions/GenerateAffiliateVoucherCodeAction.php`:
  - Class exists.
  - Implements `public function execute(string $baseCode, string $userName, array $existingCodes = []): string`.
  - Sanitizes base code and user name, checks `$existingCodes` array (case-insensitively), AND queries `VoucherAffiliate::where('affiliate_code', $code)->exists()` to guard against database duplicates.
  - Iterates counters starting from 2 (`-2`, `-3`, etc.) upon collision.
- `app/Services/VoucherService.php`:
  - Lines 315–336 implement `evaluateMatchCondition(string $condition, array $targetVariantIds, array $cartVariantIds): bool`.
  - Uses `array_map('strval', ...)` for safe strict comparison.
  - Lines 63–80 in `check()` already use `evaluateMatchCondition('all', $targetVariantIds, $cartVariants)` when validating a voucher with multiple products during checkout/cart application.

### 1.4 Test Suite Execution Results
Executing all 4 tiers via `php artisan test`:
- `Tier1FeatureCoverageTest.php`: **40 passed, 64 assertions** (Duration: 11.87s).
- `Tier2BoundaryCornerCasesTest.php`: **30 passed, 49 assertions** (Duration: 9.07s).
- `Tier3CrossFeatureCombinationsTest.php`: **10 passed, 41 assertions** (Duration: 3.39s).
- `Tier4RealWorldWorkloadsTest.php`: **5 passed, 24 assertions** (Duration: 2.03s).
- **Total across Tiers 1–4: 85 passed, 178 assertions (100% pass, 0 failures, non-destructive transactions)**.

### 1.5 Remaining Gaps and Deficiencies in Codebase for Milestone M2
1. **Route missing in `routes/api.php`**:
   - `App\Http\Controllers\Api\Admin\VoucherSimulationApiController.php` is created, but the route `POST /api/admin/vouchers/simulate-pools` (F12, PRD §8.2) is **not registered** in `routes/api.php`.
2. **Controller validation in `AdminVoucherController.php`**:
   - `add()` and `update()` methods lack validation rules for `pool_allocations`, `match_condition`, `is_pool_based`, and `affiliate_user_ids`.
   - `VoucherRepository::create()` and `update()` already contain handling for these fields, but form requests through `AdminVoucherController` do not explicitly pass or validate them.
3. **Blade UI in `resources/views/pages/voucher/voucher.blade.php`**:
   - The form does not yet contain UI elements for:
     - Affiliate multi-selection with auto-suffix code preview (PRD §7.2, F13).
     - Match condition toggle (`any` vs `all`, F15).
     - Per-product pool allocation inputs (Campaign, Marketing, License, Margin with Rp/% toggle, F13).
     - Visual warning cards based on severity levels (F23).
     - Live AJAX caller hook pointing to `/api/admin/vouchers/simulate-pools`.
4. **Dedicated Unit & Feature Test Classes**:
   - `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php` and `tests/Feature/Admin/VoucherPoolSimulationTest.php` (specified in `PROJECT.md` lines 150 & 153) are not yet authored.

---

## 2. Logic Chain

1. **Test Harness Delegation**:
   - `VoucherSchemeV2TestHarness` was designed to act as an oracle with fallback code, but lines 121–127, 260–266, and 292–298 show conditional branches that instantiate and invoke `VoucherPoolSimulationAction`, `VoucherService::evaluateMatchCondition`, and `GenerateAffiliateVoucherCodeAction`.
   - Because these classes exist in the container, `php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php` actively exercises and validates the real production action classes.

2. **Mathematical and Domain Rule Conformance**:
   - For `VoucherPoolSimulationAction`:
     - Formula: `remaining = max(0, capacity - allocated)`.
     - Percentage formula: `(int) round($capacity * (($config['value'] ?? 0) / 100))`.
     - Commission impact:
       - referral before = marketing_pool capacity; deducted = allocated; after = `max(0, before - deducted)`; delta = `-deducted`.
       - feedback_session before = license_pool capacity; deducted = allocated; after = `max(0, before - deducted)`; delta = `-deducted`.
     - Severity mapping:
       - License Pool deducted > 0: `level: high`, `severity: amber`.
       - Marketing Pool deducted > 0: `level: low`, `severity: blue`.
       - Margin deducted > 0: `level: medium`, `severity: amber`.
       - Only Campaign Pool deducted > 0: `level: none`, `severity: green`.
       - Allocation > capacity: `level: blocker`, `severity: red`, `is_valid = false`.
   - All tests in `Tier1FeatureCoverageTest` (f16–f20) and `Tier2BoundaryCornerCasesTest` (b05, b11–b15) match these exact specifications.

3. **Affiliate Code Uniqueness Conformance**:
   - For `GenerateAffiliateVoucherCodeAction`:
     - Clean base regex: `preg_replace('/[^a-zA-Z0-9_-]/', '', $baseCode)`.
     - Slug regex: `preg_replace('/[^a-zA-Z0-9]+/', '-', $userName)`.
     - Trims leading/trailing hyphens and capitalizes.
     - Uniqueness check tests `$existingCodes` (case-insensitive) and database `VoucherAffiliate` table.
     - Collisions cleanly increment from `-2` upward.
   - All tests in Tier 1 (f21–f25) and Tier 2 (b21–b25) pass with 100% compliance.

4. **Match Condition Conformance**:
   - For `evaluateMatchCondition`:
     - `'any'` checks `count(array_intersect($target, $cart)) >= 1`.
     - `'all'` checks `empty(array_diff($target, $cart))`.
     - Empty target or empty cart returns `false`.
     - In `VoucherService::check()`, when `$voucher->match_condition === 'all'`, it blocks redemption if not all targeted items are present in the cart.

5. **Scope Boundaries for Milestone M2 Completion**:
   - Domain logic and models are fully functional and pass all 4 tiers of test suites.
   - To complete Milestone M2, what remains is connecting the domain logic to the HTTP and UI layers:
     - Register the simulation route in `routes/api.php`.
     - Update `AdminVoucherController` request validation.
     - Enhance `voucher.blade.php` with the interactive pool allocation and simulation UI.
     - Add unit and API feature test files specified in `PROJECT.md`.

---

## 3. Caveats

1. **Client-side UI interaction**: The Blade template `voucher.blade.php` has Metronic/Select2/jQuery bindings. When adding real-time pool allocation inputs and affiliate pickers, client-side event handlers must be non-conflicting with existing repeater rows.
2. **Database Queries during Simulation**: In `VoucherPoolSimulationAction`, missing price data falls back to `ProductPrice::whereIn(...)`. In test runs with isolated mocks without real database records, `$variantPriceData` should be provided or the default fallback kicks in.
3. **M3 Dependencies**: Checkout deduction cascade (`PrepareCheckoutAction`, `ApplyPoolBasedVoucherDeductionAction`, commission deductions) belongs to Milestone M3. Milestone M2 is responsible for voucher creation, simulation, snapshots, and match condition validation.

---

## 4. Conclusion

The core domain logic, algorithms, and service contracts for Milestone M2 (`VoucherPoolSimulationAction`, `GenerateAffiliateVoucherCodeAction`, and `VoucherService::evaluateMatchCondition`) are **fully implemented, syntactically correct, and mathematically compliant with PRD §8.2, §8.3, and §6.6**.

All 85 end-to-end and tier coverage tests in `tests/Feature/VoucherSchemeV2/` pass 100% against these concrete implementations.

### Concrete Action Items for Worker Agents:
1. **API Route Registration (`routes/api.php`)**:
   Add inside `Route::prefix('admin')->group(...)`:
   ```php
   use App\Http\Controllers\Api\Admin\VoucherSimulationApiController;
   Route::post('vouchers/simulate-pools', [VoucherSimulationApiController::class, 'simulate'])->name('api.admin.vouchers.simulate-pools');
   ```
2. **Controller Validation Updates (`AdminVoucherController.php`)**:
   Add validation for:
   - `pool_allocations`: nullable array
   - `match_condition`: nullable in:any,all
   - `is_pool_based`: nullable boolean
   - `affiliate_user_ids`: nullable array, `affiliate_user_ids.*` exists:users,id
3. **Blade Template Extension (`resources/views/pages/voucher/voucher.blade.php`)**:
   - Render multi-affiliate selector (using `$affiliates` already supplied by `AdminVoucherController::index`).
   - Render `match_condition` radio (`any` / `all`).
   - Render per-product financial pool breakdown inputs (Marketing, Campaign, License, Margin) with Rp/% toggles.
   - Attach debounce AJAX trigger calling `POST /api/admin/vouchers/simulate-pools` to show real-time remaining capacities, commission impacts, and color-coded warning cards (F23).
4. **Dedicated Test Files (`PROJECT.md`)**:
   - Create `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php`.
   - Create `tests/Feature/Admin/VoucherPoolSimulationTest.php` testing `POST /api/admin/vouchers/simulate-pools`.

---

## 5. Verification Method

To independently verify all findings and test suites:

### 1. Execute Core Tier 1 Feature Coverage Tests
```bash
php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php
```
*Expected: 40 tests passed, 64 assertions.*

### 2. Execute Boundary & Corner Case Tests
```bash
php artisan test tests/Feature/VoucherSchemeV2/Tier2BoundaryCornerCasesTest.php
```
*Expected: 30 tests passed, 49 assertions.*

### 3. Execute Cross-Feature & Workload Tests
```bash
php artisan test tests/Feature/VoucherSchemeV2/Tier3CrossFeatureCombinationsTest.php
php artisan test tests/Feature/VoucherSchemeV2/Tier4RealWorldWorkloadsTest.php
```
*Expected: 15 tests passed, 65 assertions.*

### 4. Verify Database Safety
All test executions utilize `DatabaseTransactions`. Confirm that no migration or rollback was performed on the active database:
```bash
git status --short
```
*Expected: Zero destructive database changes, non-destructive verification certified.*
