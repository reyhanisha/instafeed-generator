# Comprehensive Architectural Analysis: Voucher Percentage Calculation & Pool Budget Distribution

**Author**: teamwork_preview_explorer (Backend Architecture Explorer)  
**Date**: 2026-10-17  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_1`  
**Reference Task**: Voucher Scheme V.2 Percentage Calculation Fix (`ORIGINAL_REQUEST.md` ## 2026-10-17T07:48:04Z)

---

## 1. Executive Summary

In Voucher Scheme V.2 on the Talents Mapping (`tm-web`) platform, vouchers configured with percentage deductions (`type === 'percent'`) currently suffer from a fundamental architectural flaw:
- The discount percentage is erroneously multiplied by the **individual pool capacity** (`$capacity`), rather than the **original product price** (`$base_price`).
- For example, on a product with `base_price = Rp 200.000` and `campaign_pool = Rp 30.000`, a 10% voucher currently calculates:
  $$\text{Deduction} = \text{round}(30.000 \times 10\%) = \text{Rp } 3.000 \quad (\text{only 1.5\% of product price})$$
  instead of:
  $$\text{Deduction} = \text{round}(200.000 \times 10\%) = \text{Rp } 20.000$$
  absorbed by `campaign_pool` (leaving Rp 10.000 remaining capacity).

This investigation examines the complete backend architecture across:
1. `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php` (Simulation Engine)
2. `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php` (Checkout Deduction Engine)
3. `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (Checkout Orchestration)
4. Commission & Fee Payout Actions (`InitializeReferralCommissionAction.php` and `InitializeFeedbackSessionCommissionAction.php`)
5. Bundle Proration & Cart Item structures (`ProrateBundlePriceAction.php`)
6. Edge cases, data boundaries, and surgical specifications for requirements R2 & R3.

---

## 2. In-Depth Analysis: `VoucherPoolSimulationAction.php` (R2)

### 2.1 File Location & Method Signature
- **Namespace**: `App\Domain\Voucher\Actions`
- **File**: `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`
- **Method Signature**:
  ```php
  public function execute(
      array $variantIds,
      array $allocations,
      array $variantPriceData = []
  ): array
  ```

### 2.2 Current Flawed Deduction Logic
Lines 81-94 of `VoucherPoolSimulationAction.php`:
```php
foreach ($pools as $poolName) {
    $capacity = $priceData[$poolName] ?? 0;
    $config = $variantAlloc[$poolName] ?? ['type' => 'nominal', 'value' => 0];

    if (is_numeric($config)) {
        $config = ['type' => 'nominal', 'value' => (int) $config];
    }

    $allocated = 0;
    if (($config['type'] ?? 'nominal') === 'percent') {
        $allocated = (int) round($capacity * (($config['value'] ?? 0) / 100)); // <── ROOT DEFECT
    } else {
        $allocated = (int) ($config['value'] ?? 0);
    }
```
At line 91, `$allocated` is computed using `$capacity * ($percent / 100)`. Because `$capacity` is the sub-budget ceiling for that single pool (e.g. `campaign_pool = 30.000`), the allocated deduction is tiny and scales with the pool size rather than the product price.

### 2.3 Sourcing of `base_price`
`VoucherPoolSimulationAction` already loads and structures `base_price` for every variant in lines 24-68:
1. If `$variantPriceData[$vId]` is provided in the method arguments, it contains `'base_price'`.
2. Otherwise, if `$missingVariantIds` are resolved from database:
   ```php
   $prices = ProductPrice::whereIn('product_variant_id', $missingVariantIds)
       ->whereNull('deleted_at')
       ->latest()
       ->get();
   foreach ($prices as $p) {
       $dbPrices[$p->product_variant_id] = [
           'base_price'         => (int) $p->base_price,
           'marketing_pool'     => (int) ($p->marketing_pool ?? 0),
           'campaign_pool'      => (int) ($p->campaign_pool ?? 0),
           'license_pool'       => (int) ($p->license_pool ?? 0),
           'margin'             => (int) $p->margin,
           'locked_promo_pools' => (array) ($p->locked_promo_pools ?? []),
       ];
   }
   ```
