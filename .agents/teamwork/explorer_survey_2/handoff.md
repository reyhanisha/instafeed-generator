# Handoff Report: Frontend UI Voucher Creation & Pool Allocation Survey

**Explorer Role**: Frontend UI Explorer (`teamwork_preview_explorer` / Han Persona)  
**Task ID**: `explorer_survey_2`  
**Handoff Type**: Hard Handoff (Investigation Complete)  
**Target Audience**: Lead Architect (`teamwork_LEAD_aria`), Backend Engineer (`teamwork_BE_joe`), Frontend Engineer (`teamwork_FE_han`), QA (`teamwork_QA_alex`)  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_2`  
**Timestamp**: 2026-10-17T08:10:00Z  

---

## 1. Observation

### 1.1 Inspected Source Code Files and Lines
1. **`resources/views/pages/voucher/partials/_form-scripts.blade.php`**:
   - Lines 39–80: `function applyPoolRowMask(row, unitType)`
     - Lines 46–54: Switches prefix/suffix from `Rp` to `%` on both discount input AND pool inputs when `unitType === 'percent'`.
     - Lines 70–79: Unmasks `.pool-val` inputs and gives them `maxlength="3"` and placeholder `"0-100"`.
   - Lines 110–196: `function updateRowBalance(row)`
     - Lines 111–120: Reads `targetVal` and computes `allocatedSum` as a raw sum of pool inputs.
     - Lines 178–184: Computes `totalDiscountNominal = Math.round(basePrice * (targetVal / 100))`.
     - Lines 189–193: Computes `marginDeducted = unitType === 'percent' ? Math.round(initialMargin * (marginValNum / 100)) : marginValNum;` (assuming `marginValNum` was percent of margin).
   - Lines 218–317: `function allocateWaterfall(row)`
     - Lines 259–278: Nominal mode waterfall (absorbs sequentially through `campaign_pool`, `margin`, `marketing_pool`, `license_pool`).
     - Lines 279–303: Percent mode waterfall:
       ```javascript
       allocCamp = lockedPools.includes('campaign_pool') ? 0 : Math.min(targetVal, 100);
       let rem1 = targetVal - allocCamp;
       allocMargin = Math.min(rem1, 100);
       let rem2 = rem1 - allocMargin;
       allocMkt = lockedPools.includes('marketing_pool') ? 0 : Math.min(rem2, 100);
       let rem3 = rem2 - allocMkt;
       allocLic = rem3;
       ```
       Because `targetVal <= 100`, `allocCamp = targetVal`, leaving `rem1 = 0` for all other pools.
   - Lines 1537–1656: `$('#btn-apply-bulk-discount').on('click')`
     - Lines 1597–1613: Bulk waterfall mode sets `row-total-discount-input` and triggers `allocateWaterfall(row)`.
   - Lines 2062–2197: `function runSimulation()`
     - Debounced Ajax POST to `route('admin.voucher.simulate-pools')`.
     - Sends `allocations[vId][pool] = { type: unitType, value: numVal }`.
   - Lines 2205–2550: `$('#form-voucher').on('submit')`
     - Lines 2230–2260: Validates `allocatedSum !== targetVal`.
     - Lines 2456–2475: Sets `products[rowIdx][discount_type] = unitType`, `products[rowIdx][discount_amount] = cleanDiscount`, and `pool_allocations[vId][pool][type] = unitType`, `pool_allocations[vId][pool][value] = cleanVal`.

2. **`resources/views/pages/voucher/partials/_form-card-products.blade.php`**:
   - Lines 164–176: Bulk discount unit toggle (`name="bulk_discount_unit"`, values `nominal`, `percent`).
   - Lines 191–196: `#bulk_discount_amount`.
   - Lines 234–241: `#bulk_target_pool` (`waterfall`, `campaign_pool`, `margin`, `marketing_pool`, `license_pool`).
   - Lines 246–249: `#btn-apply-bulk-discount`.
   - Line 256: `#dynamic-products-container`.

3. **`resources/views/pages/voucher/partials/_form-templates.blade.php`**:
   - Lines 170–194: Variant pricing baseline ribbon (`.variant-base-price`, `.variant-margin`, `.variant-max-discount`).
   - Lines 208–222: Variant row unit radio group (`name="products[__INDEX__][pool_unit]"`).
   - Lines 228–233: `.row-total-discount-input` (`name="products[__INDEX__][discount_amount]"`).
   - Lines 294–304: Live outcome preview (`.row-customer-price`, `.row-remaining-margin`).
   - Lines 324–446: Advanced 4-pool accordion (`.row-target-discount-label`, `.row-allocated-sum`, `.btn-waterfall`, 4 pool input cards).

4. **`app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`**:
   - Lines 90–94:
     ```php
     if (($config['type'] ?? 'nominal') === 'percent') {
         $allocated = (int) round($capacity * (($config['value'] ?? 0) / 100));
     } else {
         $allocated = (int) ($config['value'] ?? 0);
     }
     ```
     Calculates percentage against `$capacity` instead of `base_price`!

5. **`app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`**:
   - Lines 93–94:
     ```php
     if (($config['type'] ?? 'nominal') === 'percent') {
         $val = (int) round($capacity * (($config['value'] ?? 0) / 100));
     }
     ```
     Also calculates percentage against `$capacity` instead of `base_price`!

---

## 2. Logic Chain

