# Independent Review & Forensic Assessment Report: Backend & Domain

**Reviewer**: Backend & Domain Reviewer (`teamwork_preview_reviewer` / reviewer & adversarial critic)  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/reviewer_backend_r1`  
**Date**: 2026-10-17  
**Verdict**: **VERDICT: APPROVE**

---

## 1. Observation

Direct code inspections and tool command outputs were recorded across all target files:

### 1.1 `VoucherPoolSimulationAction.php` (`app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`)
- **Base Price Extraction (Line 72)**:
  ```php
  $basePrice = (int) ($priceData['base_price'] ?? 0);
  ```
- **Percentage Calculation against Product Base Price (Lines 91-95)**:
  ```php
  $allocated = 0;
  if (($config['type'] ?? 'nominal') === 'percent') {
      $allocated = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));
  } else {
      $allocated = (int) ($config['value'] ?? 0);
  }
  ```
  Calculates against `$basePrice` instead of `$capacity`.
- **Unclamped Simulation & Blocker Warning Evaluation (Lines 116-126)**:
  ```php
  if ($allocated > $capacity) {
      $isValid = false;
      $warnings[] = [
          'level'    => 'blocker',
          'severity' => 'red',
          'pool'     => $poolName,
          'message'  => "Alokasi {$humanPool} melebihi batas kapasitas produk.",
      ];
  }

  $remaining = max(0, $capacity - $allocated);
  ```
  `$allocated` is left unclamped prior to warning check so that over-allocation raises a red blocker warning, while `$remaining` is floored at 0 (`max(0, $capacity - $allocated)`).

---

### 1.2 `ApplyPoolBasedVoucherDeductionAction.php` (`app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`)
- **All 5 Pool Keys Initialized in Breakdown (Lines 42-48, 69-75, 126-128)**:
  ```php
  $breakdown = [
      'marketing_pool' => 0,
      'campaign_pool' => 0,
      'license_pool' => 0,
      'margin' => 0,
      'transaction_fee_pool' => 0,
  ];
  ```
  Includes `'transaction_fee_pool' => 0`, resolving previous `Undefined array key "transaction_fee_pool"` regressions.
- **Query Hoisting Eliminating N+1 (Lines 77-90)**:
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
  Database query for `ProductPrice` is hoisted outside the 4-pool loop and executed at most once per cart item (and skipped completely when cart items carry `$effectivePools` and `$rawItemBasePrice`, e.g. in bundle line items).
- **Percentage Deduction & Pool Capacity Capping (Lines 104-106)**:
  ```php
  if (($config['type'] ?? 'nominal') === 'percent') {
      $rawDeduction = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));
      $val = min($rawDeduction, $capacity);
  }
  ```
  Calculated from `$basePrice` and capped by `min($rawDeduction, $capacity)`.

---

### 1.3 `PrepareCheckoutAction.php` (`app/Domain/Commerce/Actions/PrepareCheckoutAction.php`)
- **Downstream Referral Commission Integration (Lines 1097-1134)**:
  ```php
  $marketingPoolDeductionForReferral = ($isAffiliatorVoucher && $poolDeduction)
      ? $poolDeduction->marketingPoolDeducted
      : 0;

  app(InitializeReferralCommissionAction::class)->execute(
      $transaction,
      $marketingPoolDeductionForReferral,
      $referralCode
  );
  ```
  Forwards `marketingPoolDeducted` to `InitializeReferralCommissionAction` protected by the Affiliate Attribution Guard.
- **Downstream Practitioner Fee Integration (Lines 1136-1147)**:
  ```php
  app(InitializeFeedbackSessionCommissionAction::class)->execute(
      $transaction,
      $variant,
      $poolDeduction ? $poolDeduction->licensePoolDeducted : 0,
  );
  ```
  Forwards `licensePoolDeducted` to `InitializeFeedbackSessionCommissionAction`.
- **Audit Persistence in VoucherRedemption (Lines 1064, 1084)**:
  `'pool_deduction_breakdown' => $poolDeduction?->poolDeductionBreakdown` is persisted into `voucher_redemptions`.

---

### 1.4 Test Suite Verification Results
Direct independent terminal executions produced the following results:
1. `php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php`:
   - **PASS**: 11 passed (74 assertions) in 5.32s.
2. `php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php`:
   - **PASS**: 9 passed (49 assertions) in 5.41s.
3. `php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php`:
   - **PASS**: 7 passed (41 assertions) in 5.27s.
4. `php artisan test tests/Feature/VoucherSchemeV2/PercentageVoucherBasePriceCalculationTest.php`:
   - **PASS**: 6 passed (86 assertions) in 9.29s.
5. `php artisan test tests/Feature/Admin/VoucherPoolSimulationTest.php`:
   - **PASS**: 10 passed (110 assertions) in 13.85s.

Total directly verified across these suites: **43 tests, 360 assertions, 0 failures, 0 errors**.

---

## 2. Logic Chain

1. **Percentage Calculation Base (Observation 1.1 & 1.2)**:
   The PRD requirement (R2 & R3) mandates that percentage discounts must be derived from the product's actual price (`base_price`), not from arbitrary pool capacities. Both `VoucherPoolSimulationAction` (line 92) and `ApplyPoolBasedVoucherDeductionAction` (line 105) explicitly compute `(int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100))`. This guarantees consistent pricing between simulation and checkout.

2. **Simulation Warning Integrity (Observation 1.1)**:
   In `VoucherPoolSimulationAction`, keeping `$allocated` unclamped prior to `if ($allocated > $capacity)` ensures that an administrator entering a 50% discount on a 200k product with a 30k campaign pool sees `$allocated = 100000`, a red blocker warning, and `is_valid = false`. If it had been clamped to 30k prematurely, the system would fail to detect the over-allocation. The non-negative floor on remaining capacity (`max(0, $capacity - $allocated) = 0`) prevents negative balances in the preview display.

3. **Checkout Capacity Guard & Query Hoisting (Observation 1.2)**:
   In `ApplyPoolBasedVoucherDeductionAction`, `$val = min($rawDeduction, $capacity)` ensures that no checkout transaction can deduct more than the pool's allocated budget, preventing financial leakage. Hoisting `ProductPrice::where(...)` outside the 4-pool loop reduces database lookups from 4 queries per cart item to at most 1 query per cart item, and 0 queries for bundle items that supply `effective_pools` and `base_price`.

4. **Breakdown Schema Completeness (Observation 1.2 & 1.4)**:
   The addition of `'transaction_fee_pool' => 0` across `$breakdown`, `$perItem`, and `$itemBreakdowns` ensures downstream consumers (including `PrepareCheckoutPoolDeductionTest` line 144) receive the expected 5 pool keys without encountering `Undefined array key "transaction_fee_pool"`.

5. **Downstream Integration Correctness (Observation 1.3)**:
   `PrepareCheckoutAction` accurately routes `marketingPoolDeducted` to `InitializeReferralCommissionAction` and `licensePoolDeducted` to `InitializeFeedbackSessionCommissionAction`, while saving the complete 5-key `pool_deduction_breakdown` JSON to `voucher_redemptions`.

6. **Integrity & Anti-Cheat Audit**:
   Source code analysis of `VoucherPoolSimulationAction.php`, `ApplyPoolBasedVoucherDeductionAction.php`, and `PrepareCheckoutAction.php` confirmed:
   - No hardcoded test responses or bypasses.
   - Genuine arithmetic and SQL query hoisting.
   - Comprehensive assertions in unit and feature tests validating both nominal and percentage modes across boundary values (0%, 10%, 25%, 50%, recurring decimals like 3.3333%, and quantities > 1).

---

## 3. Caveats

1. **Negative Percentage Input Defense**:
   Currently, `ApplyPoolBasedVoucherDeductionAction` computes `min($rawDeduction, $capacity)`. If an adversarial actor directly injected a negative percentage snapshot (e.g. `value: -10`), `$rawDeduction` would be negative. While form input validation and controller form requests enforce `min:0` / `gt:0`, wrapping with `max(0, min($rawDeduction, $capacity))` would provide defense-in-depth at the domain action layer. This is an informational observation and does not block approval.
2. **Database State Preservation**:
   All executed tests ran within transaction rollbacks (`DatabaseTransactions`). No migrations, wipes, or schema changes were performed, preserving existing data integrity.

---

## 4. Conclusion

All backend percentage calculation, pool deduction, query hoisting, downstream commission integrations, and test suite verifications have been independently reviewed and validated against the PRD requirements and acceptance criteria.

**VERDICT: APPROVE**

---

## 5. Verification Method

Independent reproduction commands (to be executed from the workspace root `d:/01_WORK/_Active/IAM/TM/development/tm-web`):

1. **Voucher Pool Simulation Unit Test**:
   ```powershell
   php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php
   ```
2. **Apply Pool Based Voucher Deduction Action Unit Test**:
   ```powershell
   php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php
   ```
3. **Prepare Checkout Pool Deduction Feature Test**:
   ```powershell
   php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php
   ```
4. **Percentage Voucher Base Price Calculation Comprehensive Feature Test**:
   ```powershell
   php artisan test tests/Feature/VoucherSchemeV2/PercentageVoucherBasePriceCalculationTest.php
   ```
5. **Admin Voucher Simulation Controller Test**:
   ```powershell
   php artisan test tests/Feature/Admin/VoucherPoolSimulationTest.php
   ```

### Invalidation Conditions
- Any percentage deduction calculating against individual pool capacity instead of product `base_price`.
- Any checkout scenario where percentage deduction exceeds available pool capacity `$capacity`.
- Any omission of `'transaction_fee_pool' => 0` in `$breakdown`.
- Failure in downstream referral commission or practitioner fee deduction forwarding.