3. Fallback default array in line 61-68 provides `'base_price' => 200000`.

Therefore, `$basePrice` is already available in `$priceData['base_price']`. It can simply be accessed as:
```php
$basePrice = (int) ($priceData['base_price'] ?? 0);
```

### 2.4 Calculation of Warnings and Remaining Capacities
In simulation, `$allocated` represents the requested discount to be absorbed by that pool:
- If `type === 'percent'`:
  $$\text{allocated} = \text{round}\left(\text{base\_price} \times \frac{\text{value}}{100}\right)$$
- Remaining balance calculation (line 125):
  ```php
  $remaining = max(0, $capacity - $allocated);
  ```
- Over-capacity validation (lines 115-123):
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
  ```
  *Crucial architectural insight*: In the simulation engine, `$allocated` MUST NOT be clamped to `$capacity` before evaluating `$allocated > $capacity`. If it were clamped to `$capacity`, the condition `$allocated > $capacity` would never be true, and the admin UI would never receive the red blocker warning!
- Locked pool validation (lines 105-113):
  ```php
  if ($allocated > 0 && in_array($poolName, $lockedPools, true)) {
      $isValid = false;
      $warnings[] = [
          'level'    => 'blocker',
          'severity' => 'red',
          'pool'     => $poolName,
          'message'  => "Alokasi {$humanPool} tidak diizinkan karena pool ini dikunci dari promo pada produk ini.",
      ];
  }
  ```
- Severity warnings:
  - `license_pool > 0`: `level: 'high'`, `severity: 'amber'`, warns of practitioner payout reduction.
  - `marketing_pool > 0`: `level: 'low'`, `severity: 'blue'`, warns of affiliate commission reduction.
  - `margin > 0`: `level: 'medium'`, `severity: 'amber'`, warns of platform margin reduction.
  - `campaign_pool > 0` (isolated): `level: 'none'`, `severity: 'green'`, indicates safe promotional allocation.

---

## 3. In-Depth Analysis: `ApplyPoolBasedVoucherDeductionAction.php` (R3)

### 3.1 File Location & Method Signature
- **Namespace**: `App\Domain\Commerce\Actions`
- **File**: `app/Domain\Commerce\Actions\ApplyPoolBasedVoucherDeductionAction.php`
- **Method Signature**:
  ```php
  public function execute(
      array|Collection $cartItems,
      Voucher|array $voucherOrSnapshot
  ): PoolDeductionResultDTO
  ```

### 3.2 Current Snapshot Processing & Flaws
Lines 75-108 of `ApplyPoolBasedVoucherDeductionAction.php`:
```php
$effectivePools = is_array($item) ? ($item['effective_pools'] ?? null) : ($item->effective_pools ?? null);

