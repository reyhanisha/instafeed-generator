# Comprehensive Commerce Domain Investigation Report: Voucher Scheme V.2

**Author:** `explorer_commerce_1`  
**Date:** 2026-10-02  
**Target Repository:** `iam-topit/tm-web`  
**Reference PRD:** `voucher-scheme-v2-prd.md`  
**Original Request:** `.agents/teamwork/ORIGINAL_REQUEST.md`  

---

## 1. Executive Summary

This report delivers a thorough architectural investigation of the **Commerce domain** in `tm-web` to identify all integration touchpoints required for **Voucher Scheme V.2**. 

Voucher Scheme V.2 transforms the platform's voucher deduction system from a hardcoded commission waterfall (`referral → feedback_session → margin`) into an **explicit, configurable, pool-based deduction allocation system**. Under V.2, product prices define four financial pools (`marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool`) whose sum plus platform margin equals `base_price`. Vouchers capture a frozen per-product snapshot of pool allocations (`pool_allocations`), which are evaluated at checkout (`PrepareCheckoutAction`) to directly reduce specific commission budgets and persist the audit breakdown in `voucher_redemptions`.

All findings below contain concrete file paths, method signatures, line numbers, and existing data structures.

---

## 2. ProductPrice Model & Financial Pool Architecture

### 2.1 Current File & Schema Context
- **Model Path:** `app/Domain/Commerce/Models/ProductPrice.php` (Lines 1–34)
- **Table Name:** `product_prices`
- **Primary Key:** `id` (UUID, `HasUuids`)
- **Soft Deletes:** `use SoftDeletes`
- **Existing Fillable/Guarded:** `protected $guarded = ['id'];`
- **Existing Casts:**
  ```php
  protected $casts = [
      'base_price' => 'integer',
      'start_date' => 'datetime',
  ];
  ```
- **Existing Relationships:**
  - `productVariant()`: `BelongsTo(ProductVariant::class, 'product_variant_id')`
  - `acquisitionChannel()`: `BelongsTo(AcquisitionChannel::class, 'channel_id')`

### 2.2 Migration History of `product_prices`
1. `database/migrations/2026_02_23_092303_create_product_prices_table.php`:
   - `id` (uuid, primary)
   - `product_variant_id` (uuid, index, foreign key -> product_variants)
   - `channel_id` (uuid, nullable, index, foreign key -> acquisition_channels)
   - `base_price` (integer, default 0)
   - `start_date` (datetime, nullable)
   - `timestamps`
2. `database/migrations/2026_05_09_222909_add_deleted_at_to_product_prices_table.php`:
   - `deleted_at` (soft deletes)
3. `database/migrations/2026_07_20_134302_add_dpp_to_product_prices_and_transaction_items_tables.php`:
   - `dpp_amount` (`unsignedInteger`, nullable, after `base_price`)
4. `database/migrations/2026_07_20_140806_add_ppn_to_product_prices_and_transaction_item_tables.php`:
   - `ppn_amount` (`unsignedInteger`, nullable, after `dpp_amount`)

### 2.3 Proposed Schema Extension (PRD Phase 1.1)
Create non-destructive migration `add_pools_to_product_prices_table.php`:
```php
Schema::table('product_prices', function (Blueprint $table) {
    if (!Schema::hasColumn('product_prices', 'marketing_pool')) {
        $table->integer('marketing_pool')->default(0)->after('ppn_amount');
    }
    if (!Schema::hasColumn('product_prices', 'campaign_pool')) {
        $table->integer('campaign_pool')->default(0)->after('marketing_pool');
    }
    if (!Schema::hasColumn('product_prices', 'license_pool')) {
        $table->integer('license_pool')->default(0)->after('campaign_pool');
    }
    if (!Schema::hasColumn('product_prices', 'transaction_fee_pool')) {
        $table->integer('transaction_fee_pool')->default(0)->after('license_pool');
    }
});
```

### 2.4 Model Updates for `ProductPrice.php`
- **Casts:**
  ```php
  protected $casts = [
      'base_price'           => 'integer',
      'dpp_amount'           => 'integer',
      'ppn_amount'           => 'integer',
      'marketing_pool'       => 'integer',
      'campaign_pool'        => 'integer',
      'license_pool'         => 'integer',
      'transaction_fee_pool' => 'integer',
      'start_date'           => 'datetime',
  ];
  ```
- **Computed Margin Accessor:**
  ```php
  public function getMarginAttribute(): int
  {
      return (int) ($this->base_price - (
          ($this->marketing_pool ?? 0) +
          ($this->campaign_pool ?? 0) +
          ($this->license_pool ?? 0) +
          ($this->transaction_fee_pool ?? 0)
      ));
  }
  ```
