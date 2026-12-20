# Voucher Scheme V.2 — Commission & Voucher Codebase Investigation Report

**Author:** explorer_commission_1 (Teamwork Explorer)  
**Date:** 2026-10-02  
**Target Project:** `tm-web` (`d:/01_WORK/_Active/IAM/TM/development/tm-web`)  
**Specification References:** `voucher-scheme-v2-prd.md`, `ORIGINAL_REQUEST.md`

---

## 1. Executive Summary

This investigation analyzes the existing Voucher and Commission architecture within `tm-web` to identify the concrete technical touchpoints, method signatures, data structures, and migration paths needed to implement **Voucher Scheme V.2**. 

Under V.1, voucher deductions follow a hardcoded waterfall at checkout (`PrepareCheckoutAction`): the voucher discount is subtracted first from referral commission, then any remainder is subtracted from practitioner session commission, with platform margin absorbing whatever is left.

Under V.2, this waterfall is replaced with an **explicit, pool-based cascade**:
1. Product variant pricing in `product_prices` defines explicit financial pool budgets (`marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool`), with computed platform margin `base_price - Σ(pools) ≥ 0`.
2. Vouchers persist a frozen `pool_allocations` JSON snapshot per product variant at creation time.
3. Checkout applies deductions directly to the designated pools: `marketing_pool` deduction reduces referral commission (`max(0, raw_commission - marketing_pool_deducted)`), `license_pool` deduction reduces practitioner commission (`max(0, raw_commission - license_pool_deducted)`), and `campaign_pool` / `margin` deductions absorb platform costs without penalizing commissions.
4. `voucher_redemptions` persists the `pool_deduction_breakdown` JSON audit trail.
5. All legacy vouchers (`is_pool_based = false`) are deactivated and barred from reactivation.

---

## 2. Model & Database Schema Touchpoints

### 2.1 `app/Models/Voucher.php`
- **Current State:**
  - Table: `vouchers` (UUID primary key).
  - Uses `HasFactory`, `HasUuids`, `LogsActivity`.
  - Attributes: `id`, `user_id` (nullable foreign key to `users` for affiliate vouchers), `code`, `discount_type` ('percent'|'nominal'|null), `discount_amount` (int|null), `valid_from`, `valid_until`, `usage_limit` (nullable), `status` ('active'|'inactive').
  - Relationships:
    - `products()`: `belongsToMany(Product::class, 'voucher_product')->withPivot(['discount_type', 'discount_amount', 'id', 'product_variant_id'])`
    - `redemptions()`: `hasMany(VoucherRedemption::class)`
    - `user()`: `belongsTo(User::class)`
    - `activitiesCaused()`: `hasMany(ActivityLog::class, 'subject_id')`
- **Required V.2 Touchpoints:**
  - Casts:
    ```php
    protected $casts = [
        'pool_allocations' => 'array',
        'is_pool_based'    => 'boolean',
        'valid_from'       => 'datetime',
        'valid_until'      => 'datetime',
    ];
    ```
  - New Relationships:
    - `affiliates()`: `hasMany(VoucherAffiliate::class, 'voucher_id')`
    - `affiliateUsers()`: `belongsToMany(User::class, 'voucher_affiliates', 'voucher_id', 'user_id')->withPivot(['affiliate_code', 'usage_count', 'is_active'])`
  - ActivityLog: Add `'pool_allocations'`, `'match_condition'`, `'is_pool_based'` to `logOnly` array in `getActivitylogOptions()`.

### 2.2 `app/Models/VoucherRedemption.php`
- **Current State:**
  - Table: `voucher_redemptions` (UUID primary key).
  - Attributes: `id`, `voucher_id`, `user_id`, `transaction_id`, `amount`, `redeemed_at`, timestamps.
  - Relationships: `belongsTo(Voucher::class)`, `belongsTo(Transaction::class)`.
- **Required V.2 Touchpoints:**
  - Casts:
    ```php
    protected $casts = [
        'pool_deduction_breakdown' => 'array',
        'redeemed_at'              => 'datetime',
    ];
    ```

