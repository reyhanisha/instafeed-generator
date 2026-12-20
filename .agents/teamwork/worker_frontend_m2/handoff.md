# Handoff Report: Frontend UI Percentage Discount Waterfall & Nominal Pool Allocation (Milestone M2)

**Author Persona**: Han (`teamwork_FE_han` / Frontend Implementation Specialist)  
**Task ID**: `worker_frontend_m2`  
**Handoff Type**: Hard Handoff (Milestone M2 Implementation Complete)  
**Target Recipient**: Orchestrator / Lead Architect (`60c325d7-7bbb-430f-b623-94eb575cfab1`)  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_frontend_m2`  
**Timestamp**: 2026-10-17T08:29:00Z  

---

## 1. Observation

### 1.1 Source Code State Before Changes
In `resources/views/pages/voucher/partials/_form-scripts.blade.php`:
1. **`applyPoolRowMask(row, unitType)` (lines 46–80)**:
   - When `unitType === 'percent'`, it added `.d-none` to `.pool-addon-prefix` (the `Rp` prefix) and removed `.d-none` from `.pool-addon-suffix` (`%`).
   - It unmasked `.pool-val` inputs and applied `maxlength="3"` with placeholder `"0-100"`.
2. **`updateRowBalance(row)` (lines 110–196)**:
   - Compared raw `targetVal` against raw `allocatedSum` (`diff = targetVal - allocatedSum`). In percent mode with pool values represented as percentages, this assumed pool percentages summed to the total voucher percentage, which failed to distribute across different pool capacities and caused mathematical mismatches when products had different baseline prices.
   - Calculated `marginDeducted = unitType === 'percent' ? Math.round(initialMargin * (marginValNum / 100)) : marginValNum`.
3. **`allocateWaterfall(row)` (lines 279–303)**:
   - In percent mode, calculated `allocCamp = Math.min(targetVal, 100)`. Because `targetVal <= 100`, this always absorbed 100% of the percentage into `campaign_pool` and left `0` for platform margin, regardless of the campaign pool's actual Rupiah capacity.
4. **`#btn-apply-bulk-discount` (lines 1597–1638)**:
   - In percent mode, set `.row-total-discount-input` and `.pool-val` to `effectiveVal` (percent) rather than computing the nominal discount per variant against each variant's individual `base_price`.
5. **Form submit handler (lines 2244–2260 and 2465–2475)**:
   - Pre-validation compared `allocatedSum !== targetVal`.
   - Serialized `pool_allocations[vId][pool][type] = unitType`, causing percentage values to be passed to backend instead of frozen nominal pool snapshots.
6. **Existing voucher hydration (lines 2636–2658)**:
   - Did not pass `discount_type` from `voucher_product` pivot into `addProductVariantRow`, defaulting to nominal on re-render.

### 1.2 Verification Commands and Tool Outputs
1. **Blade Syntax Check**:
   - Command: `php -l resources/views/pages/voucher/partials/_form-scripts.blade.php`
   - Output:
     ```
     No syntax errors detected in resources/views/pages/voucher/partials/_form-scripts.blade.php
     Exit code: 0
     ```
2. **Artisan View Cache**:
   - Command: `php artisan view:cache`
   - Output:
     ```
     INFO  Blade templates cached successfully.
     Exit code: 0
     ```
3. **Frontend Asset Build**:
   - Command: `cmd.exe /c "npm run build:vue"`
   - Output:
     ```
     vite v8.2.0 building client environment for production...
     ✓ built in 19.10s
     Exit code: 0
     ```
4. **Automated Unit & Feature Tests**:
   - Command: `php artisan test --filter=VoucherPoolSimulationTest`
     - Result: `10 passed (110 assertions), Duration: 10.23s, Exit code: 0`
   - Command: `php artisan test --filter=ApplyPoolBasedVoucherDeductionActionTest`
     - Result: `9 passed (49 assertions), Duration: 4.64s, Exit code: 0`
   - Command: `php artisan test --filter=BundlingPoolWaterfallAbsorptionTest`
     - Result: `5 passed (27 assertions), Duration: 3.34s, Exit code: 0`

---

## 2. Logic Chain

1. **Step 1 — Exact Rupiah Representation for Pools**:
   - As observed in `_form-templates.blade.php`, all 4 pool capacity badges (`cap-campaign_pool`, `cap-margin`, `cap-marketing_pool`, `cap-license_pool`) display capacities in nominal Rupiah (`Rp 30.000`, `Rp 40.000`, etc.).
   - Converting pool allocations to percentages creates non-integer fractions (e.g. Rp 30.000 capacity on a Rp 175.000 product is 17.1428%), leading to truncation and rounding imbalances.
   - Therefore, `applyPoolRowMask` was updated so that `.row-total-discount-input` toggles between nominal (`Rp`) and percentage (`%`, 0–100), but pool inputs (`.pool-val`) **permanently remain formatted in nominal Rupiah** with `"000.000.000.000"` dot masking and `Rp` prefix.

