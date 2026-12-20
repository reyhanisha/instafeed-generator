# Orchestrator Handoff Report: Voucher Percentage Discount Calculation Fix

**Author**: Project Orchestrator (`orchestrator_6`)  
**Target Recipient**: Parent / Sentinel (`5a1af183-c951-43fd-9a13-9f6d8bef3496`)  
**Date**: 2026-10-17  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_6`  
**Handoff Type**: Hard Handoff (All Milestones M0–M4 Complete, Gate Passed 100%)  

---

## 1. Observation

All 4 requirements (R1, R2, R3, R4) under `ORIGINAL_REQUEST.md ## 2026-10-17T07:48:04Z` have been fully investigated, implemented, verified, and audited:

### 1.1 Source Code Changes
1. **Backend Simulation Action (`app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`)**:
   - Extracted `$basePrice = (int) ($priceData['base_price'] ?? 0);` before pool evaluation.
   - Updated percentage allocation:
     ```php
     $allocated = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));
     ```
   - In simulation mode, left `$allocated` unclamped prior to `if ($allocated > $capacity)` so that allocations exceeding pool capacity reliably trigger red blocker warnings (`isValid = false`).
   - Floored remaining pool balance at 0: `$remaining = max(0, $capacity - $allocated)`.

2. **Checkout Engine Deduction (`app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`)**:
   - Initialized all 5 pool keys in `$breakdown`:
     `'marketing_pool' => 0, 'campaign_pool' => 0, 'license_pool' => 0, 'margin' => 0, 'transaction_fee_pool' => 0`
     (resolving previous `Undefined array key "transaction_fee_pool"` failure).
   - Hoisted `ProductPrice` database query outside the 4-pool loop to eliminate N+1 queries per cart item.
   - Resolved `$basePrice` from `$item['base_price'] ?? $item['original_price'] ?? $price?->base_price ?? 0`.
   - Updated percentage deduction to calculate from `base_price` with capacity capping:
     ```php
     $rawDeduction = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));
     $val = min($rawDeduction, $capacity);
     ```
   - Multiplied by cart item quantity: `$deducted = $val * $qty`.

3. **Frontend Form Scripts (`resources/views/pages/voucher/partials/_form-scripts.blade.php`)**:
   - In `allocateWaterfall(row)`: When in percent mode, calculates `totalDiscountNominal = Math.round(basePrice * (targetVal / 100))` and cascades sequentially across `campaign_pool` (up to capacity) -> `margin` (up to capacity) -> `marketing_pool` -> `license_pool`.
   - In `applyPoolRowMask(row, unitType)`: Toggles discount input (`.row-total-discount-input`) to `%` suffix, but permanently retains nominal Rupiah masking with dot separators (`000.000.000.000`) and `Rp` prefix on `.pool-val` inputs.
   - In `updateRowBalance(row)`: Compares nominal `allocatedSum` against `totalDiscountNominal`, updating live customer price (`basePrice - totalDiscountNominal`), remaining margin (`initialMargin - marginDeducted`), and balance status badge (`Alokasi Pas`).
   - In `#btn-apply-bulk-discount`: Computes variant-specific nominal discount per row using each variant's individual `base_price`.
   - In form submission: Pre-validates balance, sets `discount_type = 'percent'`, `discount_amount = targetVal`, and serializes frozen nominal pool snapshots in `pool_allocations`.

4. **Automated Test Suites (`tests/Feature/VoucherSchemeV2/`)**:
   - Authored `PercentageVoucherBasePriceCalculationTest.php` covering all 6 core scenarios (baseline 10% on 200k = 20k deduction, waterfall spillover, simulation action/endpoint, blocker warnings, referral commission cascade, and multi-quantity cart scaling).
   - Authored `AdversarialCalculationEdgeCaseChallengerTest.php` (10 scenarios: zero base price, zero percent, 100% boundary, >100% extreme discount, fractional rounding, odd prices, locked pool bypass, type coercion, and e2e checkout).
   - Authored `AdversarialCheckoutCommissionIntegrationTest.php` (6 scenarios: multi-quantity scaling 2, 3, 5, odd prices, commission floor protection, practitioner fee attribution, bundle proration, and database persistence).
   - Aligned unit test fixtures in `VoucherPoolSimulationActionTest.php` and `ApplyPoolBasedVoucherDeductionActionTest.php`.

