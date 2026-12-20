# Forensic Analysis: Voucher Form Percentage Calculation & Waterfall Pool Distribution

**Explorer Role**: Frontend UI Explorer (`teamwork_preview_explorer` / Han Persona)  
**Target Subsystem**: Admin Voucher Creation, Edit, Simulation & Pool Allocation UI  
**Scope Reference**: `ORIGINAL_REQUEST.md` (Update `2026-10-17T07:48:04Z`), Milestone R1  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_2`  
**Timestamp**: 2026-10-17T08:05:00Z  

---

## 1. Executive Summary

A comprehensive investigation of the frontend admin voucher form (`resources/views/pages/voucher/*`) was conducted to trace how percentage discount vouchers are selected, calculated, simulated, and distributed across financial budget pools (`campaign_pool`, `margin`, `marketing_pool`, `license_pool`).

### Root Cause of the Bug
When an admin selects percentage mode (e.g. 10%) on a product variant:
1. In `_form-scripts.blade.php:280-303` (`allocateWaterfall`), the client-side code treated the discount percentage (10%) as a raw percentage across pool capacities. Specifically, it executed:
   ```javascript
   allocCamp = lockedPools.includes('campaign_pool') ? 0 : Math.min(targetVal, 100);
   ```
   For `targetVal = 10`, `allocCamp` absorbed `10`, leaving `rem1 = 0` for all subsequent pools (`margin`, `marketing_pool`, `license_pool`).
2. The UI then set the pool input `.pool-val[data-pool="campaign_pool"]` to `10` and submitted `allocations[vId][campaign_pool] = { type: 'percent', value: 10 }`.
3. In both `VoucherPoolSimulationAction.php:90-94` and `ApplyPoolBasedVoucherDeductionAction.php:93-94`, the backend calculated:
   $$\text{Allocated} = \text{round}\left(\text{capacity} \times \frac{\text{value}}{100}\right)$$
   For a product with `base_price = 200,000` and `campaign_pool capacity = 30,000`, this computed $30,000 \times 10\% = 3,000$, instead of the expected nominal discount of $200,000 \times 10\% = 20,000$ absorbed by the campaign pool.
4. Furthermore, because `Math.min(targetVal, 100)` always absorbed the entire percentage in the campaign pool up to 100%, the waterfall mechanism **never cascaded into `margin` or subsequent pools**, capping the maximum possible discount of any percentage voucher at the campaign pool capacity ($30,000) rather than allowing it to absorb platform margin.

---

## 2. Architecture & File Inventory

The voucher management interface is composed of modular Blade partials and a central client-side orchestration script:

| File Path | Role & Architectural Purpose | Key Elements / IDs |
|---|---|---|
| `resources/views/pages/voucher/voucher-form.blade.php` | Main page view, layout wrapper, form declaration (`#form-voucher`), imports styles, templates, modals, and scripts. | Form `#form-voucher`, hidden `#item_id`, `#is_pool_based`. |
| `resources/views/pages/voucher/partials/_form-card-general.blade.php` | Card 1: Core voucher metadata (code, usage limit, valid from, valid until, date presets). | `#code`, `#usage_limit`, `#valid_from`, `#valid_until`, `.btn-date-preset`. |
| `resources/views/pages/voucher/partials/_form-card-products.blade.php` | Card 3: Target product scope, match conditions, bulk discount applicator panel, products container. | `voucher_scope`, `match_condition`, `#bulk-discount-panel`, `#bulk_discount_amount`, `#bulk_target_pool`, `#btn-apply-bulk-discount`, `#dynamic-products-container`. |
| `resources/views/pages/voucher/partials/_form-templates.blade.php` | HTML templates for dynamic components: affiliate rows, practitioner rows, product groups, variant rows. | `#product-group-template`, `#dynamic-product-row-template`. |
| `resources/views/pages/voucher/partials/_form-modals.blade.php` | Modals for selecting catalog products (`#modal_select_products`) and variants (`#modal_select_variant`). | `#modal-product-search`, `#btn-modal-confirm-add-products`, `#modal-variants-list`. |
| `resources/views/pages/voucher/partials/_form-scripts.blade.php` | 2,724-line jQuery/JS client controller handling real-time masking, balance validation, waterfall distribution, live economics summary, Ajax simulation, and form submission. | `applyPoolRowMask()`, `updateRowBalance()`, `allocateWaterfall()`, `runSimulation()`, submit handler. |
| `resources/views/pages/voucher/voucher-detail.blade.php` | Admin read-only monitoring page displaying frozen `pool_allocations` breakdown and redemptions datatable. | Inspects `$voucher->pool_allocations` and renders badges. |

---

## 3. Analysis of Percentage Mode Selection & Calculation

### 3.1 Mode Selection Controls
In `_form-templates.blade.php` (lines 208–222), each product variant row provides a unit selector toggle:
```html
<div class="btn-group btn-group-sm" role="group">
    <input type="radio" class="btn-check row-pool-unit-radio"
        name="products[__INDEX__][pool_unit]" id="unit_nom___INDEX__"
        value="nominal" checked autocomplete="off" />
    <label class="btn btn-sm btn-outline btn-outline-primary py-1 px-3 fs-8 fw-bold"
        for="unit_nom___INDEX__">Rp (Nominal)</label>

    <input type="radio" class="btn-check row-pool-unit-radio"
        name="products[__INDEX__][pool_unit]" id="unit_pct___INDEX__"
        value="percent" autocomplete="off" />
    <label class="btn btn-sm btn-outline btn-outline-primary py-1 px-3 fs-8 fw-bold"
        for="unit_pct___INDEX__">% (Persen)</label>
</div>
```
The bulk discount applicator panel (`_form-card-products.blade.php:164-176`) contains an equivalent radio pair (`bulk_discount_unit`: `nominal` vs `percent`).

### 3.2 Unit Switch Handling (`applyPoolRowMask`)
When the unit is switched to `'percent'` (`_form-scripts.blade.php:39-108`):
- `row.find('.discount-addon-prefix, .pool-addon-prefix').addClass('d-none');`
- `row.find('.discount-addon-suffix, .pool-addon-suffix').removeClass('d-none');` (showing `%` suffix)
- Total discount input `.row-total-discount-input` is unmasked, constrained with `maxlength="3"` and placeholder `"0-100"`.
- Pool inputs `.pool-val[data-pool="..."]` are unmasked, given `maxlength="3"` and placeholder `"0-100"`.
- The maximum safe discount ribbon is updated:
  ```javascript
  let maxPct = basePrice > 0 ? Math.round((safeMax / basePrice) * 100) : 100;
  row.find('.variant-max-discount').text(`${maxPct}% (${formatIDR(safeMax, true)})`);
  ```
- Calls `updateRowBalance(row)`.

---

## 4. Analysis of Base Price Retrieval & Baseline Economics

### 4.1 How the Frontend Acquires `base_price`
In `_form-scripts.blade.php:20`:
```javascript
const allProducts = @json($products);
```
`AdminVoucherController@create` and `edit` (lines 60-65, 118-123) eager-load variants and price relations:
```php
$products = Product::with(['variants' => function($q) {
    $q->select('id', 'product_id', 'variant_name', 'sku', 'fulfillment_type', 'fulfillment_config')
      ->with('prices');
}])->select('id', 'name', 'slug')->where('status', 'active')->get();
```
Whenever a variant row is constructed (`addProductVariantRow`), updated (`updateRowBalance`), or distributed (`allocateWaterfall`), the script resolves the latest active pricing from memory:
```javascript
let selectedProduct = allProducts.find(p => p.id == pId);
let selectedVariant = selectedProduct?.variants?.find(v => v.id == vId);
let latestPrice = (selectedVariant?.prices && selectedVariant.prices.length > 0)
    ? selectedVariant.prices[selectedVariant.prices.length - 1]
    : null;

let basePrice   = latestPrice ? (latestPrice.base_price || 0) : 0;
let campCap     = latestPrice ? (latestPrice.campaign_pool || 0) : 0;
let marginCap   = latestPrice ? (latestPrice.margin || 0) : 0;
let mktCap      = latestPrice ? (latestPrice.marketing_pool || 0) : 0;
let licCap      = latestPrice ? (latestPrice.license_pool || 0) : 0;
let lockedPools = latestPrice?.locked_promo_pools ?? ['license_pool'];
```
The normal catalog price is also permanently written into the DOM ribbon:
```javascript
row.find('.variant-base-price').text(formatIDR(basePrice, true));
row.find('.variant-margin').text(formatIDR(marginCap, true));
```

### 4.2 Current Live Outcome Calculation
In `updateRowBalance` (`_form-scripts.blade.php:178-195`):
```javascript
let totalDiscountNominal = 0;
if (unitType === 'percent') {
    totalDiscountNominal = Math.round(basePrice * (targetVal / 100));
} else {
    totalDiscountNominal = targetVal;
}

let customerPrice = Math.max(0, basePrice - totalDiscountNominal);
row.find('.row-customer-price').text(formatIDR(customerPrice, true));

// Sisa margin toko
let marginValStr = row.find(`.pool-val[data-pool="margin"]`).val() || '0';
let marginValNum = parseInt(marginValStr.replace(/\./g, '')) || 0;
let marginDeducted = unitType === 'percent'
    ? Math.round(initialMargin * (marginValNum / 100))
    : marginValNum;
let remainingMargin = Math.max(0, initialMargin - marginDeducted);
row.find('.row-remaining-margin').text(formatIDR(remainingMargin, true));
```
**Key observation**: While `totalDiscountNominal` calculated `Math.round(basePrice * (targetVal / 100))`, `marginDeducted` computed `Math.round(initialMargin * (marginValNum / 100))` because it assumed `marginValNum` was a percentage of the margin itself! This caused a severe internal discrepancy between the summary card, the pool allocation inputs, and the waterfall engine.

---

## 5. Waterfall Distribution Analysis: Current vs Target R1

### 5.1 Current Waterfall Implementation (`allocateWaterfall`, lines 259–303)
```javascript
// NOMINAL MODE: Correctly waterfalls in Rupiah
if (unitType === 'nominal') {
    allocCamp   = Math.min(targetVal, campCap);
    let rem1    = targetVal - allocCamp;
    allocMargin = Math.min(rem1, marginCap);
    let rem2    = rem1 - allocMargin;
    allocMkt    = Math.min(rem2, mktCap);
    let rem3    = rem2 - allocMkt;
    allocLic    = rem3;
    ...
} else {
    // PERCENT MODE: BROKEN
    if (targetVal > 100) targetVal = 100;
    allocCamp   = lockedPools.includes('campaign_pool') ? 0 : Math.min(targetVal, 100);
    let rem1    = targetVal - allocCamp;
    allocMargin = Math.min(rem1, 100);
    let rem2    = rem1 - allocMargin;
    allocMkt    = lockedPools.includes('marketing_pool') ? 0 : Math.min(rem2, 100);
    let rem3    = rem2 - allocMkt;
    allocLic    = rem3;
    ...
}
```

### 5.2 The Target Waterfall Model for R1
According to Acceptance Criteria R1:
1. When user inputs `persentase` (e.g. 10%):
   $$\text{Total Diskon Nominal} = \text{round}\left(\text{base\_price} \times \frac{\text{persentase}}{100}\right)$$
2. The total nominal discount is absorbed sequentially through the budget pools:
   - **Step 1: Campaign Pool**
     $$\text{allocCamp} = \begin{cases} 0 & \text{if locked} \\ \min(\text{totalDiscountNominal}, \text{campCap}) & \text{otherwise} \end{cases}$$
     $$\text{rem1} = \text{totalDiscountNominal} - \text{allocCamp}$$
   - **Step 2: Platform Margin**
     $$\text{allocMargin} = \min(\text{rem1}, \text{marginCap})$$
     $$\text{rem2} = \text{rem1} - \text{allocMargin}$$
   - **Step 3: Marketing Pool (Affiliate Pool)**
     $$\text{allocMkt} = \begin{cases} 0 & \text{if locked} \\ \min(\text{rem2}, \text{mktCap}) & \text{otherwise} \end{cases}$$
     $$\text{rem3} = \text{rem2} - \text{allocMkt}$$
   - **Step 4: License Pool (Praktisi / Lisensi - Opsi Terpaksa)**
     $$\text{allocLic} = \begin{cases} 0 & \text{if locked} \\ \min(\text{rem3}, \text{licCap}) & \text{otherwise} \end{cases}$$
     $$\text{rem4} = \text{rem3} - \text{allocLic}$$
3. Concrete Numerical Example (Matching PRD & AC):
   - `base_price` = Rp 200.000
   - `campaign_pool` capacity = Rp 30.000
   - `margin` capacity = Rp 40.000
   - `marketing_pool` capacity = Rp 30.000
   - `license_pool` capacity = Rp 100.000 (locked)
   - **Voucher 10%**:
     - $\text{Total Diskon Nominal} = \text{round}(200.000 \times 10\%) = \text{Rp } 20.000$.
     - Step 1 (`campaign_pool`): $\min(20.000, 30.000) = \text{Rp } 20.000$. Remainder = 0.
     - Step 2 (`margin`): $\min(0, 40.000) = 0$.
     - Step 3 (`marketing_pool`): 0.
     - Step 4 (`license_pool`): 0.
     - Result: 100% of discount is absorbed by `campaign_pool`! Customer price = Rp 180.000. Sisa margin = Rp 40.000.
   - **Voucher 20%**:
     - $\text{Total Diskon Nominal} = \text{round}(200.000 \times 20\%) = \text{Rp } 40.000$.
     - Step 1 (`campaign_pool`): $\min(40.000, 30.000) = \text{Rp } 30.000$ (capped at capacity). Remainder = Rp 10.000.
     - Step 2 (`margin`): $\min(10.000, 40.000) = \text{Rp } 10.000$. Remainder = 0.
     - Step 3 (`marketing_pool`): 0.
     - Step 4 (`license_pool`): 0.
     - Result: `campaign_pool` absorbs Rp 30.000, `margin` absorbs Rp 10.000. Customer price = Rp 160.000. Sisa margin = Rp 30.000.

---

## 6. Manual Pool Allocation & Real-Time Validation Analysis

### 6.1 Accordion UI & Pool Inputs
In `_form-templates.blade.php:324-446`:
- Inside `#advanced-pools-__INDEX__`:
  - `row-target-discount-label`: Target discount label
  - `row-allocated-sum`: Total allocated sum across the 4 pools
  - `.btn-waterfall`: "Kembalikan ke Otomatis" button (invokes `allocateWaterfall(row)`)
  - 4 Pool Cards with inputs:
    - `.pool-val[data-pool="campaign_pool"]`
    - `.pool-val[data-pool="margin"]`
    - `.pool-val[data-pool="marketing_pool"]`
    - `.pool-val[data-pool="license_pool"]`

### 6.2 Manual Pool Currency Representation
In the current code, `applyPoolRowMask` changed pool input masks to `%` when `unitType === 'percent'`.
However, because:
1. Pool capacities are inherently denominated in Rupiah (`cap-campaign_pool: Rp 30.000`, `cap-margin: Rp 40.000`),
2. Representing pool allocations in percentage leads to impossible integer divisions on non-round prices (e.g., Rp 30.000 capacity on Rp 175.000 is 17.1428%, which cannot be entered into an integer `%` field),
3. Requirement R1 states:
   > *"Jika admin memilih pool tertentu secara eksplisit atau menginput pembagian pool, pastikan validasi memeriksa bahwa total penyerapan pool setara dengan total diskon nominal yang dihasilkan dari persentase terhadap base_price."*
   > *"Distribusi waterfall pada form secara otomatis mengalokasikan Rp 20.000 tersebut ke campaign_pool (atau berlanjut ke margin jika melebihi kapasitas campaign pool)."*

**Surgical Design Specification**:
- Pool inputs `.pool-val` in the manual accordion should display and accept **nominal Rupiah amounts** (formatted with dots, e.g. `20.000`).
- Target discount label displays both percentage and nominal: `10% (Rp 20.000)`.
- Allocated sum label displays the total Rupiah allocated across pools: `Rp 20.000`.
- Validation evaluates:
  $$\text{allocatedSum} = \sum \text{pool\_val} \quad \text{vs} \quad \text{totalDiscountNominal}$$
  - If $\text{allocatedSum} == \text{totalDiscountNominal}$: Badge "Alokasi Pas" (`badge-light-success`).
  - If $\text{allocatedSum} < \text{totalDiscountNominal}$: Badge "Sisa: Rp X" (`badge-light-warning`).
  - If $\text{allocatedSum} > \text{totalDiscountNominal}$: Badge "Lebih: Rp X" (`badge-light-danger`).
- Over-capacity guard: If any individual pool input exceeds its capacity (e.g. `campaign_pool > campCap`), the form highlights the error and surfaces the simulation blocker warning.

---

## 7. Simulation & Form Submit Payload Contract

### 7.1 Real-Time Simulation Call (`runSimulation`)
Triggered on input debounce (300ms) or after waterfall/chip clicks:
- Route: `POST /admin/voucher/simulate-pools` (`route('admin.voucher.simulate-pools')`)
- Prepared payload:
  ```json
  {
    "_token": "...",
    "variant_ids": ["uuid-variant-1"],
    "allocations": {
      "uuid-variant-1": {
        "campaign_pool": { "type": "nominal", "value": 20000 },
        "margin": { "type": "nominal", "value": 0 },
        "marketing_pool": { "type": "nominal", "value": 0 },
        "license_pool": { "type": "nominal", "value": 0 }
      }
    }
  }
  ```
- Handling response:
  - If `vData.total_discount` returned, updates `.variant-total-discount` and `.hidden-discount-amount`.
  - Parses `vData.warnings`: if blocker warning present, displays `#simulation-blocker-message` and disables `#btn-submit`.
  - If no blocker warnings, hides `#simulation-blocker-message` and enables `#btn-submit`.

### 7.2 Form Submission Payload (`#form-voucher` Submit Handler)
- Route: `POST /admin/voucher/add` or `POST /admin/voucher/update`
- For each variant row:
  - `products[i][id] = productId`
  - `products[i][product_variant_id] = variantId`
  - `products[i][discount_type] = unitType` (`percent` or `nominal`)
  - `products[i][discount_amount] = targetVal` (e.g. `10` for 10% or `20000` for Rp 20.000)
  - `pool_allocations[vId][pool][type] = 'nominal'` (stores frozen nominal allocation absorbed by each pool)
  - `pool_allocations[vId][pool][value] = cleanVal` (e.g. `20000` for campaign_pool, `0` for others)
  - `pool_allocations[vId][role] = comboRole` (`prerequisite` or `reward`)
- Backend Persistence (`AdminVoucherController@add` / `VoucherRepository@create`):
  - Stores `pool_allocations` JSON snapshot directly in `vouchers.pool_allocations`.
  - Attaches products in `voucher_products` pivot with `discount_type = 'percent'` and `discount_amount = 10`.

---

## 8. Catalog of UI Controls, Event Listeners, and Calculation Functions

| Identifier / Selector | Type | Location | Purpose & Event Binding |
|---|---|---|---|
| `.row-pool-unit-radio` | Radio input | `_form-templates.blade.php:209-221` | Change event (`_form-scripts.blade.php:2020`). Toggles between `nominal` and `percent`, calls `applyPoolRowMask()`, updates calculations. |
| `.row-total-discount-input` | Text input | `_form-templates.blade.php:228-233` | Input event (`_form-scripts.blade.php:345`). Triggers `allocateWaterfall(row)`. |
| `.btn-row-chip` | Button chips | `_form-templates.blade.php:237-268` | Click event (`_form-scripts.blade.php:358`). Sets preset discount (nominal: 10k, 25k, 50k, 100k; percent: 5%, 10%, 15%, 20%, 50%) and triggers `allocateWaterfall(row)`. |
| `.btn-waterfall` | Button | `_form-templates.blade.php:338-342` | Click event (`_form-scripts.blade.php:340`). Re-runs `allocateWaterfall(row)` to reset manual overrides to automatic cascade. |
| `.pool-val` | Text input | `_form-templates.blade.php:364, 388, 412, 436` | Input event (`_form-scripts.blade.php:2027`). Calls `updateRowBalance(row)` and debounced `triggerSimulation()`. |
| `#bulk_discount_amount` | Text input | `_form-card-products.blade.php:191-196` | Input for bulk discount across all variants. Masked in nominal mode, unmasked (0-100) in percent mode (`_form-scripts.blade.php:1476-1499`). |
| `#bulk_target_pool` | Select dropdown | `_form-card-products.blade.php:234-241` | Select target pool (`waterfall`, `campaign_pool`, `margin`, `marketing_pool`, `license_pool`). |
| `#btn-apply-bulk-discount` | Button | `_form-card-products.blade.php:246-249` | Click event (`_form-scripts.blade.php:1537`). Applies bulk discount to all rendered variant rows, triggering auto-waterfall or direct pool assignment. |
| `formatNumber(val)` | Function | `_form-scripts.blade.php:34-37` | Formats integer to Indonesian dot thousands separator. |
| `applyPoolRowMask(row, unitType)` | Function | `_form-scripts.blade.php:39-108` | Controls input masking, prefixes, suffixes, and recalculates safe maximum discount display. |
| `updateRowBalance(row)` | Function | `_form-scripts.blade.php:110-196` | Verifies balance between target discount and allocated sum; updates live customer price and remaining margin. |
| `allocateWaterfall(row)` | Function | `_form-scripts.blade.php:218-317` | Implements the waterfall sequential absorption cascade. |
| `quickAllocateRemainder(row, targetPool)`| Function | `_form-scripts.blade.php:319-338` | Computes unallocated remainder and assigns it to specified pool. |
| `runSimulation()` | Function | `_form-scripts.blade.php:2062-2197` | Assembles Ajax payload, calls `/admin/voucher/simulate-pools`, surfaces severity alerts, updates submit button state. |
| `$('#form-voucher').on('submit')` | Form submit listener | `_form-scripts.blade.php:2205-2550` | Validates completeness and balance; constructs `FormData` with clean numbers; posts to create/update. |

---

## 9. Concrete Surgical Fix Specifications for Implementers (BE/FE)

### Specification 1: Fix `allocateWaterfall(row)` in `_form-scripts.blade.php`
- **Location**: `resources/views/pages/voucher/partials/_form-scripts.blade.php`, lines 239–317.
- **Change**:
  1. Retrieve `basePrice` from variant pricing:
     ```javascript
     let basePrice = latestPrice ? (latestPrice.base_price || 0) : 0;
     ```
  2. Compute `targetNominal`:
     ```javascript
     let targetNominal = 0;
     if (unitType === 'percent') {
         if (targetVal > 100) {
             targetVal = 100;
             row.find('.row-total-discount-input').val(100);
         }
         targetNominal = Math.round(basePrice * (targetVal / 100));
     } else {
         targetNominal = targetVal;
     }
     ```
  3. Execute sequential absorption against `targetNominal` regardless of unit:
     ```javascript
     // 1. Campaign Pool
     allocCamp = lockedPools.includes('campaign_pool') ? 0 : Math.min(targetNominal, campCap);
     let rem1 = targetNominal - allocCamp;

     // 2. Margin Platform
     allocMargin = lockedPools.includes('margin') ? 0 : Math.min(rem1, marginCap);
     let rem2 = rem1 - allocMargin;

     // 3. Marketing Pool
     allocMkt = lockedPools.includes('marketing_pool') ? 0 : Math.min(rem2, mktCap);
     let rem3 = rem2 - allocMkt;

     // 4. License Pool (Opsi Terpaksa)
     allocLic = lockedPools.includes('license_pool') ? 0 : rem3;
     ```
  4. Format and populate `.pool-val[data-pool="..."]` inputs with `formatNumber(allocCamp)`, etc.

### Specification 2: Update `applyPoolRowMask(row, unitType)` in `_form-scripts.blade.php`
- **Location**: `_form-scripts.blade.php:39-81`.
- **Change**:
  - Keep `.row-total-discount-input` masked to `%` in percent mode (unmasked, `maxlength="3"`, placeholder `"0-100"`).
  - For the 4 pool inputs `.pool-val`:
    Always mask with `"000.000.000.000"` (reverse) and display `.pool-addon-prefix` (Rp) because pool budgets and capacities are in Rupiah.
    Alternatively, if keeping suffix `%`, the percentage must be calculated relative to `base_price` ($(\text{amount} / \text{base\_price}) \times 100$). Keeping nominal Rupiah inputs is strongly recommended to prevent rounding mismatch on prices not divisible by 100.

### Specification 3: Update `updateRowBalance(row)` in `_form-scripts.blade.php`
- **Location**: `_form-scripts.blade.php:110-196`.
- **Change**:
  1. Compute `targetNominal = unitType === 'percent' ? Math.round(basePrice * (targetVal / 100)) : targetVal`.
  2. Compute `allocatedSum = sum(pool_val in Rupiah)`.
  3. Calculate `diff = targetNominal - allocatedSum`.
  4. Display target label:
     ```javascript
     let fmtTarget = unitType === 'percent'
         ? `${targetVal}% (${formatIDR(targetNominal, true)})`
         : formatIDR(targetNominal, true);
     row.find('.row-target-discount-label').text(fmtTarget);
     row.find('.row-allocated-sum').text(formatIDR(allocatedSum, true));
     ```
  5. Correct `marginDeducted`:
     ```javascript
     let marginValStr = row.find(`.pool-val[data-pool="margin"]`).val() || '0';
     let marginDeducted = parseInt(marginValStr.replace(/\./g, '')) || 0;
     let remainingMargin = Math.max(0, initialMargin - marginDeducted);
     row.find('.row-remaining-margin').text(formatIDR(remainingMargin, true));
     ```

### Specification 4: Update Submit Validation in `_form-scripts.blade.php`
- **Location**: `_form-scripts.blade.php:2230-2260, 2312-2323`.
- **Change**:
  1. In the submit validation loop:
     ```javascript
     let targetNominal = unitType === 'percent'
         ? Math.round(basePrice * (targetVal / 100))
         : targetVal;
     totalVoucherDiscount += targetNominal;

     if (allocatedSum !== targetNominal) {
         let diff = Math.abs(targetNominal - allocatedSum);
         unbalancedRow = {
             isOver: allocatedSum > targetNominal,
             target: unitType === 'percent' ? `${targetVal}% (${formatIDR(targetNominal, true)})` : formatIDR(targetNominal, true),
             allocated: formatIDR(allocatedSum, true),
             diff: formatIDR(diff, true)
         };
         return false;
     }
     ```
  2. In payload construction (`_form-scripts.blade.php:2456-2475`):
     - `products[rowIdx][discount_type] = unitType;`
     - `products[rowIdx][discount_amount] = targetVal;`
     - For pools:
       `pool_allocations[vId][pool][type] = 'nominal';`
       `pool_allocations[vId][pool][value] = cleanPoolVal;`
     This preserves exact Rupiah allocation snapshots in the database while recording that the variant rule was configured as a percentage.

### Specification 5: Update Bulk Discount Applicator (`#btn-apply-bulk-discount`)
- **Location**: `_form-scripts.blade.php:1537-1642`.
- **Change**:
  - In percent mode with a specific pool (e.g. `campaign_pool`):
    Compute `targetNominal = Math.round(basePrice * (bulkVal / 100))`.
    If `targetNominal > cap`, cap at `cap` and flag `cappedCount++`.
    Set target pool input to `formatNumber(targetNominal)`.
  - In waterfall mode:
    Set `.row-total-discount-input` to `bulkVal` and invoke updated `allocateWaterfall(row)`.

---
*Report compiled by Frontend UI Explorer. Read-only verification completed.*