### 2.3 New Model: `app/Domain/Voucher/Models/VoucherAffiliate.php` (or `app/Models/VoucherAffiliate.php`)
- **Required Model Definition:**
  - Table: `voucher_affiliates`
  - Traits: `HasFactory`, `HasUuids`
  - Fillable: `['voucher_id', 'user_id', 'affiliate_code', 'usage_count', 'is_active']`
  - Casts: `['is_active' => 'boolean', 'usage_count' => 'integer']`
  - Relationships:
    - `voucher()`: `belongsTo(Voucher::class)`
    - `user()`: `belongsTo(User::class)`

### 2.4 `app/Domain/Commerce/Models/ProductPrice.php`
- **Current State:**
  - Table: `product_prices` (UUID primary key, soft deletes).
  - Existing columns: `id`, `product_variant_id`, `channel_id`, `base_price`, `dpp_amount`, `ppn_amount`, `start_date`, `created_at`, `updated_at`, `deleted_at`.
- **Required V.2 Touchpoints:**
  - Casts:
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
  - Computed Margin Accessor:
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

### 2.5 Database Migrations Required (Non-Destructive)
1. **`add_pools_to_product_prices_table.php`**:
   ```php
   Schema::table('product_prices', function (Blueprint $table) {
       $table->integer('marketing_pool')->default(0)->after('ppn_amount');
       $table->integer('campaign_pool')->default(0)->after('marketing_pool');
       $table->integer('license_pool')->default(0)->after('campaign_pool');
       $table->integer('transaction_fee_pool')->default(0)->after('license_pool');
   });
   ```
2. **`add_pool_columns_to_vouchers_table.php`**:
   ```php
   Schema::table('vouchers', function (Blueprint $table) {
       $table->json('pool_allocations')->nullable()->after('discount_amount');
       $table->string('match_condition', 10)->default('any')->after('pool_allocations');
       $table->boolean('is_pool_based')->default(false)->after('match_condition');
   });
   ```
3. **`create_voucher_affiliates_table.php`**:
   ```php
   Schema::create('voucher_affiliates', function (Blueprint $table) {
       $table->uuid('id')->primary();
       $table->uuid('voucher_id');
       $table->uuid('user_id');
       $table->string('affiliate_code', 100)->unique();
       $table->integer('usage_count')->default(0);
       $table->boolean('is_active')->default(true);
       $table->timestamps();

       $table->foreign('voucher_id')->references('id')->on('vouchers')->onDelete('cascade');
       $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
       $table->unique(['voucher_id', 'user_id']);
   });
   ```
4. **`add_pool_deduction_breakdown_to_voucher_redemptions_table.php`**:
   ```php
   Schema::table('voucher_redemptions', function (Blueprint $table) {
       $table->json('pool_deduction_breakdown')->nullable()->after('amount');
   });
   ```

---

## 3. Commission Architecture & Waterfall Analysis

