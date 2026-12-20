# Handoff Report: Voucher Percentage Discount Calculation & Pool Deduction Test Infrastructure (R4)

**Agent**: `teamwork_preview_explorer` (QA & Test Suite Explorer)  
**Date**: 2026-10-17  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_3`  
**Target Audience**: Lead Architect (`Aria`), Backend Engineer (`Joe`), Frontend Engineer (`Han`), QA Specialist (`Alex`)

---

## 1. Observation

1. **Backend Simulation Percent Formula**:
   In `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php` (lines 89–95):
   ```php
   $allocated = 0;
   if (($config['type'] ?? 'nominal') === 'percent') {
       $allocated = (int) round($capacity * (($config['value'] ?? 0) / 100));
   } else {
       $allocated = (int) ($config['value'] ?? 0);
   }
   ```
   The calculation directly multiplies the pool's individual `$capacity` by the percentage value, omitting `base_price`.

2. **Existing Simulation Unit Test Assertion**:
   In `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php` (lines 78–96):
   ```php
   public function test_simulation_calculates_percentage_allocations_with_proper_rounding(): void
   {
       $allocations = [
           'var-101' => [
               'campaign_pool'  => ['type' => 'percent', 'value' => 50],
               'marketing_pool' => ['type' => 'percent', 'value' => 33.333],
           ],
       ];
       $results = $this->action->execute(['var-101'], $allocations, $this->defaultPriceData);
       // Asserts 50% of 30,000 capacity = 15,000 (instead of 50% of 200,000 base_price = 100,000)
       $this->assertSame(15000, $result['pool_breakdown']['campaign_pool']['allocated']);
   }
   ```
   Executed command: `php artisan test --filter=VoucherPoolSimulationActionTest`  
   Result: **10 passed (65 assertions)** in 8.11s.

3. **Checkout Deduction Engine Percent Formula**:
   In `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php` (lines 92–98):
   ```php
   if (is_array($config)) {
       if (($config['type'] ?? 'nominal') === 'percent') {
           $val = (int) round($capacity * (($config['value'] ?? 0) / 100));
       } else {
           $nominalVal = (int) ($config['value'] ?? 0);
           $val = $effectivePools !== null ? min($nominalVal, $capacity) : $nominalVal;
       }
   }
   ```
   The deduction value multiplies `$capacity` instead of `base_price`, and lacks capacity capping for percentage.

4. **Existing Checkout Unit Test Assertion**:
   In `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php` (lines 106–146):
   ```php
   public function test_applies_percentage_allocations_against_product_price_capacity(): void
   // Asserts 50% of 40,000 marketing_pool = 20,000; 25% of 80,000 license_pool = 20,000; 10% of 60,000 margin = 6,000
   $this->assertSame(20000, $result->marketingPoolDeducted);
   ```
   Executed command: `php artisan test --filter=ApplyPoolBasedVoucherDeductionActionTest`  
   Result: **8 passed (46 assertions)** in 4.65s.

5. **`PrepareCheckoutPoolDeductionTest` Failure**:
   Executed command: `php artisan test --filter=PrepareCheckoutPoolDeductionTest`  
   Result: **1 failed, 6 passed (39 assertions)** in 5.60s.  
   Verbatim error:
   ```
   FAILED  Tests\Feature\Commerce\PrepareCheckoutPoolDeductionTest > checkout with pool based voucher applies deduction and persists breakdown
   ErrorException: Undefined array key "transaction_fee_pool"
   at tests\Feature\Commerce\PrepareCheckoutPoolDeductionTest.php:144
   ➜ 144▕  $this->assertSame(0, $breakdown['transaction_fee_pool']);
   ```
   Caused by `ApplyPoolBasedVoucherDeductionAction.php` lines 42–47 omitting `'transaction_fee_pool' => 0` from `$breakdown`.

6. **Large Feature Test Suite Baseline**:
   Executed command: `php artisan test tests/Feature/VoucherSchemeV2`  
   Result: **235 passed (1113 assertions)** in 116.59s.

---

## 2. Logic Chain

1. **Connecting (1) and (2)**:
   Because `VoucherPoolSimulationAction.php` computes `$capacity * ($value / 100)`, allocating 10% on a Rp 200.000 product with a Rp 30.000 campaign pool calculates `30.000 * 0.10 = 3.000` discount. This contradicts the business requirement where a 10% discount on a Rp 200.000 product must equal `200.000 * 0.10 = 20.000`.

2. **Connecting (2) and the new requirement (R2, R4)**:
   When `VoucherPoolSimulationAction.php` is changed to calculate `$allocated = round($basePrice * ($value / 100))`:
   - An allocation of 50% on `base_price = 200.000` will compute 100.000.
   - If that 100.000 is directly allocated to `campaign_pool` with capacity 30.000, $100.000 > 30.000$, which triggers a red blocker warning (`isValid = false`).
   - Consequently, `VoucherPoolSimulationActionTest::test_simulation_calculates_percentage_allocations_with_proper_rounding` will fail unless the test fixture is updated to valid percentages (e.g. 10% = 20.000, which fits inside the 30.000 capacity).

3. **Connecting (3), (4), and R3**:
   When `ApplyPoolBasedVoucherDeductionAction.php` is updated to:
   $$\text{rawDeduction} = \text{round}\left(\text{base\_price} \times \frac{\text{value}}{100}\right)$$
   $$\text{deduction} = \min(\text{rawDeduction}, \text{capacity})$$
   `ApplyPoolBasedVoucherDeductionActionTest::test_applies_percentage_allocations_against_product_price_capacity` will fail with expected 120.000 vs 56.000 unless the test assertion is updated to reflect the new capping formula.

4. **Connecting (5) and Regression Prevention**:
   `ApplyPoolBasedVoucherDeductionAction.php` must include `'transaction_fee_pool' => 0` in `$breakdown` so that `pool_deduction_breakdown` matches the schema expected by `VoucherRedemption` and `PrepareCheckoutPoolDeductionTest`.

---

## 3. Caveats

1. **Admin UI Blade Script Form Testing**:
   Client-side JavaScript functions in `_form-scripts.blade.php` (e.g. `applyPoolRowMask`, `updateRowBalance`) are executed in browser runtimes and are not directly executed by PHPUnit CLI. Visual and interaction testing must be confirmed via browser DevTools or end-to-end integration tests submitting form payloads.
2. **Backward Compatibility of Existing Vouchers**:
   Existing vouchers in the database with nominal snapshot values (`['type' => 'nominal', 'value' => xxx]`) will remain completely unaffected because the nominal path is unchanged.
3. **No Database Modification**:
   No migrations or schema changes are needed; `pool_allocations` in `vouchers` is already a JSON column supporting arbitrary structure.

---

## 4. Conclusion

1. **Exact Root Cause Identified**:
   Both `VoucherPoolSimulationAction` and `ApplyPoolBasedVoucherDeductionAction` evaluated `percent` as `round(capacity * value / 100)` rather than `round(base_price * value / 100)`.
2. **Affected Test Matrix Mapped**:
   - `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php`
   - `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php`
   - `tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php`
3. **Concrete R4 Test Scenarios Formulated**:
   Full test specifications detailed in `analysis.md` covering:
   - 10% discount on Rp 200.000 = Rp 20.000 absorbed by Rp 30.000 campaign pool.
   - 25% discount on Rp 200.000 = Rp 50.000 waterfall spillover (Rp 30.000 campaign pool, Rp 20.000 margin).
   - 35% discount on Rp 200.000 = Rp 70.000 waterfall spillover to marketing pool with commission reduction.
   - Capacity ceiling capping (`min(deduction, capacity)`).
   - Multi-quantity scaling in cart.
   - Missing key fix for `transaction_fee_pool`.

---

## 5. Verification Method

To independently verify the test infrastructure and findings:

1. **Run Unit Tests**:
   ```powershell
   php artisan test --filter=VoucherPoolSimulationActionTest
   php artisan test --filter=ApplyPoolBasedVoucherDeductionActionTest
   ```

2. **Run Feature & Checkout Tests**:
   ```powershell
   php artisan test --filter=VoucherPoolSimulationTest
   php artisan test --filter=PrepareCheckoutPoolDeductionTest
   ```

3. **Run Entire Voucher Scheme V.2 Test Suite**:
   ```powershell
   php artisan test tests/Feature/VoucherSchemeV2
   ```

4. **Verify Database Safety**:
   Verify that no tables were dropped or modified by confirming `git status` and inspecting test suites for `DatabaseTransactions` trait.
