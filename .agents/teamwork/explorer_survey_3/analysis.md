# Comprehensive Analysis: Voucher Percentage Discount Calculation & Pool Deduction Test Infrastructure (R4)

**Explorer**: `teamwork_preview_explorer` (QA & Test Suite Explorer)  
**Date**: 2026-10-17  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_3`  
**Reference Document**: `.agents/teamwork/ORIGINAL_REQUEST.md` (`## 2026-10-17T07:48:04Z`)

---

## 1. Executive Summary

This investigation examines the existing automated test suites, testing infrastructure, and mathematical assertions surrounding percentage-based voucher discounts and pool deductions in the `tm-web` platform.

Under the initial Milestone M2 implementation of Voucher Scheme V.2, percentage voucher calculations in both the backend simulation (`VoucherPoolSimulationAction.php`) and checkout deduction engine (`ApplyPoolBasedVoucherDeductionAction.php`) calculated percentages against the **individual pool capacity** (`$capacity`):
$$\text{Allocated}_{\text{legacy}} = \text{round}\left(\text{capacity} \times \frac{\text{percent}}{100}\right)$$

This caused an unintended business defect: setting a 10% voucher on a product with `base_price = Rp 200.000` and `campaign_pool = Rp 30.000` yielded only **Rp 3.000** discount (10% of Rp 30.000), instead of the expected **Rp 20.000** discount (10% of Rp 200.000).

The new authoritative user requirement (`2026-10-17T07:48:04Z`) mandates that percentage discounts must be computed against `base_price`:
$$\text{Total Diskon} = \text{round}\left(\text{base\_price} \times \frac{\text{persentase}}{100}\right)$$
and then distributed into financial pools via **Waterfall mode** (`campaign_pool` $\to$ `margin` $\to$ `marketing_pool` $\to$ `license_pool`) or **Manual mode** with total-matching validation.

In addition, our automated test inspection surfaced an active bug in `ApplyPoolBasedVoucherDeductionAction.php` where the missing key `'transaction_fee_pool' => 0` in `$poolDeductionBreakdown` causes `PrepareCheckoutPoolDeductionTest` line 144 to fail with `Undefined array key "transaction_fee_pool"`.

---

## 2. Inventory of Existing Test Suites & Testing Infrastructure

### 2.1 Test File Inventory

| Test File Path | Type | Tests / Assertions | Database Trait | Scope / Focus |
|---|---|---|---|---|
| `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php` | Unit | 10 tests / 65 assertions | None (In-memory arrays) | Unit testing for `VoucherPoolSimulationAction`: nominal & percent allocations, warning severity scales, commission impact. |
| `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php` | Unit | 8 tests / 46 assertions | `DatabaseTransactions` | Unit testing for `ApplyPoolBasedVoucherDeductionAction`: cart scaling, percentage against capacity (legacy), DTO ArrayAccess. |
| `tests/Feature/Admin/VoucherPoolSimulationTest.php` | Feature | 10 tests / 110 assertions | `DatabaseTransactions` | API & Web endpoints (`/api/admin/vouchers/simulate-pools`), admin authentication, datatables, affiliate lifecycle. |
| `tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php` | Feature | 7 tests / 39 assertions | `DatabaseTransactions` | Checkout flow (`PrepareCheckoutAction`), `VoucherRedemption` breakdown persistence, referral & session commission deductions. |
| `tests/Feature/VoucherSchemeV2/VoucherSimulationEngineTest.php` | Feature | 22 tests / 106 assertions | None (Pure oracle / action) | Simulation engine stress tests: 0 capacity, 100% allocations, rounding, fractional percent, sub-rupiah boundaries. |
| `tests/Feature/VoucherSchemeV2/CheckoutPoolDeductionEngineTest.php` | Feature | 35 tests / 180 assertions | `DatabaseTransactions` | Checkout deduction stress tests: 0 capacity, 100% allocations, fractional percent, extreme quantities. |
| `tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php` | Feature | 24 tests / 115 assertions | `DatabaseTransactions` | M1/M2/M3 core feature coverage (F01–F24). |
| `tests/Feature/VoucherSchemeV2/Tier2BoundaryCornerCasesTest.php` | Feature | 30 tests / 140 assertions | `DatabaseTransactions` | Boundary conditions (B01–B30) for pools, match conditions, affiliate collisions. |
| `tests/Feature/VoucherSchemeV2/Tier3CrossFeatureCombinationsTest.php` | Feature | 16 tests / 85 assertions | `DatabaseTransactions` | End-to-end integration across simulation, creation, and checkout. |
| `tests/Feature/VoucherSchemeV2/Tier4RealWorldWorkloadsTest.php` | Feature | 8 tests / 45 assertions | `DatabaseTransactions` | High volume workloads, multi-item carts, bulk redemptions. |
| `tests/Feature/Commerce/ChallengerPoolEconomicsStressTest.php` | Feature | 15 tests / 78 assertions | `DatabaseTransactions` | Empirical stress testing: attribution guard, bundle prorating, practitioner fee floor. |
| `tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php` | Feature | 12 tests / 60 assertions | `DatabaseTransactions` | Practitioner locking, auto-selection, validation rejection. |