### 3.1 Current Waterfall Analysis (`PrepareCheckoutAction.php`)
- **Location:** `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (lines 891–948)
- **Current Logic:**
  ```php
  // Lines 916-935:
  $remainingVoucherAfterReferral = $totalVoucherValue;

  if ($referralCode && !$isUpgrade) {
      try {
          $commissionReferral = app(InitializeReferralCommissionAction::class)->execute(
              $transaction,
              $totalVoucherValue, // <--- Passes FULL voucher value
              $referralCode
          );
          // Waterfall remainder:
          $remainingVoucherAfterReferral = max(0, $totalVoucherValue - (int) ($commissionReferral?->raw_commission ?? 0));
      } catch (\Throwable $e) { ... }
  }

  // Lines 937-948:
  try {
      app(InitializeFeedbackSessionCommissionAction::class)->execute(
          $transaction,
          $variant,
          $remainingVoucherAfterReferral // <--- Receives whatever spilled over
      );
  } catch (\Throwable $e) { ... }
  ```
- **Flaws in Current Waterfall:**
  1. Referral commission is **always penalized first**, even if the voucher discount was intended as an institutional platform promotion (e.g. funded from margin or campaign).
  2. If voucher value exceeds raw referral commission, the remainder spills into practitioner fee (`feedback_session_commission`), penalizing doctors/counselors without policy controls.
  3. Platform margin only implicitly absorbs whatever voucher value was left after exhausting all commissions.

### 3.2 Commission Actions Details

#### A. `InitializeReferralCommissionAction.php`
- **Location:** `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php`
- **Signature:** `execute(Transaction $transaction, int $voucherValue, string $referralCode): ?CommissionReferral`
- **Current Calculation (Lines 76–86):**
  ```php
  $rawCommission = $this->resolveCommissionRuleValueAction->execute(
      userId:                   $affiliatorId,
      masterPractitionerTierId: $masterPractitionerTierId,
      productVariantIds:        $productVariantIds,
      actionType:               'referral',
      grossPrice:               $totalGrossPrice,
      netProfit:                $totalNetProfit
  );

  $totalCommission = max(0, $rawCommission - $voucherValue);
  ```
- **V.2 Refactoring Touchpoint:**
  - Introduce explicit `$marketingPoolDeducted` parameter (or accept deduction amount):
    ```php
    public function execute(
        Transaction $transaction,
        int $marketingPoolDeducted,
        string $referralCode,
        bool $isLegacy = false
    ): ?CommissionReferral
    ```
  - For V.2 pool-based vouchers:
    `$totalCommission = max(0, $rawCommission - $marketingPoolDeducted);`
  - For legacy vouchers:
    Fallback to `$voucherValue`.

#### B. `InitializeFeedbackSessionCommissionAction.php`
- **Location:** `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php`
- **Signature:** `execute(Transaction $transaction, ProductVariant $productVariant, int $remainingVoucherAfterReferral): void`
- **Current Calculation (Lines 92–99):**
  ```php
  $rawCommission = $this->resolveCommissionRuleValueAction->execute(
      userId:                   $practitionerId,
      masterPractitionerTierId: $practitionerTierId,
      productVariantIds:        $productVariantIds,
      actionType:               'feedback_session',
      grossPrice:               $totalGrossPrice,
      netProfit:                $totalNetProfit,
  );

  $commissionAmount = max(0, $rawCommission - $remainingVoucherAfterReferral);
  ```
- **V.2 Refactoring Touchpoint:**
  - Introduce explicit `$licensePoolDeducted` parameter:
    ```php
    public function execute(
        Transaction $transaction,
        ProductVariant $productVariant,
        int $licensePoolDeducted,
        bool $isLegacy = false
    ): void
    ```
  - For V.2 pool-based vouchers:
    `$commissionAmount = max(0, $rawCommission - $licensePoolDeducted);`
  - For legacy vouchers:
    Fallback to `$remainingVoucherAfterReferral`.

#### C. `ResolveCommissionRuleValueAction.php`
- **Location:** `app/Domain/Commission/Actions/ResolveCommissionRuleValueAction.php`
- **Role:** Evaluates commission hierarchy (User-specific [score 100] > Practitioner Tier [score 50] > Generic/Global [score 10] + Product Variant Bonus [score 5]) and computes nominal value based on `gross_price` or `net_profit`.
- **V.2 Role:** Remains the single source of truth for resolving `$rawCommission`. In addition, this action's logic will be leveraged by `ValidateCommissionRulePoolCeilingAction` to evaluate whether any configured rule exceeds the product variant's `marketing_pool` or `license_pool`.

#### D. `CommissionRule.php`
- **Location:** `app/Domain/Commission/Models/CommissionRule.php`
- **Columns:** `id`, `name`, `product_variant_id`, `user_id`, `master_practitioner_tier_id`, `action_type` ('referral'|'feedback_session'), `calculation_base` ('gross_price'|'net_profit'), `value_type` ('nominal'|'percentage'), `value`, `is_active`.
- **V.2 Invariant Constraints:**
  - For `action_type = 'referral'`: Resolved rule nominal value must not exceed `product_price.marketing_pool`.
  - For `action_type = 'feedback_session'`: Resolved rule nominal value must not exceed `product_price.license_pool`.

---

## 4. Pool-Based Cascade Engine (`ApplyPoolBasedVoucherDeductionAction`)

A dedicated domain action is recommended to encapsulate the V.2 pool deduction mathematics and keep `PrepareCheckoutAction` lean.

### 4.1 Input & Data Structure
- **Voucher Snapshot (`vouchers.pool_allocations`):**
  ```json
  {
    "variant-uuid-1": {
      "marketing_pool":       { "type": "nominal", "value": 30000 },
      "campaign_pool":        { "type": "percent", "value": 100 },
      "license_pool":         { "type": "nominal", "value": 0 },
      "transaction_fee_pool": { "type": "nominal", "value": 0 },
      "margin":               { "type": "nominal", "value": 20000 }
    }
  }
  ```

### 4.2 Algorithm Execution
1. **Match Condition Evaluation:**
   - If `match_condition === 'all'`, verify that every variant ID in `pool_allocations` is present in the transaction cart. If any is missing, voucher cannot be applied.
   - If `match_condition === 'any'`, voucher applies to any matching item in the cart.
2. **Per-Item Pool Resolution:**
   - For each matching item in transaction:
     - Read product's `ProductPrice` pools (`marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool`, computed `margin`).
     - Resolve mixed units (if type is `percent`, compute `(value / 100) * available_pool_amount`; if `nominal`, use `value`).
     - Cap each pool deduction to the available pool ceiling: `min(resolved_value, pool_ceiling)`.
3. **Aggregate Breakdown Output:**
   ```php
   [
       'total_discount' => 60000,
       'pool_breakdown' => [
           'marketing_pool'       => 30000,
           'campaign_pool'        => 30000,
           'license_pool'         => 0,
           'transaction_fee_pool' => 0,
           'margin'               => 0,
       ],
       'marketing_pool_deducted' => 30000,
       'license_pool_deducted'   => 0,
   ]
   ```
4. **Checkout Injection:**
   - Total discount is deducted from transaction total.
   - `marketing_pool_deducted` is passed to `InitializeReferralCommissionAction`.
   - `license_pool_deducted` is passed to `InitializeFeedbackSessionCommissionAction`.
   - `pool_breakdown` is saved to `VoucherRedemption::create(['pool_deduction_breakdown' => $poolBreakdown])`.

---

## 5. Admin UI & Controller Touchpoints

### 5.1 Admin Pricing UI: `resources/views/pages/master-product/_variant-management.blade.php`
- **Location:** Line 469 (`#form-pricing`) and Line 1530 (`$('#form-pricing').on('submit', ...)`).
- **Existing Fields:** `base_price`, `dpp_amount`, `ppn_amount`.
- **V.2 Extensions:**
  - Add pool input fields:
    - `marketing_pool` (Nominal Rp)
    - `campaign_pool` (Nominal Rp)
    - `license_pool` (Nominal Rp)
    - `transaction_fee_pool` (Nominal Rp)
  - Add live computed `Margin` display: `base_price - (marketing_pool + campaign_pool + license_pool + transaction_fee_pool)`.
  - JS validation: If margin < 0, show red alert and disable submit button.