foreach (['marketing_pool', 'campaign_pool', 'license_pool', 'margin'] as $p) {
    $config = $alloc[$p] ?? 0;
    $val = 0;

    $capacity = 0;
    if ($effectivePools !== null && isset($effectivePools[$p])) {
        $capacity = (int) $effectivePools[$p];
    } else {
        $price = ProductPrice::where('product_variant_id', $variantId)
            ->whereNull('deleted_at')
            ->latest()
            ->first();
        $capacity = $price ? (int) ($price->{$p} ?? 0) : 0;
    }

    if (is_array($config)) {
        if (($config['type'] ?? 'nominal') === 'percent') {
            $val = (int) round($capacity * (($config['value'] ?? 0) / 100)); // <── ROOT DEFECT
        } else {
            $nominalVal = (int) ($config['value'] ?? 0);
            $val = $effectivePools !== null ? min($nominalVal, $capacity) : $nominalVal;
        }
    } elseif (is_numeric($config)) {
        $nominalVal = (int) $config;
        $val = $effectivePools !== null ? min($nominalVal, $capacity) : $nominalVal;
    }

    $deducted = $val * $qty;
    $breakdown[$p] += $deducted;
    $perItem[$p] = $deducted;
    $itemTotal += $deducted;
}
```

### 3.3 Flaws Identified
1. **Wrong Percentage Base**: Computes `round($capacity * ($percent / 100))` instead of multiplying with `base_price`.
2. **Missing Capping for Percent**: It does not apply `min(deduction, capacity)` because it assumed `round(capacity * percent)` was inherently <= capacity. Once percentage is calculated on `base_price`, `deduction` can exceed the pool's capacity and MUST be capped:
   $$\text{Deduction} = \text{round}\left(\text{base\_price} \times \frac{\text{value}}{100}\right)$$
   $$val = \min(\text{Deduction}, \text{capacity})$$
3. **Repeated Database Queries (N+1 in loop)**:
   Notice that `ProductPrice::where('product_variant_id', $variantId)...` is called inside `foreach (['marketing_pool', ...])`. For a single cart item where `$effectivePools === null`, this executes 4 identical database queries! Moving the query outside the 4-pool loop resolves this cleanly.
4. **Margin Resolution**:
   If `$p === 'margin'`, some `product_prices` records have null in the `margin` column because margin is dynamically computed as:
   $$\text{margin} = \max(0, \text{base\_price} - (\text{marketing\_pool} + \text{campaign\_pool} + \text{license\_pool}))$$
   This fallback calculation should be preserved when reading capacity.

### 3.4 Sourcing `base_price`
In checkout, `cartItems` can originate from:
1. `PrepareCheckoutAction.php` (Single Variant):
   ```php
   $cartItems = [
       [
           'product_variant_id' => $dto->productVariantId,
           'quantity'           => 1,
           'base_price'         => $priceResult->originalPrice,
       ]
   ];
   ```
2. `ProrateBundlePriceAction.php` (Bundle items):
   `$bundleItemsData` items contain:
   - `'variant_id' => $item->product_variant_id`
   - `'base_price' => $originalPrice`
   - `'effective_pools' => $effectivePools`
3. Generic call / tests without preloaded `base_price`:
   `ProductPrice::where('product_variant_id', $variantId)->whereNull('deleted_at')->latest()->first()`.

Therefore, the robust resolution chain is:
```php
$basePrice = 0;
if (is_array($item)) {
    $basePrice = (int) ($item['base_price'] ?? $item['original_price'] ?? 0);
} elseif (is_object($item)) {
    $basePrice = (int) ($item->base_price ?? $item->original_price ?? 0);
}