### 1.2 Verification and Audit Verdicts
| Gate Agent | Role | Verdict | Key Verified Findings |
|---|---|---|---|
| `reviewer_backend_r1` | Backend Domain Reviewer | **APPROVE** | Base price percentage calculation, unclamped simulation warnings, `min(deduction, capacity)` capping, N+1 query elimination, downstream commission routing, 5 suites passed (43 tests, 360 assertions). |
| `reviewer_frontend_r2` | Frontend UX Reviewer | **APPROVE** | Waterfall sequential absorption, nominal Rupiah masking for pools, live preview updates, bulk applicator, form serialization, view cache & 475 regression assertions verified. |
| `challenger_edge_c1` | Calculation Edge Case Challenger | **APPROVE** | 10 adversarial edge cases tested: zero base price, 0%, 100%, >100%, fractional percentages, odd base prices, locked pool bypass. 257 tests (1466 assertions) passed green. |
| `challenger_checkout_c2` | Checkout Commission Challenger | **APPROVE** | Multi-quantity scaling (2, 3, 5), payout reduction floors (never negative), bundle proration, and raw database persistence of 5-key JSON in `voucher_redemptions`. |
| `auditor_integrity_a1` | Forensic Integrity Auditor | **CLEAN** | Binary integrity veto passed. Zero hardcoded mocks, zero dummy logic, non-destructive execution (zero DB resets/wipes), 316 tests (1,706 assertions) independently verified. |

---

## 2. Logic Chain

1. **Root Defect**: Previously, when an admin created a 10% voucher on a Rp 200.000 product with a Rp 30.000 campaign pool, the code computed $10\% \times 30.000 = 3.000$ instead of $10\% \times 200.000 = 20.000$. Furthermore, client-side waterfall absorbed $10$ directly into `campaign_pool` without converting to nominal Rupiah, never spilling over into platform margin.
2. **Corrected Architecture**:
   - Both client and backend now calculate total discount as $\text{round}(\text{base\_price} \times \frac{\text{percent}}{100})$.
   - In waterfall distribution, this nominal amount is absorbed sequentially: `campaign_pool` $\to$ `margin` $\to$ `marketing_pool` $\to$ `license_pool`.
   - In manual distribution, pool inputs remain formatted in nominal Rupiah with dot separators, allowing exact parity with Rupiah capacity badges and eliminating fractional rounding issues.
   - In checkout deduction, the deduction absorbed by each pool is capped by `min(deduction, capacity)` to prevent overdrawing pool budgets.
   - Downstream payouts (`InitializeReferralCommissionAction` and `InitializeFeedbackSessionCommissionAction`) consume `marketingPoolDeducted` and `licensePoolDeducted` with non-negative floor protection (`max(0, raw - deducted)`).
3. **Safety & Zero Regression**:
   - Zero database migrations or table schema changes.
   - No destructive commands (`migrate:fresh`, `db:wipe`, `truncate`).
   - All tests run inside `DatabaseTransactions`.
   - Backward compatibility for nominal vouchers and legacy checkout is 100% preserved.

---

## 3. Caveats

1. **Browser Cache**: When verifying in an active browser, perform a hard refresh (`Ctrl+F5`) to ensure updated Blade scripts and Vite bundles take effect immediately.
2. **Database Integrity**: The active database was completely untouched by schema mutations. All testing utilized transactional rollbacks.

---

## 4. Conclusion

The implementation and verification of the Voucher Percentage Calculation Fix is **100% COMPLETE**:
- **Requirement R1**: Form UI & client-side waterfall/manual distribution implemented and verified.
- **Requirement R2**: Backend simulation action calculates from `base_price` with accurate blocker warnings.
- **Requirement R3**: Checkout engine deduction calculates from `base_price` with capacity ceiling capping and query hoisting.
- **Requirement R4**: Automated test suite expanded with comprehensive feature tests and adversarial scenarios; all test suites pass 100% green (>1,700 assertions).
- **Gate Evaluation**: Reviewers (`APPROVE`), Challengers (`APPROVE`), Forensic Auditor (`CLEAN`) — **GATE RESULT: PASS**.

---

## 5. Verification Method

Execute the following commands from the repository root (`d:/01_WORK/_Active/IAM/TM/development/tm-web`):

1. **Newly Created Feature Test Suite**:
   ```powershell
   php artisan test tests/Feature/VoucherSchemeV2/PercentageVoucherBasePriceCalculationTest.php
   ```
   *Expected*: 6 passed (86 assertions).

2. **Adversarial Edge Case Suites**:
   ```powershell
   php artisan test tests/Feature/VoucherSchemeV2/AdversarialCalculationEdgeCaseChallengerTest.php tests/Feature/VoucherSchemeV2/AdversarialCheckoutCommissionIntegrationTest.php
   ```
   *Expected*: 16 passed (267 assertions).

3. **Backend Action Unit Tests**:
   ```powershell
   php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php
   ```
   *Expected*: 20 passed (123 assertions).

4. **Checkout & Admin Feature Tests**:
   ```powershell
   php artisan test tests/Feature/Admin/VoucherPoolSimulationTest.php tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php
   ```
   *Expected*: 17 passed (151 assertions).

5. **Entire VoucherSchemeV2 Test Suite**:
   ```powershell
   php artisan test tests/Feature/VoucherSchemeV2
   ```
   *Expected*: 257 passed (1466 assertions).

6. **View Cache & Syntax**:
   ```powershell
   php -l resources/views/pages/voucher/partials/_form-scripts.blade.php
   php artisan view:cache
   ```
   *Expected*: Syntax OK, Blade templates cached successfully.