- **Backend Controller:** `app/Http/Controllers/Admin/AdminVariantPriceController.php`
  - Update validation in `store()`:
    ```php
    'marketing_pool'       => 'nullable|integer|min:0',
    'campaign_pool'        => 'nullable|integer|min:0',
    'license_pool'         => 'nullable|integer|min:0',
    'transaction_fee_pool' => 'nullable|integer|min:0',
    ```
  - Cross-validation: Check if `CommissionRule` for this variant exceeds the pool. If so, return warning message in JSON response.

### 5.2 Unified Voucher Form UI: `resources/views/pages/voucher/voucher.blade.php`
- **Existing Files:**
  - General vouchers: `resources/views/pages/voucher/voucher.blade.php` (`AdminVoucherController.php`)
  - Affiliate vouchers: `resources/views/pages/referral/voucher/referral-voucher.blade.php` (`AdminReferralVoucherController.php`)
- **V.2 Unified Form Enhancements in `voucher.blade.php`:**
  - **Affiliate Association Toggle & Multi-Select:**
    - Checkbox: "Kaitkan dengan Afiliator".
    - Searchable multi-select for affiliates (`users` with affiliator role).
    - Auto-generated preview of suffix codes (e.g. `KODE-NAMA`).
  - **Match Condition Radio:**
    - "Berlaku untuk salah satu produk (Any)" vs "Wajib semua produk dalam satu transaksi (All)".
  - **Per-Product Pool Allocation Matrix:**
    - For each selected product variant:
      - Display available pools (`Campaign`, `Marketing`, `License`, `Margin`).
      - Input fields for each pool with toggle: `Rp` (nominal) vs `%` (percent).
      - Live calculation of total discount.
  - **Severity Warning Callouts:**
    - Green: Campaign pool deduction (safe).
    - Blue: Marketing pool deduction ("Komisi affiliator akan berkurang").
    - Amber Card: License pool deduction ("Payout praktisi akan berkurang dari Rp X menjadi Rp Y").
    - Red Blocker: Margin negative or pool sum > base price (Save disabled).

