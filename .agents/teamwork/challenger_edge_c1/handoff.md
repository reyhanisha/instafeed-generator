# Handoff Report: Adversarial Edge Case Challenger (challenger_edge_c1)

**Role**: Calculation Edge Case Challenger (teamwork_preview_challenger)  
**Agent ID**: `challenger_edge_c1`  
**Target Recipient**: Orchestrator / Lead Architect (`60c325d7-7bbb-430f-b623-94eb575cfab1`)  
**Date**: 2026-10-17  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/challenger_edge_c1`  
**Handoff Type**: Hard (Adversarial stress-testing complete, empirical evidence verified)  

---

## 1. Observation

1. **Adversarial Test Suite Authoring**:
   Created `tests/Feature/VoucherSchemeV2/AdversarialCalculationEdgeCaseChallengerTest.php` implementing 10 distinct adversarial stress-testing scenarios targeting:
   - Scenario 1: Zero `base_price` (`base_price = 0`) across both simulation (`VoucherPoolSimulationAction`) and checkout deduction (`ApplyPoolBasedVoucherDeductionAction`).
   - Scenario 2: Zero percent (`0%`) allocations across multiple pools (`float`, `int`, and numeric `string` representations).
   - Scenario 3: Boundary 100% discount on Rp 200.000:
     - Subcase 3A: Perfectly balanced 100% across all 4 pools (15% campaign + 20% margin + 15% marketing + 50% license = 100%).
     - Subcase 3B: Concentrated 100% single-pool allocation exceeding individual pool capacity.
   - Scenario 4: Extreme > 100% discount (150%, 200%, 500%): simulation blocker alerts and checkout capacity capping.
   - Scenario 5: Fractional percentages (12.5%, 33.3333%, 7.777%, 16.6667%, 0.5%, 0.01%, 0.0001%, 0.0003%): half-up rounding parity between simulation action and checkout deduction engine.
   - Scenario 6: Odd and micro base prices (Rp 1.999, Rp 175.500, Rp 7): pure integer arithmetic, elimination of floating point drift.
   - Scenario 7: Locked promo pools and zero-capacity pools: simulation red blocker warnings, checkout zero deduction, and waterfall cascade bypass.
   - Scenario 8: Adversarial type coercion: string percentages (`'10.5'`, `'0'`), null values, and missing allocation types.
   - Scenario 9: End-to-end checkout execution via `PrepareCheckoutAction` with 100% boundary voucher: database persistence of transaction (`sub_total = 0`, `total = 0`) and `VoucherRedemption` breakdown.
   - Scenario 10: End-to-end checkout execution via `PrepareCheckoutAction` with extreme > 100% voucher (150% on campaign pool): pool capacity capping at Rp 30.000, payable subtotal Rp 170.000, zero pool overdraw.

2. **Execution Result of Newly Authored Adversarial Suite**:
   Command:
   ```powershell
   php artisan test tests/Feature/VoucherSchemeV2/AdversarialCalculationEdgeCaseChallengerTest.php
   ```
   Verbatim output:
   ```
   PASS  Tests\Feature\VoucherSchemeV2\AdversarialCalculationEdgeCaseChallengerTest
   ✓ edge case zero base price in simulation and checkout deduction                                               0.99s  
   ✓ edge case zero percent in simulation and checkout deduction                                                  0.41s  
   ✓ edge case boundary 100 percent discount on 200k                                                              0.40s  
   ✓ edge case extreme over 100 percent discount                                                                  0.38s  
   ✓ edge case fractional percentages rounding consistency                                                        0.44s  
   ✓ edge case odd and micro base prices no floating point drift                                                  0.42s  
   ✓ edge case locked pools and zero capacity waterfall bypass                                                    0.37s  
   ✓ edge case adversarial type coercion and negative probing                                                     0.38s  
   ✓ edge case e2e checkout with 100 percent boundary voucher                                                     0.57s  
   ✓ edge case e2e checkout with extreme over 100 percent voucher                                                 0.83s  

   Tests:    10 passed (189 assertions)
   Duration: 5.50s
   ```

3. **Core Test Suites Combined Execution**:
   Command:
   ```powershell
   php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php tests/Feature/VoucherSchemeV2/PercentageVoucherBasePriceCalculationTest.php tests/Feature/VoucherSchemeV2/AdversarialCalculationEdgeCaseChallengerTest.php
   ```
   Verbatim output:
   ```
   Tests:    36 passed (398 assertions)
   Duration: 17.59s
   ```

4. **Full Feature Regression Execution (`tests/Feature/VoucherSchemeV2`)**:
   Command:
   ```powershell
   php artisan test tests/Feature/VoucherSchemeV2
   ```
   Verbatim output:
   ```
   Tests:    257 passed (1466 assertions)
   Duration: 125.61s
   ```

5. **Existing Verification Suites Execution**:
   - `tests/Feature/Admin/VoucherPoolSimulationTest.php` and `tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php`: **17 passed (151 assertions)** in 14.40s.

---

## 2. Logic Chain

1. **Zero Base Price (`base_price = 0`)**:
   - In `VoucherPoolSimulationAction.php`: `$allocated = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));`. When `$basePrice = 0`, `$allocated = 0` regardless of percentage value (10%, 50%, 100%, 150%). The divisor is constant 100, so division-by-zero is mathematically impossible. `$remaining = max(0, $capacity - 0) = $capacity >= 0`.
   - In `ApplyPoolBasedVoucherDeductionAction.php`: `$rawDeduction = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));` produces 0, and `$val = min(0, $capacity) = 0`.
   - Proven by Observation 2 (`test_edge_case_zero_base_price_in_simulation_and_checkout_deduction`).

2. **Zero Percent (`0%`)**:
   - Evaluated with float `0.0`, int `0`, and string `'0'`.
   - `$allocated = 0`, total discount = 0, no blocker warnings are raised, and full pool capacity is retained in both simulation and checkout.
   - Proven by Observation 2 (`test_edge_case_zero_percent_in_simulation_and_checkout_deduction`).

3. **Boundary 100% Discount on Rp 200.000**:
   - **Balanced Case**: 15% campaign (30k) + 20% margin (40k) + 15% marketing (30k) + 50% license (100k) = 100% (200k). Simulation marks `is_valid = true`, and each pool absorbs exactly to 0 remaining. Full checkout via `PrepareCheckoutAction` records transaction `sub_total = 0`, `total = 0`, and persists `VoucherRedemption` with exact 200k breakdown.
   - **Concentrated Case**: 100% allocated directly to `campaign_pool` (capacity 30k). Simulation evaluates `$allocated = 200.000 > 30.000`, surfaces red blocker warning `"Alokasi Campaign Pool melebihi batas kapasitas produk."`, sets `is_valid = false`, and floors `remaining = 0`. In checkout, `ApplyPoolBasedVoucherDeductionAction` caps deduction at available pool capacity: `$val = min(200000, 30000) = 30000`. Overdraw is prevented.
   - Proven by Observation 2 (`test_edge_case_boundary_100_percent_discount_on_200k` and `test_edge_case_e2e_checkout_with_100_percent_boundary_voucher`).

4. **Extreme > 100% Discount (150%, 200%, 500%)**:
   - Simulation leaves `$allocated` unclamped prior to validation (e.g. 300k, 400k, 1.000k), allowing administrators to see requested allocations, while raising red blocker warnings and flooring remaining pool balances at 0.
   - Checkout engine enforces `$val = min($rawDeduction, $capacity)`, capping deductions strictly at pool capacity.
   - In full checkout transaction execution, 150% voucher on Rp 200.000 product with 30k campaign pool deducts exactly 30k, producing net payable `sub_total = 170.000`, zero negative checkout balances, and zero pool deficit.
   - Proven by Observation 2 (`test_edge_case_extreme_over_100_percent_discount` and `test_edge_case_e2e_checkout_with_extreme_over_100_percent_voucher`).

5. **Fractional Percentages Deterministic Rounding**:
   - Tested 8 distinct fractional percentages (12.5%, 33.3333%, 7.777%, 16.6667%, 0.5%, 0.01%, 0.0001%, 0.0003%).
   - Both `VoucherPoolSimulationAction` line 92 and `ApplyPoolBasedVoucherDeductionAction` line 105 employ `(int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));`.
   - Empirically verified exact equality between simulation allocation and checkout deduction across all test cases (e.g. 33.3333% on 200.000 = 66.667 in both actions).
   - Proven by Observation 2 (`test_edge_case_fractional_percentages_rounding_consistency`).

6. **Odd and Micro Base Prices**:
   - Tested prices Rp 1.999, Rp 175.500, and Rp 7 with various percentage discounts.
   - All computed values are strictly typed as `int` via `(int) round(...)`.
   - Zero floating point drift or fractional Rupiah anomalies occur.
   - Proven by Observation 2 (`test_edge_case_odd_and_micro_base_prices_no_floating_point_drift`).

7. **Locked Pools and Zero-Capacity Waterfall Bypass**:
   - In simulation: attempting to allocate discount to a pool listed in `locked_promo_pools` immediately triggers a red blocker warning: `"Alokasi [Pool] tidak diizinkan karena pool ini dikunci dari promo pada produk ini."` and sets `is_valid = false`.
   - In checkout: if a pool has capacity 0, `min(rawDeduction, 0) = 0`, yielding 0 deduction.
   - In client-side waterfall (`_form-scripts.blade.php:allocateWaterfall`): locked pools and zero-capacity pools are assigned capacity 0, so the waterfall sequentially bypasses them to the next available tier (Priority 1: `campaign_pool` -> Priority 2: `margin` -> Priority 3: `marketing_pool` -> Priority 4: `license_pool`).
   - Proven by Observation 2 (`test_edge_case_locked_pools_and_zero_capacity_waterfall_bypass`).

---

## 3. Caveats

1. **Client-Side Clamping vs Direct Backend Invocations**:
   The admin form UI clamps total percentage input to 100 (`if (unitType === 'percent' && targetVal > 100) targetVal = 100;`). If an API consumer bypasses the UI and posts > 100% directly, backend simulation correctly flags it as invalid with blocker warnings, and checkout deduction caps each pool at its capacity.
2. **Database Non-Destructive Integrity**:
   All 10 adversarial tests and all regression suites utilize `DatabaseTransactions`. Zero database tables were altered, truncated, dropped, or migrated.

---

## 4. Conclusion

**VERDICT: APPROVE**

The percentage voucher calculation logic across backend actions (`VoucherPoolSimulationAction`, `ApplyPoolBasedVoucherDeductionAction`, `PrepareCheckoutAction`) and frontend waterfall scripts is empirically proven to be robust, secure, and mathematically consistent across all 7 targeted edge cases:
1. Zero `base_price` produces 0 deduction without division-by-zero or negative balances.
2. Zero percent (`0%`) calculates 0 deduction without false warnings.
3. 100% boundary discounts absorb cleanly when balanced, and cap at pool capacity when concentrated.
4. Over-100% discounts trigger red blocker alerts in simulation and are capped at pool capacity in checkout.
5. Fractional percentages adhere to deterministic half-up rounding parity between simulation and checkout.
6. Odd and micro prices produce clean integers without floating point drift.
7. Locked and zero-capacity pools trigger blocker warnings in simulation and are bypassed cleanly in waterfall checkout cascades.

---

## 5. Verification Method

Execute the following commands from the repository root (`d:/01_WORK/_Active/IAM/TM/development/tm-web`):

1. **Run Newly Authored Adversarial Edge Cases Suite**:
   ```powershell
   php artisan test tests/Feature/VoucherSchemeV2/AdversarialCalculationEdgeCaseChallengerTest.php
   ```
   *Expected Result*: 10 passed (189 assertions), ~5.50s.

2. **Run Core Voucher Percentage Test Suites**:
   ```powershell
   php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php tests/Feature/VoucherSchemeV2/PercentageVoucherBasePriceCalculationTest.php tests/Feature/VoucherSchemeV2/AdversarialCalculationEdgeCaseChallengerTest.php
   ```
   *Expected Result*: 36 passed (398 assertions), ~17.59s.

3. **Run Full VoucherSchemeV2 Test Suite**:
   ```powershell
   php artisan test tests/Feature/VoucherSchemeV2
   ```
   *Expected Result*: 257 passed (1466 assertions), ~125.61s.

### Invalidation Conditions
- Any division-by-zero exception or negative pool balance when `base_price = 0` or percentage discount exceeds capacity.
- Any discrepancy between simulation allocated amount and checkout raw deduction for the same base price and fractional percentage.
- Any pool budget overdraw during checkout.