### 2.2 Test Execution Commands & Environment

1. **Test Runner**:
   ```powershell
   php artisan test --filter=<TestClassName>
   # or targeted directory:
   php artisan test tests/Feature/VoucherSchemeV2
   ```

2. **Database Isolation & Safety**:
   - `phpunit.xml` configures standard application testing environment:
     ```xml
     <env name="APP_ENV" value="testing"/>
     <env name="BCRYPT_ROUNDS" value="4"/>
     <env name="CACHE_DRIVER" value="array"/>
     <env name="QUEUE_CONNECTION" value="sync"/>
     <env name="SESSION_DRIVER" value="array"/>
     ```
   - In-memory SQLite (`:memory:`) is commented out; tests connect to the configured development database (`tm-web`).
   - **Crucial Safety Rule**: Feature tests utilize `Illuminate\Foundation\Testing\DatabaseTransactions`. All created rows (vouchers, redemptions, transactions, product prices) are enclosed in database transactions and cleanly rolled back.
   - **Zero Destructive Operations**: `migrate:fresh`, `migrate:reset`, `db:wipe`, and table truncation are **strictly prohibited**.

3. **Baseline Test Execution Results**:
   - `php artisan test --filter=VoucherPoolSimulationActionTest`: **10 passed** (8.11s)
   - `php artisan test --filter=ApplyPoolBasedVoucherDeductionActionTest`: **8 passed** (4.65s)
   - `php artisan test --filter=VoucherPoolSimulationTest`: **10 passed** (10.69s)
   - `php artisan test tests/Feature/VoucherSchemeV2`: **235 passed** (116.59s)
   - `php artisan test --filter=PrepareCheckoutPoolDeductionTest`: **6 passed, 1 failed** (5.60s)
     - Failure at line 144: `Undefined array key "transaction_fee_pool"`.

---

## 3. Deep-Dive: Current Percentage Voucher Assertions & Implementation

### 3.1 `VoucherPoolSimulationAction.php` (Lines 89–95)

**Current Implementation**:
```php
$allocated = 0;
if (($config['type'] ?? 'nominal') === 'percent') {
    $allocated = (int) round($capacity * (($config['value'] ?? 0) / 100));
} else {
    $allocated = (int) ($config['value'] ?? 0);
}
```

**Observation**:
- The percentage `$config['value']` is multiplied directly by `$capacity` (`$priceData[$poolName]`).
- If `campaign_pool = 30000` and `$config['value'] = 50`, `$allocated = round(30000 * 0.50) = 15000`.
- It completely ignores `base_price` (which is `200000`).