### 5.3 Simulation Endpoint: `VoucherPoolSimulationAction`
- **New Route:** `POST /api/admin/vouchers/simulate-pools` (in `routes/web.php` or `routes/api.php`)
- **Controller Action:** Simulates pool deductions given a payload of `variant_ids` and proposed `allocations`.
- Returns computed breakdown, commission before/after deltas, and warning flags.

---

## 6. Legacy Voucher Isolation Strategy

To prevent historical inconsistency and accidental reactivation of non-pool vouchers:

1. **Database Flag:**
   - Existing vouchers in `vouchers` table default to `is_pool_based = false`.
   - Migration executes:
     `UPDATE vouchers SET is_pool_based = 0, status = 'inactive' WHERE pool_allocations IS NULL;`
2. **Admin UI Guard (`AdminVoucherController.php` & `VoucherRepository.php`):**
   - In `update()` method:
     ```php
     if (!$voucher->is_pool_based && $request->input('status') === 'active') {
         return response()->json([
             'status'  => false,
             'message' => 'Voucher legacy tidak dapat diaktifkan kembali. Silakan buat voucher baru dengan skema pool allocation V.2.'
         ], 422);
     }
     ```
   - In DataTable: Display badge `<span class="badge badge-light-danger">Legacy (Non-aktif)</span>` vs `<span class="badge badge-light-success">V.2 Pool</span>`.
3. **Checkout Guard (`PrepareCheckoutAction.php` & `VoucherService.php`):**
   - Vouchers with `status = 'inactive'` are already rejected at checkout entry.
   - For backwards compatibility during tests or fallback, if an active legacy voucher is processed, execute the existing waterfall branch.
4. **Historical Immutability:**
   - Existing rows in `voucher_redemptions` retain `pool_deduction_breakdown = null` and require no destructive schema migration.

---

## 7. Existing Tests & Safe Verification Framework

### 7.1 Existing Test Suite Inventory
- `tests/Unit/Domain/Commission/Actions/InitializeReferralCommissionActionTest.php` (5 tests passing)
- `tests/Unit/Domain/Commission/Actions/InitializeFeedbackSessionCommissionActionTest.php` (3 tests passing)
- `tests/Unit/Domain/Commission/Actions/ResolveCommissionRuleValueActionTest.php`
- `tests/Unit/Domain/Commission/Actions/Admin/CreateCommissionRuleActionTest.php`
- `tests/Unit/Domain/Commission/Actions/Admin/UpdateCommissionRuleActionTest.php`
- `tests/Unit/Domain/Voucher/Actions/UpdateAffiliateVoucherActionTest.php`

### 7.2 Database Safety & Test Execution Rules
- **Environment Discovery:**
  - `phpunit.xml` lines 24–25 show SQLite in-memory database connection is disabled (`<!-- <env name="DB_CONNECTION" value="sqlite"/> -->`).
  - Tests run against the application's active MySQL connection configured in `.env`.
- **STRICT SAFETY CONSTRAINT:**
  - **NEVER** run `php artisan migrate:fresh`, `php artisan db:wipe`, or `php artisan migrate:reset`.
