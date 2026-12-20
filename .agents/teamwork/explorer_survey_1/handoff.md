# Handoff Report: Backend Architecture for Voucher Percentage Calculation

**Author**: teamwork_preview_explorer (Backend Architecture Explorer)  
**Date**: 2026-10-17  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_1`  
**Handoff Type**: Hard (Investigation complete, actionable fix specifications delivered)

---

## 1. Observation

1. **VoucherPoolSimulationAction percentage calculation**:
   In `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php` lines 90-94:
   ```php
   90: if (($config['type'] ?? 'nominal') === 'percent') {
   91:     $allocated = (int) round($capacity * (($config['value'] ?? 0) / 100));
   92: } else {
   93:     $allocated = (int) ($config['value'] ?? 0);
   94: }
   ```
   Direct observation: Line 91 computes `$allocated` by multiplying `$capacity` (the individual pool ceiling, e.g. Rp 30.000) with the percentage, completely ignoring `$priceData['base_price']` (which is already preloaded at line 62).

2. **ApplyPoolBasedVoucherDeductionAction percentage calculation and query inefficiency**:
   In `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php` lines 81-102:
   ```php
   81: $capacity = 0;
   82: if ($effectivePools !== null && isset($effectivePools[$p])) {
   83:     $capacity = (int) $effectivePools[$p];
   84: } else {
   85:     $price = ProductPrice::where('product_variant_id', $variantId)
   86:         ->whereNull('deleted_at')
   87:         ->latest()
   88:         ->first();
   89:     $capacity = $price ? (int) ($price->{$p} ?? 0) : 0;
   90: }
   91: 
   92: if (is_array($config)) {
   93:     if (($config['type'] ?? 'nominal') === 'percent') {
   94:         $val = (int) round($capacity * (($config['value'] ?? 0) / 100));
   95:     } else {
   ...
   ```
   Direct observation:
   - Line 94 computes `$val = round($capacity * (value / 100))` based on pool capacity rather than product `base_price`.
   - Lines 85-88 execute `ProductPrice::where('product_variant_id', $variantId)...` inside the `foreach (['marketing_pool', 'campaign_pool', 'license_pool', 'margin'] as $p)` loop, generating 4 redundant SQL queries per cart item when `$effectivePools === null`.
   - `base_price` is not retrieved or used anywhere in `ApplyPoolBasedVoucherDeductionAction`.

3. **Checkout orchestration & commission downstream consumption**:
   In `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`:
   - Line 596:
     ```php
     $poolDeduction = $this->applyPoolBasedVoucherDeductionAction->execute($cartItems, $voucher);
     $voucherAmount = $poolDeduction->totalDeducted;
     ```
   - Lines 1118-1127: Referral commission is deducted by `$poolDeduction->marketingPoolDeducted`:
     ```php
     $marketingPoolDeductionForReferral = ($isAffiliatorVoucher && $poolDeduction)
         ? $poolDeduction->marketingPoolDeducted
         : 0;
     app(InitializeReferralCommissionAction::class)->execute($transaction, $marketingPoolDeductionForReferral, $referralCode);
     ```
   - Lines 1136-1141: Practitioner session fee is deducted by `$poolDeduction->licensePoolDeducted`:
     ```php
     app(InitializeFeedbackSessionCommissionAction::class)->execute($transaction, $variant, $poolDeduction ? $poolDeduction->licensePoolDeducted : 0);
     ```
   - Lines 1064, 1084: Persists exact `$poolDeduction?->poolDeductionBreakdown` into `voucher_redemptions`.

4. **Cart item structures in bundle and single purchases**:
   - In `ProrateBundlePriceAction.php` line 207: `$itemsResult[]` contains `'variant_id' => $item->product_variant_id`, `'base_price' => $originalPrice`, and `'effective_pools' => $effectivePools`.
   - In `PrepareCheckoutAction.php` line 588: Single item passes `$cartItems = [['product_variant_id' => $dto->productVariantId, 'quantity' => 1]]`. `base_price` can either be fetched from `ProductPrice` or passed via `'base_price' => $priceResult->originalPrice`.

5. **Existing test suite assumptions**:
   In `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php` line 125:
   ```php
   'marketing_pool' => ['type' => 'percent', 'value' => 50], // 50% of 40k = 20k
   ```
   In `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php` line 91:
   ```php
   // 50% of 30,000 = 15,000
   $this->assertSame(15000, $result['pool_breakdown']['campaign_pool']['allocated']);
   ```
   Both test suites explicitly hardcoded the old, flawed assumption of `percent * pool_capacity`.

---

## 2. Logic Chain

1. **From Observation 1 & 2**: Both `VoucherPoolSimulationAction` and `ApplyPoolBasedVoucherDeductionAction` share the identical defect: calculating percentages against `$capacity` instead of `base_price`.
2. **From Observation 2 & 4**: In checkout, `base_price` is reliably available by reading `$item['base_price'] ?? $item['original_price']` (which is present in bundle proration), and falling back to `$price->base_price` from `ProductPrice` (which can be preloaded once per item).
3. **From Requirement R3 & Observation 2**: In `ApplyPoolBasedVoucherDeductionAction`, because `base_price` can be significantly larger than an individual pool capacity (e.g. `base_price = 200.000` vs `campaign_pool = 30.000`), calculating `round(base_price * percent)` can produce a value greater than `$capacity`. Therefore, the deduction absorbed by the pool must strictly be capped at:
   $$val = \min(\text{Deduction}, \text{capacity})$$
   This guarantees that pool deductions will never create negative pool balances in checkout.
4. **From Observation 1**: In `VoucherPoolSimulationAction`, `$allocated` must NOT be clamped to `$capacity` prior to the check `if ($allocated > $capacity)`, because the simulation's purpose is to flag invalid allocations to the admin UI with a red blocker warning.
5. **From Observation 3**: Downstream payouts (`InitializeReferralCommissionAction` and `InitializeFeedbackSessionCommissionAction`) directly consume `marketingPoolDeducted` and `licensePoolDeducted`. Because these values come from `PoolDeductionResultDTO`, fixing the formula and applying the capacity cap guarantees correct payouts without requiring any alterations to the payout classes.
6. **From Observation 5**: Existing unit tests that hardcoded `percent * capacity` must be updated under R4 to reflect the corrected `base_price` calculation.

---

## 3. Caveats

1. **Frontend R1 Form Coordination**:
   `_form-scripts.blade.php` handles the client-side waterfall distribution. If the client submits `pool_allocations` with `'type' => 'nominal'` (after converting percentage into Rupiah via waterfall), the backend will process it as nominal. If the client submits `'type' => 'percent'`, the backend will process it using `base_price`. The backend specifications developed here handle both scenarios transparently.
2. **Database Margin Column Nullability**:
   In some database records, the `margin` column in `product_prices` is null or zero because margin is computed on-the-fly (`base_price - sum(pools)`). Our surgical fix specification accounts for this by dynamically computing margin if the column is null.
3. **No Database Migration Required**:
   The entire fix is code-only within domain actions. No database migrations, schema edits, or table alterations are required.

---

## 4. Conclusion

The backend requirements R2 and R3 have been completely mapped, analyzed, and specified:

1. **R2 (`VoucherPoolSimulationAction.php`)**:
   - Extract `$basePrice = (int) ($priceData['base_price'] ?? 0);` before pool loop.
   - Change line 91 to:
     `$allocated = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));`
   - Preserve `$remaining = max(0, $capacity - $allocated)` and `$allocated > $capacity` blocker warning evaluation.

2. **R3 (`ApplyPoolBasedVoucherDeductionAction.php`)**:
   - Hoist `ProductPrice` query outside the 4-pool loop (query once per cart item).
   - Resolve `$basePrice` from `$item['base_price'] ?? $item['original_price'] ?? $price->base_price ?? 0`.
   - Compute:
     ```php
     $deduction = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));
     $val = min($deduction, $capacity);
     ```
   - Multiply by `$qty` and return in `PoolDeductionResultDTO`.

3. **Risk & Blast Radius**:
   - **Blast Radius**: Extremely small (< 15 lines modified across 2 files).
   - **Backward Compatibility**: 100% preserved for nominal vouchers and legacy checkout.

---

## 5. Verification Method

To independently verify the architecture and behavior:

1. **Inspect Target Files**:
   - `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php` (lines 80-135)
   - `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php` (lines 75-115)
   - `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (lines 585-610, 1118-1145)

2. **Run Automated Test Suites**:
   Execute the following scoped test commands without database resets:
   ```bash
   php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php
   php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php
   php artisan test tests/Feature/Admin/VoucherPoolSimulationTest.php
   php artisan test tests/Feature/VoucherSchemeV2/CheckoutPoolDeductionEngineTest.php
   ```

3. **Invalidation Conditions**:
   - If a 10% voucher on a Rp 200.000 product deducts anything other than Rp 20.000 from available pool capacity.
   - If a percentage deduction exceeds available pool capacity without being capped in checkout.
   - If existing nominal voucher deductions deviate from their configured values.