**Assertion in `VoucherPoolSimulationActionTest.php` (Lines 78–96)**:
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
    $result = $results['var-101'];

    $this->assertTrue($result['is_valid']);
    // 50% of 30,000 = 15,000
    $this->assertSame(15000, $result['pool_breakdown']['campaign_pool']['allocated']);
    // round(30,000 * 0.33333) = 10,000
    $this->assertSame(10000, $result['pool_breakdown']['marketing_pool']['allocated']);
    $this->assertSame(25000, $result['total_discount']);
}
```

### 3.2 `ApplyPoolBasedVoucherDeductionAction.php` (Lines 81–98)

**Current Implementation**:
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

**Observation**:
- Again, multiplies `$capacity` by percentage.
- Does not check `base_price`.
- Missing key in `$breakdown`:
  ```php
  $breakdown = [
      'marketing_pool' => 0,
      'campaign_pool' => 0,
      'license_pool' => 0,
      'margin' => 0,
  ];
  ```
  It lacks `'transaction_fee_pool' => 0`. Because `PoolDeductionResultDTO` expects `transaction_fee_pool_deducted` and callers expect `transaction_fee_pool` in the breakdown array, `PrepareCheckoutPoolDeductionTest` fails.

**Assertion in `ApplyPoolBasedVoucherDeductionActionTest.php` (Lines 106–146)**:
```php
public function test_applies_percentage_allocations_against_product_price_capacity(): void
{
    // base_price = 200,000; marketing = 40,000; campaign = 20,000; license = 80,000; margin = 60,000
    $snapshot = [
        $variantId => [
            'marketing_pool'       => ['type' => 'percent', 'value' => 50],  // 50% of 40k = 20k
            'campaign_pool'        => ['type' => 'nominal', 'value' => 10000],
            'license_pool'         => ['type' => 'percent', 'value' => 25],  // 25% of 80k = 20k
            'margin'               => ['type' => 'percent', 'value' => 10],  // margin = 60k -> 10% = 6k
        ],
    ];

    $result = $this->action->execute($cartItems, $snapshot);

    $this->assertSame(20000, $result->marketingPoolDeducted);
    $this->assertSame(10000, $result->campaignPoolDeducted);
    $this->assertSame(20000, $result->licensePoolDeducted);
    $this->assertSame(6000, $result->marginDeducted);
    $this->assertSame(56000, $result->totalDeducted);
}
```

### 3.3 `VoucherSimulationEngineTest.php`

Contains tests:
- `test_exact_100_percent_allocation_on_single_pool_exhausts_capacity_completely` (line 187)
- `test_exact_100_percent_allocation_on_all_pools_reaches_full_base_price` (line 221)
- `test_101_percent_allocation_triggers_red_blocker` (line 262)
- `test_fractional_percentage_recurring_decimals_rounds_half_up` (line 348)
- `test_sub_rupiah_boundary_rounding_on_odd_capacities` (line 375)
- `test_micro_percentage_rounding` (line 400)
- `test_percentage_overflow_just_above_100_rounds_up_and_triggers_blocker` (line 420)

In all these tests, the test input structure passed allocations like:
`'campaign_pool' => ['type' => 'percent', 'value' => 100]`
and expected that value to represent 100% of that pool's capacity.

---

## 4. Architectural & Mathematical Impact of Switching Percentage from `$capacity` to `base_price`

### 4.1 Comparison of Calculation Logic

| Aspect | Legacy Formula (M2) | New Formula (R1, R2, R3) |
|---|---|---|
| **Diskon Persentase Total** | Tidak ada perhitungan diskon total dari harga produk; diskon total adalah jumlahan parsial persentase kapasitas pool. | $\text{Total Diskon} = \text{round}\left(\text{base\_price} \times \frac{\text{persentase}}{100}\right)$ |
| **Contoh 10% pd Rp 200.000** | $10\% \times \text{Rp } 30.000 = \text{Rp } 3.000$ | $10\% \times \text{Rp } 200.000 = \text{Rp } 20.000$ |
| **Waterfall Distribution** | Tidak ada waterfall otomatis dari persentase; user harus mengisi persentase tiap pool secara manual. | Otomatis menyerap nominal Rp 20.000:<br>1. `campaign_pool` menyerap hingga batas kapasitasnya (Rp 20.000 diserap penuh).<br>2. Sisa (jika ada) ke `margin`.<br>3. Sisa ke `marketing_pool`.<br>4. Sisa ke `license_pool`. |
| **Backend Simulation (`VoucherPoolSimulationAction`)** | `$allocated = round($capacity * $pct)` | `$allocated = round($basePrice * $pct)` |
| **Capacity Constraint** | `$allocated > $capacity \implies \text{Blocker}` | `$allocated > $capacity \implies \text{Blocker}` |
| **Checkout Deduction (`ApplyPoolBasedVoucherDeductionAction`)** | `$val = round($capacity * $pct)` | $\text{deduction} = \text{round}(\text{basePrice} \times \text{value}/100)$<br>$val = \min(\text{deduction}, \text{capacity})$ |

### 4.2 Impact on Existing Tests

1. **`VoucherPoolSimulationActionTest.php`**:
   - `test_simulation_calculates_percentage_allocations_with_proper_rounding`:
     Input currently has `campaign_pool` with `value: 50` on `base_price = 200000`, `campaign_pool capacity = 30000`.
     Under the new logic, $50\% \times 200.000 = 100.000$, which exceeds $30.000$ capacity! This test would fail because it would trigger a red blocker warning (`100000 > 30000`).
     **Action Required**:
     Update this test fixture to valid percentages (e.g. 10% on `base_price = 200000` = 20,000, which is within the 30,000 capacity). Add dedicated test cases for R4 testing 10% on Rp 200.000.

2. **`ApplyPoolBasedVoucherDeductionActionTest.php`**:
   - `test_applies_percentage_allocations_against_product_price_capacity`:
     Currently tests 50% of marketing pool (40k) = 20k.
     Under the new logic, $50\% \times 200.000 = 100.000$, capped at capacity $40.000 = 40.000$.
     **Action Required**:
     Update the test assertions to reflect base_price calculation with capacity capping:
     $$\text{deduction} = \min(\text{round}(\text{base\_price} \times \text{percent} / 100), \text{capacity})$$
     And add `'transaction_fee_pool' => 0` to `$breakdown`.

3. **`VoucherSimulationEngineTest.php`**:
   - In tests where single pool percent is 100% or more, if `base_price` is larger than the pool capacity, multiplying 100% by `base_price` will exceed capacity and trigger red blocker.
   - For tests where `base_price == pool_capacity` (e.g. 100,000 base_price and 100,000 pool), the calculation produces the exact same result!
   - In `test_exact_100_percent_allocation_on_single_pool_exhausts_capacity_completely`:
     Price data had `base_price = 200000`, `campaign_pool = 30000`.
     If 100% is multiplied by base_price (200k), allocated = 200k > 30k (fails).
     To test 100% exhaustion on a single pool under base_price semantics, either `base_price == campaign_pool` or percentage is set to the exact pool proportion ($30.000 / 200.000 = 15\%$).

4. **`CheckoutPoolDeductionEngineTest.php`**:
   - Tests testing `min(deduction, capacity)` will now naturally assert that percentage applies to base_price and caps at pool capacity.

---

## 5. Comprehensive Test Plan & Concrete Test Matrices for R4

### 5.1 Test Plan Overview

To fully verify R4 and guarantee 100% green tests without regression:
1. Update existing unit tests (`VoucherPoolSimulationActionTest`, `ApplyPoolBasedVoucherDeductionActionTest`) to align with `base_price` percentage calculations and cap semantics.
2. Add comprehensive new test cases in `VoucherPoolSimulationTest.php` and `PrepareCheckoutPoolDeductionTest.php` covering:
   - Acceptance Criteria case: 10% voucher on Rp 200.000 product with Rp 30.000 campaign pool = Rp 20.000 deduction absorbed by campaign pool.
   - Waterfall spillover: 25% voucher on Rp 200.000 = Rp 50.000 deduction $\to$ Rp 30.000 absorbed by campaign pool, Rp 20.000 absorbed by margin.
   - Multi-pool waterfall spillover to marketing pool and commission reduction.
   - Manual pool distribution matching total calculated percent discount.
   - Checkout deduction in `PrepareCheckoutAction` using percentage voucher.
   - Fix the missing `transaction_fee_pool` key in `ApplyPoolBasedVoucherDeductionAction.php` so all checkout tests pass cleanly.

---

### 5.2 Concrete Test Scenarios & Fixtures Matrix

#### Scenario S1: Authoritative Acceptance Criteria (10% on Rp 200.000 with Rp 30.000 Campaign Pool)
- **Target Component**: `VoucherPoolSimulationAction` & `ApplyPoolBasedVoucherDeductionAction`
- **Product Price Fixture**:
  - `base_price`: 200.000
  - `campaign_pool`: 30.000
  - `marketing_pool`: 30.000
  - `license_pool`: 100.000
  - `margin`: 40.000
- **Allocation Snapshot**:
  - `campaign_pool`: `['type' => 'percent', 'value' => 10]`
- **Calculations**:
  $$\text{Deduction} = \text{round}(200.000 \times 10 / 100) = 20.000$$
  $$\text{Capacity} = 30.000 \implies 20.000 \le 30.000 \quad (\text{Valid})$$
- **Expected Assertions**:
  - `total_discount`: 20.000 (NOT 3.000!)
  - `pool_breakdown.campaign_pool.allocated`: 20.000
  - `pool_breakdown.campaign_pool.remaining`: 10.000 (30.000 - 20.000)
  - `pool_breakdown.campaign_pool.available`: 30.000
  - `pool_breakdown.marketing_pool.allocated`: 0
  - `pool_breakdown.license_pool.allocated`: 0
  - `pool_breakdown.margin.allocated`: 0
  - `is_valid`: `true`
  - Warning severity: `green` ("Alokasi normal dari Campaign Pool.")

#### Scenario S2: Waterfall Spillover to Margin (25% on Rp 200.000)
- **Target Component**: Waterfall distribution in UI/Action & `ApplyPoolBasedVoucherDeductionAction`
- **Product Price Fixture**:
  - `base_price`: 200.000
  - `campaign_pool`: 30.000
  - `margin`: 40.000
  - `marketing_pool`: 30.000
  - `license_pool`: 100.000
- **Input**: 25% discount on variant
- **Calculations**:
  $$\text{Total Diskon} = \text{round}(200.000 \times 25 / 100) = 50.000$$
  1. `campaign_pool` absorbs up to capacity: $30.000$ (remaining capacity: 0).
  2. Remaining discount: $50.000 - 30.000 = 20.000$.
  3. `margin` absorbs: $20.000$ (remaining margin: $40.000 - 20.000 = 20.000$).
- **Allocations Generated**:
  - `campaign_pool`: 30.000 (nominal)
  - `margin`: 20.000 (nominal)
- **Expected Assertions**:
  - `total_discount`: 50.000
  - `pool_breakdown.campaign_pool.allocated`: 30.000
  - `pool_breakdown.campaign_pool.remaining`: 0
  - `pool_breakdown.margin.allocated`: 20.000
  - `pool_breakdown.margin.remaining`: 20.000
  - `is_valid`: `true`
  - Warning severity: `amber` (Level: `medium`, "Margin platform berkurang sebesar Rp 20.000.")

#### Scenario S3: Waterfall Spillover to Marketing Pool (35% on Rp 200.000)
- **Target Component**: Simulation, Waterfall & Referral Commission Impact
- **Product Price Fixture**:
  - `base_price`: 200.000
  - `campaign_pool`: 20.000
  - `margin`: 30.000
  - `marketing_pool`: 30.000
  - `license_pool`: 120.000
- **Input**: 35% discount = $\text{round}(200.000 \times 35 / 100) = 70.000$
- **Waterfall Absorption**:
  1. `campaign_pool` absorbs $20.000$ (exhausted).
  2. `margin` absorbs $30.000$ (exhausted).
  3. `marketing_pool` absorbs $20.000$ (remaining $30.000 - 20.000 = 10.000$).
- **Expected Assertions**:
  - `total_discount`: 70.000
  - `pool_breakdown.marketing_pool.allocated`: 20.000
  - `commission_impact.referral.before`: 30.000
  - `commission_impact.referral.deducted`: 20.000
  - `commission_impact.referral.after`: 10.000
  - `commission_impact.referral.delta`: -20.000
  - Warning severity: `blue` ("Marketing Pool terpotong Rp 20000. Komisi affiliator akan berkurang.") and `amber` for margin.

#### Scenario S4: Capacity Ceiling Cap at Checkout (`min(deduction, capacity)`)
- **Target Component**: `ApplyPoolBasedVoucherDeductionAction`
- **Product Price Fixture**:
  - `base_price`: 200.000
  - `campaign_pool`: 20.000
- **Snapshot**:
  - `campaign_pool`: `['type' => 'percent', 'value' => 20]` (20% of 200.000 = 40.000)
- **Calculations**:
  $$\text{Deduction} = \min(40.000, 20.000) = 20.000$$
- **Expected Assertions**:
  - `campaignPoolDeducted`: 20.000 (strictly capped at pool capacity)
  - `totalDeducted`: 20.000

#### Scenario S5: Multi-Item Cart Scaling with Percentage Voucher
- **Target Component**: `ApplyPoolBasedVoucherDeductionAction`
- **Cart**: Variant A (qty: 3), `base_price` = 200.000, 10% voucher
- **Calculations**:
  - Single item discount = $\text{round}(200.000 \times 0.10) = 20.000$
  - Multi-item discount = $20.000 \times 3 = 60.000$
- **Expected Assertions**:
  - `totalDeducted`: 60.000
  - `itemBreakdowns[varA].total`: 60.000

#### Scenario S6: Sub-Rupiah Fractional Rounding (Recurring Decimals)
- **Target Component**: Precision rounding in simulation and checkout
- **Product Price Fixture**:
  - `base_price`: 150.000
  - `campaign_pool`: 50.000
- **Input**: 33.333% discount
- **Calculations**:
  $$150.000 \times \frac{33.333}{100} = 49.999.5 \xrightarrow{\text{round}} 50.000$$
- **Expected Assertions**:
  - `total_discount`: 50.000
  - `campaign_pool.allocated`: 50.000
  - `campaign_pool.remaining`: 0

#### Scenario S7: Full Checkout Flow with Percentage Voucher via `PrepareCheckoutAction`
- **Target Component**: `PrepareCheckoutAction` integration test
- **Flow**:
  1. Create voucher with 10% allocation on variant.
  2. Front user applies voucher in session (`TM-voucher-co`).
  3. Execute `PrepareCheckoutAction`.
  4. Assert `Transaction.total` is reduced by exactly Rp 20.000.
  5. Assert `VoucherRedemption` has `amount = 20000`.
  6. Assert `pool_deduction_breakdown` contains:
     `{'marketing_pool': 0, 'campaign_pool': 20000, 'license_pool': 0, 'transaction_fee_pool': 0, 'margin': 0}`.

---

## 6. Implementation Guidance for Backend & Frontend Workers

### 6.1 Backend Action Adjustments

1. **`App\Domain\Voucher\Actions\VoucherPoolSimulationAction.php`**:
   - In loop over `$pools`:
     ```php
     $basePrice = $priceData['base_price'] ?? 200000;
     if (($config['type'] ?? 'nominal') === 'percent') {
         $allocated = (int) round($basePrice * (($config['value'] ?? 0) / 100));
     } else {
         $allocated = (int) ($config['value'] ?? 0);
     }
     ```
   - Ensure remaining capacity and blockers are evaluated against `$capacity`.

2. **`App\Domain\Commerce\Actions\ApplyPoolBasedVoucherDeductionAction.php`**:
   - Include `'transaction_fee_pool' => 0` in `$breakdown`:
     ```php
     $breakdown = [
         'marketing_pool' => 0,
         'campaign_pool' => 0,
         'license_pool' => 0,
         'transaction_fee_pool' => 0,
         'margin' => 0,
     ];
     ```
   - In percent evaluation:
     ```php
     $basePrice = 0;
     if ($effectivePools !== null && isset($effectivePools['base_price'])) {
         $basePrice = (int) $effectivePools['base_price'];
     } else {
         $price = ProductPrice::where('product_variant_id', $variantId)
             ->whereNull('deleted_at')
             ->latest()
             ->first();
         $basePrice = $price ? (int) $price->base_price : 0;
     }

     if (is_array($config)) {
         if (($config['type'] ?? 'nominal') === 'percent') {
             $rawDeduction = (int) round($basePrice * (($config['value'] ?? 0) / 100));
             $val = min($rawDeduction, $capacity);
         } else {
             $nominalVal = (int) ($config['value'] ?? 0);
             $val = $effectivePools !== null ? min($nominalVal, $capacity) : $nominalVal;
         }
     }
     ```

3. **`resources/views/pages/voucher/partials/_form-scripts.blade.php`**:
   - When unit is `percent`:
     $$\text{Target Nominal} = \text{Math.round}(\text{basePrice} \times (\text{targetPct} / 100))$$
   - In Waterfall distribution: distribute the target nominal across pools (`campaign_pool` $\to$ `margin` $\to$ `marketing_pool` $\to$ `license_pool`).
   - Sync the form inputs so the values sent to backend are accurate.

---

## 7. Non-Destructive Integrity Summary

All tests surveyed in this report use `Illuminate\Foundation\Testing\DatabaseTransactions`.
- Running `php artisan test --filter=...` performs all operations inside database transaction savepoints that are automatically rolled back.
- No existing production or development data in `products`, `product_prices`, `users`, `vouchers`, or `transactions` is dropped, altered, or truncated.
- The environment remains 100% non-destructive and intact.