- **Test Pattern:**
  - All existing domain tests use Mockery with partial mocks on extracted protected methods (`findUserConfig`, `getWallet`, `createCommission`, `getPractitioner`).
  - New tests for V.2 must follow this exact pattern: pure unit testing with Mockery and `TestCase`, guaranteeing 0% database side-effects.
- **Verified Execution Command:**
  ```powershell
  php artisan test tests/Unit/Domain/Commission/Actions/InitializeReferralCommissionActionTest.php
  php artisan test tests/Unit/Domain/Commission/Actions/InitializeFeedbackSessionCommissionActionTest.php
  ```
  Both test suites were executed during investigation and completed in ~2.5 seconds with 100% green pass and zero DB mutation.

---

## 8. Implementation Touchpoints Matrix

| Phase | Component | File Path | Type | Action Required |
|---|---|---|---|---|
| **P1** | Database Migration | `database/migrations/*_add_pools_to_product_prices_table.php` | New File | Add `marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool` |
| **P1** | Database Migration | `database/migrations/*_add_pool_columns_to_vouchers_table.php` | New File | Add `pool_allocations`, `match_condition`, `is_pool_based` |
| **P1** | Database Migration | `database/migrations/*_create_voucher_affiliates_table.php` | New File | Create multi-affiliate pivot table |
| **P1** | Database Migration | `database/migrations/*_add_pool_deduction_breakdown_to_voucher_redemptions_table.php` | New File | Add `pool_deduction_breakdown` JSON |
| **P1** | Model | `app/Domain/Commerce/Models/ProductPrice.php` | Modify | Add pool casts and `getMarginAttribute()` |
| **P1** | Model | `app/Models/Voucher.php` | Modify | Add `pool_allocations`, `is_pool_based` casts, `affiliates()` relation |
| **P1** | Model | `app/Models/VoucherRedemption.php` | Modify | Add `pool_deduction_breakdown` cast |
| **P1** | Model | `app/Domain/Voucher/Models/VoucherAffiliate.php` | New File | New pivot model |
| **P2** | Action | `app/Domain/Commerce/Actions/Admin/SetVariantPriceAction.php` | Modify | Persist pool values to `ProductPrice` |
| **P2** | Controller | `app/Http/Controllers/Admin/AdminVariantPriceController.php` | Modify | Validate pool fields and margin ≥ 0, check CommissionRule ceilings |
| **P2** | Blade View | `resources/views/pages/master-product/_variant-management.blade.php` | Modify | Add pool input fields and real-time JS margin calculation |
| **P3** | Action | `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php` | New File | Compute live deductions and commission deltas |
| **P3** | Service | `app/Services/VoucherService.php` | Modify | Update `check()` and `getAmountByProduct()` to support pool allocations |
| **P3** | Controller | `app/Http/Controllers/Admin/AdminVoucherController.php` | Modify | Handle unified voucher CRUD, simulate-pools endpoint, legacy guard |
| **P3** | Blade View | `resources/views/pages/voucher/voucher.blade.php` | Modify | Unified voucher creation modal, affiliate multi-select, pool matrix UI |
| **P4** | Action | `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php` | New File | Compute item pool deductions and build breakdown |
| **P4** | Action | `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` | Modify | Replace hardcoded waterfall with pool-based cascade |
| **P4** | Action | `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php` | Modify | Accept `$marketingPoolDeducted` |
| **P4** | Action | `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php` | Modify | Accept `$licensePoolDeducted` |
| **P5** | Migration/Seeder | `database/migrations/*_deactivate_legacy_vouchers.php` | New File | Set legacy vouchers `is_pool_based = false, status = 'inactive'` |
| **P6** | Tests | `tests/Unit/Domain/Voucher/Actions/ApplyPoolBasedVoucherDeductionActionTest.php` | New File | Unit test pool calculation engine |
| **P6** | Tests | `tests/Unit/Domain/Commission/Actions/InitializeReferralCommissionActionTest.php` | Modify | Test marketing pool deduction |
| **P6** | Tests | `tests/Unit/Domain/Commission/Actions/InitializeFeedbackSessionCommissionActionTest.php` | Modify | Test license pool deduction |