1. **Premise 1**: When user inputs a 10% voucher on a product with `base_price = 200,000`, the real customer discount is $200,000 \times 10\% = 20,000$.
2. **Premise 2**: In `_form-scripts.blade.php:285`, `allocateWaterfall` sets `allocCamp = Math.min(10, 100) = 10`. It puts `10` into the `campaign_pool` field and `0` into `margin`.
3. **Premise 3**: When submitted or simulated, `{ type: 'percent', value: 10 }` is passed to the backend for `campaign_pool`.
4. **Premise 4**: In `VoucherPoolSimulationAction.php:91` and `ApplyPoolBasedVoucherDeductionAction.php:94`, the backend computes `round(capacity * 10 / 100)`. If campaign pool capacity is `30,000`, the resulting discount is `3,000` (10% of campaign pool) instead of `20,000`!
5. **Premise 5**: Because `allocCamp` absorbed `Math.min(targetVal, 100)`, whenever `targetVal <= 100`, the remaining discount for the waterfall (`rem1`) was zero. Platform margin was never touched, even if the discount exceeded campaign pool capacity.
6. **Inference**: To satisfy Acceptance Criteria R1:
   - On the client side, `allocateWaterfall` must first compute $\text{totalDiscountNominal} = \text{round}(\text{base\_price} \times \text{percent} / 100)$.
   - Sequential absorption must cascade this nominal discount through `campaign_pool` (up to `campCap`), then `margin` (up to `marginCap`), then `marketing_pool`, then `license_pool`.
   - The pool inputs in the manual accordion should represent the nominal Rupiah absorbed by each pool, formatted with dot separators.
   - Live outcome calculations (`customerPrice` and `remainingMargin`) must use the nominal absorbed margin and nominal total discount.
   - Submit validation must verify that the sum of pool nominals equals `totalDiscountNominal`.
   - Form submit must serialize `products[i][discount_type] = 'percent'` and `products[i][discount_amount] = percent`, while freezing the nominal amounts in `pool_allocations`.

---

## 3. Caveats

1. **Non-Integer Percentages**: If pool allocations were expressed in percentage instead of nominal, non-round product prices (e.g. Rp 175.000 with Rp 30.000 capacity) produce irrational fractional percentages (17.1428%) that cannot fit in an integer `%` input. Retaining nominal Rupiah inputs in the 4-pool accordion completely resolves this caveat without loss of precision.
2. **Locked Promo Pools**: If a product has `locked_promo_pools` (e.g. `['license_pool']` or `['campaign_pool', 'license_pool']`), the waterfall must respect the lock and skip that pool, directing the overflow to the next allowable pool.
3. **Backend Alignment**: For complete end-to-end functionality, Backend Engineer (`teamwork_BE_joe`) must implement R2 (`VoucherPoolSimulationAction`) and R3 (`ApplyPoolBasedVoucherDeductionAction`) so that when `{ type: 'percent' }` is passed in tests or API calls, it multiplies by `base_price` and caps at `capacity`.

---

## 4. Conclusion

The root cause of the percentage voucher calculation bug is fully isolated to `allocateWaterfall` and unit masking in `_form-scripts.blade.php` (client-side) and `VoucherPoolSimulationAction.php:91` (backend).

### Actionable Blueprint for R1:
1. In `_form-scripts.blade.php`:
   - Refactor `allocateWaterfall(row)` to calculate `totalDiscountNominal = round(basePrice * targetVal / 100)` when `unitType === 'percent'`, and sequentially absorb this nominal amount across `campaign_pool` $\to$ `margin` $\to$ `marketing_pool` $\to$ `license_pool`.
   - Update `updateRowBalance(row)` to compare `allocatedSum` (sum of pool nominals) against `totalDiscountNominal`, and accurately compute `customerPrice` and `remainingMargin`.
   - Update `applyPoolRowMask(row, unitType)` to keep pool input masks as nominal Rupiah (`"000.000.000.000"` with prefix `Rp`) so that admins can easily compare allocations against the Rupiah capacity badges.
   - Update `#btn-apply-bulk-discount` to compute `targetNominal` per variant when in percent mode.
   - Update form submit handler pre-validation and serialization to sync `products[*][discount_type] = 'percent'`, `products[*][discount_amount] = targetVal`, and `pool_allocations` with exact nominal pool values.

---

## 5. Verification Method

### 5.1 Manual UI Verification Steps
1. Navigate to admin voucher form: `http://localhost:8000/admin/voucher/create`.
2. Add a product (e.g. product with `base_price = Rp 200.000`, `campaign_pool = Rp 30.000`, `margin = Rp 40.000`).
3. Select unit `% (Persen)`.
4. Enter `10%`:
   - Expected: `row-customer-price` displays `Rp 180.000`.
   - Expected: `Campaign Pool` displays `Rp 20.000` (absorbed from campaign pool).
   - Expected: `Margin Platform` displays `Rp 0`.
   - Expected: `Sisa Laba Toko` displays `Rp 40.000`.
   - Expected: Status badge displays `Alokasi Pas`.
5. Enter `20%`:
   - Expected: `row-customer-price` displays `Rp 160.000`.
   - Expected: `Campaign Pool` displays `Rp 30.000` (capped at capacity).
   - Expected: `Margin Platform` displays `Rp 10.000` (absorbed from margin).
   - Expected: `Sisa Laba Toko` displays `Rp 30.000`.
   - Expected: Status badge displays `Alokasi Pas`.
6. Click submit: Form submits successfully without balance mismatch warning.

### 5.2 Automated Test Verification Commands
Run without wiping or refreshing database:
```powershell
php artisan test --filter=VoucherPoolSimulationTest
php artisan test --filter=ApplyPoolBasedVoucherDeductionActionTest
php artisan test --filter=BundlingPoolWaterfallAbsorptionTest
```
All scoped tests must pass 100% green without regressions.