if ($basePrice <= 0 && $price) {
    $basePrice = (int) ($price->base_price ?? 0);
}
```

---

## 4. Integration with Checkout & Payout Pipeline

### 4.1 Flow in `PrepareCheckoutAction.php`
1. **Pricing Calculation**:
   `$priceResult = $this->calculatePrice->execute(...)` returns `CalculatePriceResultDTO` with `originalPrice` and `finalPrice`.
2. **Voucher Pool Deduction Execution**:
   Lines 577-598 of `PrepareCheckoutAction.php`:
   ```php
   if ($voucher && $voucher->is_pool_based) {
       if ($isBundlePurchase) {
           $proratedData = $this->prorateBundlePrice->execute(...);
           $cartItems = $proratedData['items'];
       } else {
           $cartItems = [
               [
                   'product_variant_id' => $dto->productVariantId,
                   'quantity' => 1,
                   'base_price' => $priceResult->originalPrice,
               ]
           ];
       }

       $poolDeduction = $this->applyPoolBasedVoucherDeductionAction->execute($cartItems, $voucher);
       $voucherAmount = $poolDeduction->totalDeducted;
   ```
3. **Net Checkout Total**:
   `$subTotal = max(0, $priceResult->finalPrice - $voucherAmount);`
4. **Voucher Redemption Persistence**:
   Lines 1056-1095:
   `VoucherRedemption::create([... 'amount' => $voucherAmount, 'pool_deduction_breakdown' => $poolDeduction?->poolDeductionBreakdown ...])`.
5. **Affiliate Referral Commission Payout**:
   Lines 1118-1127:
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
   Inside `InitializeReferralCommissionAction`:
   $$\text{payable\_commission} = \max(0, \text{raw\_commission} - \text{marketingPoolDeductionForReferral})$$
6. **Practitioner Feedback Session Fee Payout**:
   Lines 1136-1141:
   ```php
   app(InitializeFeedbackSessionCommissionAction::class)->execute(
       $transaction,
       $variant,
       $poolDeduction ? $poolDeduction->licensePoolDeducted : 0,
   );
   ```
   Inside `InitializeFeedbackSessionCommissionAction`:
   $$\text{payable\_session\_fee} = \max(0, \text{raw\_fee} - \text{licensePoolDeducted})$$

Because `marketingPoolDeducted` and `licensePoolDeducted` are directly pulled from `PoolDeductionResultDTO`, computing percentage deductions on `base_price` and capping them at pool capacity guarantees that:
- Neither referral commission nor practitioner fee will ever receive an impossible negative deduction.
- Payouts are reduced strictly by the exact amount absorbed from their respective pools.

---

## 5. Form UI & Client-Side Distribution Alignment (R1 Context)

In `resources/views/pages/voucher/partials/_form-scripts.blade.php`:
- Currently, when `unitType === 'percent'`, `allocateWaterfall` in line 280-302 assigns `targetVal` (e.g. `10`) directly into `campaign_pool` input as a percentage number:
  `row.find('.pool-val[data-pool="campaign_pool"]').val(allocCamp);`
- Under R1:
  - Total nominal discount is calculated as `round(base_price * (percent / 100))`.
  - In Waterfall mode, the nominal discount is distributed to `campaign_pool` first, then `margin`, then `marketing_pool`, then `license_pool`.
  - When submitted, the backend simulation (R2) and checkout engine (R3) must support both:
    1. Vouchers where snapshot contains `'type' => 'percent', 'value' => 10`
    2. Vouchers where snapshot contains `'type' => 'nominal', 'value' => 20000`
- Both pathways yield identical results: Rp 20.000 deduction on a Rp 200.000 product.

---

## 6. Edge Cases & Boundary Conditions Matrix

| Scenario | Input Condition | Expected Behavior in R2 (Simulation) | Expected Behavior in R3 (Checkout) |
|---|---|---|---|
| **Standard 10% Discount** | `base_price` = 200k, `campaign_pool` = 30k, `percent` = 10% | `allocated` = 20k, `remaining` = 10k, `is_valid` = true, green warning | `deduction` = 20k, `capacity` = 30k -> `$val` = 20k |
| **Overflow Pool Capacity** | `base_price` = 200k, `campaign_pool` = 15k, `percent` = 10% | `allocated` = 20k, `remaining` = 0, `is_valid` = false, red blocker warning | `deduction` = 20k, `capacity` = 15k -> capped at `$val` = 15k |
| **Zero Pool Capacity** | `base_price` = 200k, `marketing_pool` = 0, `percent` = 10% | `allocated` = 20k, `remaining` = 0, `is_valid` = false, red blocker warning | `deduction` = 20k, `capacity` = 0 -> capped at `$val` = 0 |
| **Zero Base Price** | `base_price` = 0, `percent` = 10% | `allocated` = 0, `remaining` = capacity, `is_valid` = true | `deduction` = 0, `$val` = 0 |
| **100% Free Product Voucher**| `base_price` = 200k, `percent` = 100% | `allocated` = 200k. If pool capacity < 200k, flags blocker warning | Capped at pool capacity: `min(200k, capacity)` |
| **Sub-Rupiah Fractional Percent**| `base_price` = 199.999, `percent` = 33.333% | `allocated` = `round(199999 * 0.33333)` = 66.666 | `deduction` = 66.666, integer Rupiah precision |
| **Bundle Item with Effective Pools**| Bundle item with bundle discount absorbed into pools | Uses pre-calculated `effective_pools` as capacity; uses `base_price` for percentage base | Correctly prorated, capped at effective pool capacity |
| **Multi-Quantity Cart Item** | Cart item with `quantity = 3` | N/A (simulation is per variant unit) | Per-item `$val` multiplied by `qty`: `$val * 3` |
| **Locked Promo Pool** | Variant has `locked_promo_pools = ['license_pool']` | If `allocated > 0`, `is_valid` = false, blocker warning | If snapshot has allocation, capped at pool capacity |

---

## 7. Concrete Surgical Fix Specifications

### 7.1 Specification for R2: `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`

**Target File**: `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`  
**Location**: Lines 80-95

#### Before:
```php
            $pools = ['marketing_pool', 'campaign_pool', 'license_pool', 'margin'];

            foreach ($pools as $poolName) {
                $capacity = $priceData[$poolName] ?? 0;
                $config = $variantAlloc[$poolName] ?? ['type' => 'nominal', 'value' => 0];

                if (is_numeric($config)) {
                    $config = ['type' => 'nominal', 'value' => (int) $config];
                }

                $allocated = 0;
                if (($config['type'] ?? 'nominal') === 'percent') {
                    $allocated = (int) round($capacity * (($config['value'] ?? 0) / 100));
                } else {
                    $allocated = (int) ($config['value'] ?? 0);
                }
```

#### After:
```php
            $basePrice = (int) ($priceData['base_price'] ?? 0);
            $pools = ['marketing_pool', 'campaign_pool', 'license_pool', 'margin'];

            foreach ($pools as $poolName) {
                $capacity = $priceData[$poolName] ?? 0;
                $config = $variantAlloc[$poolName] ?? ['type' => 'nominal', 'value' => 0];

                if (is_numeric($config)) {
                    $config = ['type' => 'nominal', 'value' => (int) $config];
                }

                $allocated = 0;
                if (($config['type'] ?? 'nominal') === 'percent') {
                    $percentVal = (float) ($config['value'] ?? 0);
                    $allocated = (int) round($basePrice * ($percentVal / 100));
                } else {
                    $allocated = (int) ($config['value'] ?? 0);
                }
```

---

### 7.2 Specification for R3: `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`

**Target File**: `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`  
**Location**: Lines 75-105

#### Before:
```php
            $effectivePools = is_array($item) ? ($item['effective_pools'] ?? null) : ($item->effective_pools ?? null);

            foreach (['marketing_pool', 'campaign_pool', 'license_pool', 'margin'] as $p) {
                $config = $alloc[$p] ?? 0;
                $val = 0;

                $capacity = 0;
                if ($effectivePools !== null && isset($effectivePools[$p])) {
                    $capacity = (int) $effectivePools[$p];
                } else {
                    $price = ProductPrice::where('product_variant_id', $variantId)
                        ->whereNull('deleted_at')
                        ->latest()
                        ->first();
                    $capacity = $price ? (int) ($price->{$p} ?? 0) : 0;
                }

                if (is_array($config)) {
                    if (($config['type'] ?? 'nominal') === 'percent') {
                        $val = (int) round($capacity * (($config['value'] ?? 0) / 100));
                    } else {
                        $nominalVal = (int) ($config['value'] ?? 0);
                        $val = $effectivePools !== null ? min($nominalVal, $capacity) : $nominalVal;
                    }
                } elseif (is_numeric($config)) {
                    $nominalVal = (int) $config;
                    $val = $effectivePools !== null ? min($nominalVal, $capacity) : $nominalVal;
                }

                $deducted = $val * $qty;
                $breakdown[$p] += $deducted;
                $perItem[$p] = $deducted;
                $itemTotal += $deducted;
            }
```

#### After:
```php
            $effectivePools = is_array($item) ? ($item['effective_pools'] ?? null) : ($item->effective_pools ?? null);

            $basePrice = 0;
            if (is_array($item)) {
                $basePrice = (int) ($item['base_price'] ?? $item['original_price'] ?? 0);
            } elseif (is_object($item)) {
                $basePrice = (int) ($item->base_price ?? $item->original_price ?? 0);
            }

            // Preload ProductPrice once per variant if needed for capacity or base_price resolution
            $price = null;
            if ($effectivePools === null || $basePrice <= 0) {
                $price = ProductPrice::where('product_variant_id', $variantId)
                    ->whereNull('deleted_at')
                    ->latest()
                    ->first();

                if ($basePrice <= 0 && $price) {
                    $basePrice = (int) ($price->base_price ?? 0);
                }
            }

            foreach (['marketing_pool', 'campaign_pool', 'license_pool', 'margin'] as $p) {
                $config = $alloc[$p] ?? 0;
                $val = 0;

                $capacity = 0;
                if ($effectivePools !== null && isset($effectivePools[$p])) {
                    $capacity = (int) $effectivePools[$p];
                } elseif ($price) {
                    if ($p === 'margin' && !isset($price->margin)) {
                        $capacity = max(0, (int) $price->base_price - ((int) $price->marketing_pool + (int) $price->campaign_pool + (int) $price->license_pool));
                    } else {
                        $capacity = (int) ($price->{$p} ?? 0);
                    }
                }

                if (is_array($config)) {
                    if (($config['type'] ?? 'nominal') === 'percent') {
                        $percentVal = (float) ($config['value'] ?? 0);
                        $deduction = (int) round($basePrice * ($percentVal / 100));
                        $val = min($deduction, $capacity);
                    } else {
                        $nominalVal = (int) ($config['value'] ?? 0);
                        $val = $effectivePools !== null ? min($nominalVal, $capacity) : $nominalVal;
                    }
                } elseif (is_numeric($config)) {
                    $nominalVal = (int) $config;
                    $val = $effectivePools !== null ? min($nominalVal, $capacity) : $nominalVal;
                }

                $deducted = $val * $qty;
                $breakdown[$p] += $deducted;
                $perItem[$p] = $deducted;
                $itemTotal += $deducted;
            }
```

---

## 8. Test Suite Impact & Remediations (R4)

The test suites `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php`, `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php`, and `tests/Feature/VoucherSchemeV2/CheckoutPoolDeductionEngineTest.php` currently contain several test methods that were written based on the flawed assumption that `percent` calculated against pool capacity.

Specifically:
1. `ApplyPoolBasedVoucherDeductionActionTest::test_applies_percentage_allocations_against_product_price_capacity()`:
   Expects `50% of 40k = 20k`, which was taking 50% of marketing_pool capacity.
   When percentage is calculated on `base_price` (200k), 50% of 200k is 100k (capped at 40k capacity = 40k). The test assertions will need to reflect the updated business expectation.
2. `VoucherPoolSimulationActionTest::test_simulation_calculates_percentage_allocations_with_proper_rounding()`:
   Expects `50% of 30,000 = 15,000`.
   On a 200k product, 50% is 100k. The test should be updated to test realistic percentages (e.g. 10% on 200k = 20k in campaign_pool, exactly matching the PRD acceptance criteria).
3. `CheckoutPoolDeductionEngineTest`:
   Tests like `test_prime_numbers_and_odd_rupiah_capacities_preserve_sum_invariant` calculated `expectedMarketingPerItem = round(33337 * 0.375)`. They will need to calculate against `base_price` and assert capping at pool capacity.

---

## 9. Conclusion

The architectural changes required for R2 and R3 are remarkably clean, localized, and non-destructive:
- Both files require modification of fewer than 15 contiguous lines of code.
- No database migrations or schema alterations are needed.
- No existing nominal vouchers are impacted.
- Integrations with `PrepareCheckoutAction.php`, `InitializeReferralCommissionAction.php`, and `InitializeFeedbackSessionCommissionAction.php` require zero structural refactoring, as they already read the final computed pool breakdown directly from `PoolDeductionResultDTO`.