- **Pool Sum Validation Invariant:**
  `marketing_pool + campaign_pool + license_pool + transaction_fee_pool <= base_price` (`margin >= 0`).

---

## 3. Product Price Management Touchpoints (Admin Controllers, Routes, Views)

### 3.1 Existing Pricing Controller & Actions
1. **Controller:** `app/Http/Controllers/Admin/AdminVariantPriceController.php`
   - Method: `store(Request $request, SetVariantPriceAction $action): JsonResponse` (Lines 14–56)
   - Current validation:
     ```php
     $validator = Validator::make($request->all(), [
         'product_variant_id' => 'required|string',
         'base_price'         => 'required|integer|min:0',
         'dpp_amount'         => 'nullable|integer|min:0',
         'ppn_amount'         => 'nullable|integer|min:0',
         'channel_id'         => 'nullable|string',
         'start_date'         => 'nullable|date',
     ]);
     ```
2. **Action:** `app/Domain/Commerce/Actions/Admin/SetVariantPriceAction.php`
   - Method: `execute(SetVariantPriceDTO $dto): ProductPrice` (Lines 29–57)
   - Performs `ProductPrice::updateOrCreate(...)` based on `product_variant_id` and `channel_id`.
3. **DTO:** `app/Domain/Commerce/DTOs/SetVariantPriceDTO.php`
   - Class:
     ```php
     readonly class SetVariantPriceDTO
     {
         public function __construct(
             public string $productVariantId,
             public int $basePrice,
             public ?int $dppAmount = null,
             public ?int $ppnAmount = null,
             public ?string $channelId = null,
             public ?string $startDate = null,
         ) {}
     }
     ```
4. **Route:** `routes/web.php` (Lines 419–424)
   ```php
   Route::controller(AdminVariantPriceController::class)
       ->prefix('commerce/prices')
       ->as('admin.commerce.prices.')
       ->group(function () {
           Route::post('/', 'store')->name('store');
       });
   ```

### 3.2 Variant Show API (Data Hydration)
- **Controller:** `app/Http/Controllers/Admin/AdminProductVariantController.php`
- **Method:** `show(string $id): JsonResponse` (Lines 168–193)
- Eager loads `prices`: `ProductVariant::with(['prices', 'productImages'])->findOrFail($id)`
- When new pool columns are added to `product_prices`, they will automatically be exposed to the front-end via `variant.prices[0]`.

### 3.3 Admin Blade View: `_variant-management.blade.php`
- **Path:** `resources/views/pages/master-product/_variant-management.blade.php`
- **Inclusion:** Included by `resources/views/pages/master-product/edit-master-product.blade.php` (Line 582).
- **Tab Component:**
  - Tab 2: `<div class="tab-pane fade" id="tab_pricing" role="tabpanel">` (Line 458)
  - Form: `<form id="form-pricing" class="form d-none" action="#">` (Line 469)
  - Current inputs:
    - Hidden: `product_variant_id` (`#pricing_product_variant_id`)
    - Text/Number: `base_price` (`#base_price`, required, Line 480)
    - Number: `dpp_amount` (`#dpp_amount`, optional, Line 491)
    - Number: `ppn_amount` (`#ppn_amount`, optional, Line 500)
- **JavaScript Drawer Hydration:** Lines 1142–1158
  ```javascript
  $('#base_price').val('');
  $('#dpp_amount').val('');
  $('#ppn_amount').val('');
  if (v.prices && v.prices.length > 0) {
      const firstPrice = v.prices[0];
      $('#base_price').val(firstPrice.base_price);
      $('#dpp_amount').val(firstPrice.dpp_amount || '');
      $('#ppn_amount').val(firstPrice.ppn_amount || '');
  }
  ```
- **JavaScript Form Submission:** Lines 1530–1534
  ```javascript
  $('#form-pricing').on('submit', function(e) {
      e.preventDefault();
      sendFormAjax($(this), $('#btn-submit-pricing'), "{{ route('admin.commerce.prices.store') }}", 'POST');
  });
  ```

### 3.4 Integration Touchpoints for V.2 (Phase 2)
1. **Extend `SetVariantPriceDTO`**: Add `marketingPool`, `campaignPool`, `licensePool`, `transactionFeePool`.
2. **Update `AdminVariantPriceController::store`**:
   - Add validation rules for `marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool`.
   - Cross-validate pool sum: `marketing_pool + campaign_pool + license_pool + transaction_fee_pool <= base_price`.
   - Cross-validate active `CommissionRule` values: check if `marketing_pool < referral_rule_value` or `license_pool < session_rule_value`.
   - Return response JSON containing `computed_margin` and any warnings array.