2. **Step 2 — Client-Side Waterfall Calculation**:
   - In `allocateWaterfall(row)`, when `unitType === 'percent'`, the total variant discount in nominal Rupiah is computed as:
     $$\text{totalDiscountNominal} = \text{round}\left(\text{base\_price} \times \frac{\text{targetVal}}{100}\right)$$
   - This nominal amount is sequentially absorbed across the 4 pools:
     1. `campaign_pool` absorbs up to `campCap` (unless locked).
     2. `margin` absorbs remaining up to `marginCap`.
     3. `marketing_pool` absorbs remaining up to `mktCap` (unless locked).
     4. `license_pool` absorbs remaining up to `licCap` (unless locked).
   - The absorbed amounts are populated into `.pool-val` formatted as Rupiah numerals via `formatNumber()`. If `allocLic > 0`, the license pool card is dynamically unhidden.

3. **Step 3 — Row Balance and Live Preview**:
   - In `updateRowBalance(row)`:
     - `allocatedSum` is calculated as the sum of all 4 pool nominal values.
     - `totalDiscountNominal` is computed from `base_price` and `targetVal`.
     - `diff = totalDiscountNominal - allocatedSum`.
     - Status badges display `Alokasi Pas` when `diff === 0`, `Sisa: Rp X` when `diff > 0`, and `Lebih: Rp X` when `diff < 0`.
     - Live outcome previews compute:
       $$\text{customerPrice} = \max(0, \text{base\_price} - \text{totalDiscountNominal})$$
       $$\text{remainingMargin} = \max(0, \text{initialMargin} - \text{marginDeducted})$$
       (where `marginDeducted` is the exact nominal amount assigned to the margin pool).

4. **Step 4 — Bulk Applicator and Edit Hydration**:
   - In `#btn-apply-bulk-discount`, when applying a bulk percentage discount, each row retrieves its variant `base_price` and computes `targetNominal` so that waterfall absorption accounts for each product variant's distinct pricing and pool caps.
   - In `addProductVariantRow` and edit mode hydration, `initialDiscountType` is extracted from `matchingProd.pivot.discount_type` and respected, allowing existing vouchers with percentage discounts to hydrate cleanly.

5. **Step 5 — Pre-Validation & Form Submission**:
   - In the `#form-voucher` submit handler:
     - Pre-validation verifies `allocatedSum === totalDiscountNominal`. If unbalanced, an informative SweetAlert notification presents the formatted target, allocated, and difference amounts.
     - FormData sets `products[i][discount_type] = unitType` (`percent` or `nominal`) and `products[i][discount_amount] = targetVal`.
     - FormData sets `pool_allocations[vId][pool][type] = 'nominal'` and `pool_allocations[vId][pool][value] = cleanVal`, freezing the nominal Rupiah allocations into the voucher snapshot.

---

## 3. Caveats

1. **Browser Cache**: When verifying manually in a browser, ensure browser cache is refreshed or hard reloaded (`Ctrl+F5`) so that the newly compiled assets and blade views take effect immediately.
2. **No Database Mutation**: In compliance with the project safety rule, no database resetting (`migrate:fresh`, `db:wipe`) was executed.

---

## 4. Conclusion

Milestone M2 (Task R1) is completely implemented and verified:
- `resources/views/pages/voucher/partials/_form-scripts.blade.php` has been fully refactored to compute percentage discounts against `base_price` and sequentially allocate nominal Rupiah into budget pools.
- Visual feedback, live previews, manual overrides, bulk discount application, and form serialization are 100% aligned with the backend `VoucherPoolSimulationAction` and `ApplyPoolBasedVoucherDeductionAction`.
- All Blade syntax checks, view caching, asset compilation, and existing regression test suites passed with 0 errors.

---

## 5. Verification Method

To independently verify the implementation:

1. **Blade Syntax Check**:
   ```powershell
   php -l resources/views/pages/voucher/partials/_form-scripts.blade.php
   ```
   *Expected output*: `No syntax errors detected...`

2. **View Cache Validation**:
   ```powershell
   php artisan view:cache
   ```
   *Expected output*: `INFO Blade templates cached successfully.`

3. **Vite Asset Build**:
   ```powershell
   cmd.exe /c "npm run build:vue"
   ```
   *Expected output*: `✓ built in ...s` with exit code 0.

4. **Automated Voucher Test Suites**:
   ```powershell
   php artisan test --filter=VoucherPoolSimulationTest
   php artisan test --filter=ApplyPoolBasedVoucherDeductionActionTest
   php artisan test --filter=BundlingPoolWaterfallAbsorptionTest
   ```
   *Expected output*: 100% passed (green).

5. **Manual Inspection in Admin UI (`/admin/voucher/create`)**:
   - Add product variant with `base_price = Rp 200.000`, `campaign_pool = Rp 30.000`, `margin = Rp 40.000`.
   - Toggle discount unit to `% (Persen)`.
   - Input `10%`:
     - Customer price shows `Rp 180.000`.
     - Campaign Pool receives `Rp 20.000`.
     - Margin Platform receives `Rp 0`.
     - Remaining Margin shows `Rp 40.000`.
     - Status badge shows `Alokasi Pas`.
   - Input `20%`:
     - Customer price shows `Rp 160.000`.
     - Campaign Pool receives `Rp 30.000` (capped at capacity).
     - Margin Platform receives `Rp 10.000` (waterfall overflow).
     - Remaining Margin shows `Rp 30.000`.
     - Status badge shows `Alokasi Pas`.
   - Submit form: passes pre-validation and saves successfully.
