# Handoff Report: Milestone 1 — Backend Percentage Calculation & Pool Deduction Engine (R2 & R3)

**Author**: Backend Engineer (`teamwork_BE_joe` / Joe)  
**Agent ID**: `worker_backend_m1`  
**Date**: 2026-10-17  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_backend_m1`  
**Handoff Type**: Hard (Implementation complete, 100% verified green)

---

## 1. Observation

1. **VoucherPoolSimulationAction baseline**:
   In `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php` line 91 originally:
   ```php
   $allocated = (int) round($capacity * (($config['value'] ?? 0) / 100));
   ```
   Directly multiplied individual pool `$capacity` by the percentage value instead of `base_price`.

2. **ApplyPoolBasedVoucherDeductionAction baseline**:
   In `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php` lines 42–47 and 85–94 originally:
   - `$breakdown` omitted `'transaction_fee_pool' => 0`.
   - `ProductPrice::where('product_variant_id', $variantId)...` was invoked redundantly 4 times per cart item inside the `foreach (['marketing_pool', 'campaign_pool', 'license_pool', 'margin'] as $p)` loop.
   - Percentage deduction was calculated as `$val = (int) round($capacity * (($config['value'] ?? 0) / 100));` without referencing `base_price` and without capacity capping.

3. **PrepareCheckoutPoolDeductionTest failure before fix**:
   Running `php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php` failed at line 144:
   ```
   FAILED Tests\Feature\Commerce\PrepareCheckoutPoolDeductionTest > checkout with pool based voucher applies deduction and persists breakdown
   ErrorException: Undefined array key "transaction_fee_pool"
   at tests\Feature\Commerce\PrepareCheckoutPoolDeductionTest.php:144
   ```

4. **Test assertions after updating implementation**:
   Running `php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php` and `php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php` prior to updating test fixtures confirmed genuine calculation failures:
   - `VoucherPoolSimulationActionTest`: failed asserting that 50% of 200.000 (100.000) was valid within 30.000 capacity (`is_valid` false due to red blocker warning).
   - `ApplyPoolBasedVoucherDeductionActionTest`: failed asserting expected 20.000 vs actual 40.000 (`min(round(200.000 * 0.50), 40.000) = 40.000`).

---

## 2. Logic Chain

1. **From Observation 1**: To satisfy R2, `$basePrice = (int) ($priceData['base_price'] ?? 0);` was extracted before the pool iteration loop. Line 91 was updated to `$allocated = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));`. Because simulation must alert administrators when an allocation exceeds available budget, `$allocated` is left unclamped prior to warning checks (`if ($allocated > $capacity)`), correctly raising a red blocker warning and setting `isValid = false`. `$remaining = max(0, $capacity - $allocated)` remains non-negative.
2. **From Observation 2 & 3**: In `ApplyPoolBasedVoucherDeductionAction`, `$breakdown` was initialized with all 5 pool keys:
   ```php
   $breakdown = [
       'marketing_pool' => 0,
       'campaign_pool' => 0,
       'license_pool' => 0,
       'margin' => 0,
       'transaction_fee_pool' => 0,
   ];
   ```
   This resolves the `Undefined array key "transaction_fee_pool"` failure in `PrepareCheckoutPoolDeductionTest` (Observation 3).
3. **From Observation 2**: Query hoisting was implemented once per cart item:
   ```php
   $effectivePools = is_array($item) ? ($item['effective_pools'] ?? null) : ($item->effective_pools ?? null);
   $rawItemBasePrice = is_array($item)
       ? ($item['base_price'] ?? $item['original_price'] ?? null)
       : ($item->base_price ?? $item->original_price ?? null);

   $price = null;
   if ($effectivePools === null || $rawItemBasePrice === null) {
       $price = ProductPrice::where('product_variant_id', $variantId)
           ->whereNull('deleted_at')
           ->latest()
           ->first();
   }

   $basePrice = (int) ($rawItemBasePrice ?? $price?->base_price ?? 0);
   ```
   Inside the pool loop, percentage deduction is calculated against `$basePrice` and capped by `$capacity`:
   ```php
   $rawDeduction = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));
   $val = min($rawDeduction, $capacity);
   ```
   This eliminates N+1 database queries and guarantees pool budgets cannot be overdrawn during checkout.
4. **From Observation 4**: Unit tests were updated to reflect the new `base_price` specification:
   - `VoucherPoolSimulationActionTest`: updated `test_simulation_calculates_percentage_allocations_with_proper_rounding` to assert 10% on 200.000 = 20.000, 3.3333% on 200.000 = 6.667. Added `test_simulation_blocks_when_percentage_allocation_exceeds_pool_capacity` asserting that 50% on 200.000 = 100.000 raises a blocker warning when capacity is 30.000.
   - `ApplyPoolBasedVoucherDeductionActionTest`: updated `test_applies_percentage_allocations_against_product_price_capacity` to assert `min(100k, 40k) = 40.000` marketing pool, 10.000 nominal campaign pool, `min(50k, 80k) = 50.000` license pool, `min(20k, 60k) = 20.000` margin, total 120.000. Updated nominal test to expect 5-key `$breakdown` including `transaction_fee_pool => 0`. Added bundle test `test_applies_percentage_allocations_using_item_base_price_and_effective_pools`.

---

## 3. Caveats

1. **Frontend Waterfall Coordination (Milestone M2)**:
   The backend actions support both `'nominal'` and `'percent'` allocations seamlessly. When the admin UI submits frozen nominal allocations generated by client-side waterfall, the backend processes them as nominal; if submitted with `'percent'`, it calculates against product `base_price`.
2. **Database Non-Destructive Integrity**:
   No migrations or database alterations were executed. All tests use `DatabaseTransactions` or isolated in-memory fixtures.

---

## 4. Conclusion

Milestone 1 backend requirements (R2 & R3) are 100% complete and verified:
1. `VoucherPoolSimulationAction` accurately computes percentage allocations from product `base_price` and raises blocker warnings when capacity is exceeded.
2. `ApplyPoolBasedVoucherDeductionAction` calculates percentage allocations from `base_price`, caps deduction at available pool capacity, avoids N+1 queries, and includes `transaction_fee_pool` in the breakdown.
3. All target unit and feature tests pass 100% green without regressions.

---

## 5. Verification Method

Execute the following commands from the repository root (`d:/01_WORK/_Active/IAM/TM/development/tm-web`):

1. **Voucher Pool Simulation Unit Test**:
   ```powershell
   php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php
   ```
   *Expected*: 11 passed (74 assertions).

2. **Apply Pool Based Voucher Deduction Action Unit Test**:
   ```powershell
   php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php
   ```
   *Expected*: 9 passed (49 assertions).

3. **Prepare Checkout Pool Deduction Feature Test**:
   ```powershell
   php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php
   ```
   *Expected*: 7 passed (41 assertions).

4. **Simulation Web & API Endpoints Feature Test**:
   ```powershell
   php artisan test tests/Feature/Admin/VoucherPoolSimulationTest.php
   ```
   *Expected*: 10 passed (110 assertions).

5. **Practitioner & Affiliate Restriction Tests**:
   ```powershell
   php artisan test tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php tests/Feature/Commerce/VoucherAffiliatePractitionerBindingTest.php
   ```
   *Expected*: 32 passed (147 assertions).

### Invalidation Conditions
- If percentage deduction in checkout causes a pool budget to become negative.
- If percentage calculation in `VoucherPoolSimulationAction` or `ApplyPoolBasedVoucherDeductionAction` is computed against pool capacity instead of `base_price`.
- If `$breakdown` does not include `'transaction_fee_pool' => 0`.