3. **Extend `_variant-management.blade.php`**:
   - Add input rows for Marketing Pool, Campaign Pool, License Pool, Transaction Fee Pool.
   - Add live JavaScript recalculation of `margin = base_price - sum(pools)` with visual warning if negative.
   - Populate existing pool values upon opening the drawer.

---

## 4. Checkout Engine & PrepareCheckoutAction Analysis

### 4.1 Architecture & Flow of `PrepareCheckoutAction.php`
- **File:** `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (Lines 1–1040)
- **Method:** `execute(PrepareCheckoutDTO $dto): CheckoutResultDTO` (Lines 75–1038)

#### Detailed Step-by-Step Lifecycle:
1. **Variant Resolution & Pricing:** (Lines 78–88)
   Calls `CalculateFinalPriceAction->execute(...)` which resolves `originalPrice`, `finalPrice`, and `PricingRuleEnum` (e.g. `BASE_PRICE`, `BUNDLE_OVERRIDE`, `CHANNEL_DISCOUNT`).
2. **Upgrade Path Handling:** (Lines 98–160)
   Calculates upgrade differential and sets `PricingRuleEnum::UPGRADE_OVERRIDE`.
3. **Practitioner Selection Validation:** (Lines 162–189)
   Validates practitioner requirements for `manual_service` fulfillment types.
4. **Transaction Code Generation:** (Lines 191–193)
   Generates `TRX-YYYYMMDDHHmm-XXX`.
5. **Referral Attribution Check:** (Lines 201–229)
   Resolves affiliator `CommissionUserConfig` from `referralCode` or user profile.
6. **Zero-Price Checkout Path:** (Lines 238–350)
   If `finalPrice <= 0`, creates transaction as `'paid'` immediately, fulfills entitlements, and initializes practitioner commission if applicable.
7. **Voucher Resolution:** (Lines 435–499)
   - Checks manual session voucher `session('TM-voucher-co')` via `$this->voucherService->check(...)`.
   - Resolves affiliate voucher via `$this->voucherService->getAffiliateVoucherForProduct(...)`.
   - **Enforces 1 voucher per transaction:** If affiliate voucher exists, manual voucher is set to `null` (Lines 492–495).
8. **Voucher Discount Calculation:** (Lines 500–536)
   - For bundles: calls `$this->prorateBundlePrice->execute(...)`.
   - For single items: calls `$this->voucherService->getAmountByProduct(...)`.
   - `$subTotal = max(0, $priceResult->finalPrice - $voucherAmount)`.
9. **Fees & Payment Gateway Request:** (Lines 541–715)
   - Calculates `adminFee`, `gatewayFee`, and `total`.
   - Assembles line items array (`DIGITAL_PRODUCT`, `FEE`).
   - Invokes `$this->paymentGateway->createPayment(...)` (Xendit/Doku).
10. **Database Persistence (`DB::transaction`):** (Lines 717–951)
    - Creates `Transaction` record (`status = 'pending'`).
    - Creates `TransactionItem` records (Line 777 or 810), storing `price`, `dpp`, `ppn`, `sub_total`, `total`, `discount_nominal`, `voucher_nominal`, and `applied_pricing_rule`.
    - Creates `VoucherRedemption` records (Lines 896 & 907):
      ```php
      VoucherRedemption::create([
          'voucher_id'     => $voucher->id,
          'user_id'        => $user->id,
          'transaction_id' => $transaction->id,
          'amount'         => $voucherAmount,
          'redeemed_at'    => Carbon::parse(now())->format('Y-m-d H:i:s'),
      ]);
      ```
11. **Commission Initialization & Cascade:** (Lines 916–948)
    - **Current Legacy Cascade:**
      ```php
      $remainingVoucherAfterReferral = $totalVoucherValue;
      if ($referralCode && !$isUpgrade) {
          $commissionReferral = app(InitializeReferralCommissionAction::class)->execute(
              $transaction,
              $totalVoucherValue,
              $referralCode
          );
          $remainingVoucherAfterReferral = max(0, $totalVoucherValue - (int) ($commissionReferral?->raw_commission ?? 0));
      }
      app(InitializeFeedbackSessionCommissionAction::class)->execute(
          $transaction,
          $variant,
          $remainingVoucherAfterReferral,
      );
      ```

### 4.2 Required V.2 Refactor for `PrepareCheckoutAction.php`
1. **Branching on Pool-Based Voucher (Phase 4.2):**
   ```php
   $isPoolBased = $voucher?->is_pool_based && !empty($voucher?->pool_allocations);
   ```
2. **Match Condition Validation (PRD Section 6.6):**
   - For `match_condition === 'all'`: verify all variants specified in `pool_allocations` are present in `variantIds`.
   - For `match_condition === 'any'`: verify at least one variant matches.
3. **Pool-Based Deduction Engine (`ApplyPoolBasedVoucherDeductionAction`):**
   - Read the frozen snapshot `pool_allocations` from the voucher.
   - For each variant being purchased, extract:
     - `marketing_pool_deducted`
     - `campaign_pool_deducted`
     - `license_pool_deducted`
     - `transaction_fee_pool_deducted`
     - `margin_deducted`
   - Compute total discount for each item = `sum(deducted_pools)`.
4. **Commission Payout Updates (PRD Section 6.4):**
   - **Referral Commission:**
     Instead of passing `$totalVoucherValue` into `InitializeReferralCommissionAction`, pass `marketing_pool_deducted`:
     `effective_referral_commission = max(0, raw_referral_commission - marketing_pool_deducted)`.
   - **Feedback Session Commission:**
     Instead of passing `$remainingVoucherAfterReferral` into `InitializeFeedbackSessionCommissionAction`, pass `license_pool_deducted`:
     `effective_practitioner_commission = max(0, raw_practitioner_commission - license_pool_deducted)`.
5. **Voucher Redemption Audit Breakdown (PRD Section 5.4):**
   When creating `VoucherRedemption`, persist `pool_deduction_breakdown`:
   ```php
   VoucherRedemption::create([
       'voucher_id'               => $voucher->id,
       'user_id'                  => $user->id,
       'transaction_id'           => $transaction->id,
       'amount'                   => $voucherAmount,
       'pool_deduction_breakdown' => $poolDeductionBreakdown,
       'redeemed_at'              => now(),
   ]);
   ```

---

## 5. Transaction & Persistence Data Layer

### 5.1 Models and Schemas
1. **`Transaction` Model:** `app/Models/Transaction.php`
   - Table: `transaction`
   - Key attributes: `id` (UUID), `user_id`, `code`, `sub_total`, `admin_fee`, `gateway_fee`, `total`, `dpp`, `ppn`, `status`, `paid_at`, `payment_channel`, `payment_provider`, `metadata` (JSON).
   - Relations: `transactionItems()` (`HasMany`), `redemptions()` (`HasMany`), `commisionReferral()` (`HasOne`), `commissionFeedbackSession()` (`HasOne`).
2. **`TransactionItem` Model:** `app/Models/TransactionItem.php`
   - Table: `transaction_item`
   - Key attributes: `id` (UUID), `transaction_id`, `product_id`, `product_variant_id`, `price`, `qty`, `sub_total`, `total`, `discount_nominal`, `voucher_nominal`, `dpp`, `ppn`, `applied_pricing_rule`.
3. **`VoucherRedemption` Model:** `app/Models/VoucherRedemption.php`
   - Table: `voucher_redemptions`
   - Existing columns: `id`, `voucher_id`, `user_id`, `transaction_id`, `amount`, `redeemed_at`, `created_at`, `updated_at`.
   - **V.2 Schema Migration Needed:**
     ```sql
     ALTER TABLE voucher_redemptions ADD COLUMN pool_deduction_breakdown JSON NULL AFTER amount;
     ```
   - **V.2 Model Cast Addition:**
     ```php
     protected $casts = [
         'pool_deduction_breakdown' => 'array',
         'redeemed_at'              => 'datetime',
     ];
     ```

---

## 6. Non-Destructive Testing Strategy & Verification Harness

### 6.1 `phpunit.xml` Inspection
- **File:** `phpunit.xml` (Lines 1–32)
- Lines 24–25:
  ```xml
  <!-- <env name="DB_CONNECTION" value="sqlite"/> -->
  <!-- <env name="DB_DATABASE" value=":memory:"/> -->
  ```
  SQLite in-memory database is commented out. The application uses the database configured in the environment (`.env` or `.env.testing`).

### 6.2 Strict Safety Constraints
- **CRITICAL:** Automated tests and development workflows must **NEVER** invoke `migrate:fresh`, `db:wipe`, or seed scripts that alter live tables.
- All new database-connected feature tests **MUST** include the `DatabaseTransactions` trait:
  ```php
  use Illuminate\Foundation\Testing\DatabaseTransactions;

  class PoolCheckoutTest extends TestCase
  {
      use DatabaseTransactions;
      ...
  }
  ```
  This wraps each test execution in a transaction and issues an immediate rollback upon completion, leaving existing database rows 100% untouched.

### 6.3 Unit Test Strategy (Zero Database Access)
- Actions like `ValidatePoolConstraintsAction`, `ApplyPoolBasedVoucherDeductionAction`, and `VoucherPoolSimulationAction` should be architected to operate on pure DTOs and value objects.
- Tests in `tests/Unit/Domain/Commerce/...` can run with Mockery or in-memory arrays without executing any database queries (matching existing pattern in `PricingRuleEnumTest` and `ResolveAffiliateReferralActionTest`).

### 6.4 Verification of Test Execution
- Verified non-destructive execution using `php artisan test`:
  ```powershell
  php artisan test tests/Unit/Domain/Commerce/Enums/PricingRuleEnumTest.php
  # Result: PASS (16 tests passed, 0.36s)

  php artisan test tests/Unit/Domain/Voucher/Actions/ResolveAffiliateReferralActionTest.php
  # Result: PASS (4 tests passed, 3.46s)
  ```

---

## 7. Actionable Implementation Touchpoints & Phasing Plan

| Phase | Touchpoint / Target File | Proposed Modification | Rationale |
|---|---|---|---|
| **Phase 1** | `database/migrations/2026_10_02_000001_add_pools_to_product_prices_table.php` | Add `marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool` | Financial pool definition (R1) |
| **Phase 1** | `database/migrations/2026_10_02_000002_add_pool_fields_to_vouchers_table.php` | Add `pool_allocations` (JSON), `match_condition` (varchar), `is_pool_based` (boolean) | Voucher snapshot storage (R2) |
| **Phase 1** | `database/migrations/2026_10_02_000003_create_voucher_affiliates_table.php` | Create multi-affiliate pivot table | Unified voucher affiliate links (R2) |
| **Phase 1** | `database/migrations/2026_10_02_000004_add_pool_deduction_breakdown_to_voucher_redemptions.php` | Add `pool_deduction_breakdown` (JSON) | Redemption audit persistence (R3) |
| **Phase 1** | `app/Domain/Commerce/Models/ProductPrice.php` | Add pool casts and `getMarginAttribute()` | Pool model & margin calculation |
| **Phase 1** | `app/Domain/Commerce/Actions/ValidatePoolConstraintsAction.php` | New action: enforce `sum(pools) <= base_price` | Domain invariant validation |
| **Phase 2** | `app/Domain/Commerce/DTOs/SetVariantPriceDTO.php` | Add pool parameters | Carry pool input from request |
| **Phase 2** | `app/Domain/Commerce/Actions/Admin/SetVariantPriceAction.php` | Persist pool columns in `updateOrCreate` | Admin price persistence |
| **Phase 2** | `app/Http/Controllers/Admin/AdminVariantPriceController.php` | Add pool validation & commission ceiling cross-check | Admin API & warning generation |
| **Phase 2** | `resources/views/pages/master-product/_variant-management.blade.php` | Add pool input fields, live JS margin recalculation | Admin UI for price management |
| **Phase 3** | `app/Domain/Voucher/Actions/SimulateVoucherPoolsAction.php` | New simulation action | Real-time calculation & severity warnings |
| **Phase 3** | `app/Http/Controllers/Admin/AdminVoucherController.php` | Add `/simulate-pools` and unified store method | Unified voucher creation API |
| **Phase 4** | `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php` | New action: computes item-level deductions from frozen snapshot | Checkout deduction engine (R3) |
| **Phase 4** | `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` | Branch pool vs legacy; direct reduction on commission actions | Direct commission deduction (R3) |
| **Phase 5** | Data migration / command | Set legacy vouchers `is_pool_based = false`, `status = 'inactive'` | Safe isolation of legacy vouchers |

---

## 8. Conclusion

The existing Commerce codebase on `tm-web` is cleanly modularized into Domain actions, DTOs, and Eloquent models. The integration of Voucher Scheme V.2 can be implemented with surgical precision:
1. Extending `product_prices` without breaking existing `base_price` lookups.
2. Extending `_variant-management.blade.php` and `AdminVariantPriceController` to capture pool budgets.
3. Upgrading `PrepareCheckoutAction` to branch onto pool snapshots while cleanly preserving fallback behavior.
4. Testing all additions non-destructively using Mockery and `DatabaseTransactions`.
