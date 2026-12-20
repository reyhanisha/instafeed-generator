# Handoff Report: Milestone M3 Checkout Engine & Voucher Redemption Breakdown Investigation

## 1. Observation

### 1.1 Database Schema & `voucher_redemptions` Migration
- Existing migrations for `voucher_redemptions` in `database/migrations/`:
  - `2024_07_22_085639_create_voucher_redemptions_table.php`:
    ```php
    Schema::create('voucher_redemptions', function (Blueprint $table) {
        $table->uuid('id')->primary();
        $table->uuid('voucher_id');
        $table->uuid('user_id');
        $table->uuid('transaction_id');
        $table->timestamp('redeemed_at');
        $table->timestamps();
        ...
    });
    ```
  - `2024_10_23_083324_add_amount_in_voucher_redemptions_table.php`:
    ```php
    Schema::table('voucher_redemptions', function (Blueprint $table) {
        $table->integer('amount')->after('transaction_id');
    });
    ```
  - Result of `grep_search` across `database/migrations`: **Column `pool_deduction_breakdown` does NOT exist in any migration.**
- Model `app/Models/VoucherRedemption.php`:
  ```php
  class VoucherRedemption extends Model
  {
      use HasFactory, HasUuids;

      protected $guarded = ['id'];
      ...
  }
  ```
  - Observation: `VoucherRedemption` has **NO `$casts` defined**. It lacks `'pool_deduction_breakdown' => 'array'`.

### 1.2 Checkout Lifecycle in `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`
- Voucher Resolution & Timing (Lines 435–545):
  - Line 489–495: `1 transaction = 1 voucher` invariant:
    ```php
    if ($affiliateVoucher) {
        $manualVoucher       = null;
        $manualVoucherAmount = 0;
    }
    $voucher = $affiliateVoucher ?? $manualVoucher;
    ```
  - Lines 520–545: Voucher amount is calculated **before** transaction creation to calculate subtotal, total, and gateway charges:
    ```php
    $subTotal = $priceResult->finalPrice - $voucherAmount;
    if ($subTotal < 0) $subTotal = 0;
    $totalCalc = $this->calculateCheckoutTotalAction->execute($subTotal + $adminFee, $dto->paymentChannelCode);
    $total = $totalCalc['total'];
    ```
  - Line 690–715: Xendit payment link creation uses `$total` and `$subTotal`.
- Transaction & Item Creation inside `DB::transaction(...)` (Lines 717–830):
  - Line 756: `Transaction::create($transactionData)`
  - Lines 777–790, 810–823: `TransactionItem::create([ ... 'voucher_nominal' => ... ])`
- Voucher Redemption Record Creation (Lines 894–915):
  - Currently saves only `voucher_id`, `user_id`, `transaction_id`, `amount`, and `redeemed_at`:
    ```php
    VoucherRedemption::create([
        'voucher_id'     => $manualVoucher->id,
        'user_id'        => $user->id,
        'transaction_id' => $transaction->id,
        'amount'         => $manualVoucherAmount,
        'redeemed_at'    => Carbon::parse(now())->format('Y-m-d H:i:s'),
    ]);
    ```
- Existing Commission Waterfall (Lines 916–948):
  - Currently implements a sequential waterfall where the voucher first absorbs referral commission, and only the remainder absorbs feedback session commission:
    ```php
    $remainingVoucherAfterReferral = $totalVoucherValue;

    if ($referralCode && !$isUpgrade) {
        try {
            $commissionReferral = app(InitializeReferralCommissionAction::class)->execute(
                $transaction,
                $totalVoucherValue,
                $referralCode
            );
            $remainingVoucherAfterReferral = max(0, $totalVoucherValue - (int) ($commissionReferral?->raw_commission ?? 0));
        } catch (\Throwable $e) { ... }
    }

    try {
        app(InitializeFeedbackSessionCommissionAction::class)->execute(
            $transaction,
            $variant,
            $remainingVoucherAfterReferral,
        );
    } catch (\Throwable $e) { ... }
    ```

### 1.3 Commission Action Signatures
- `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php` (Lines 26–30, 76):
  ```php
  public function execute(
      Transaction $transaction,
      int $voucherValue,
      string $referralCode
  ): ?CommissionReferral
  ...
  $totalCommission = max(0, $rawCommission - $voucherValue);
  ```
- `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php` (Lines 40–44, 93):
  ```php
  public function execute(
      Transaction $transaction,
      ProductVariant $productVariant,
      int $remainingVoucherAfterReferral,
  ): void
  ...
  $commissionAmount = max(0, $rawCommission - $remainingVoucherAfterReferral);
  ```

### 1.4 Test Suite Oracle & Assertions in `tests/Feature/VoucherSchemeV2/`
- Test Harness `tests/Feature/VoucherSchemeV2/Support/VoucherSchemeV2TestHarness.php`:
  - Lines 324–361: `applyCheckoutPoolDeduction(array $cartItems, array $voucherSnapshot): array`:
    ```php
    return [
        'total_deducted' => $totalDeducted,
        'pool_deduction_breakdown' => $breakdown,
        'item_breakdowns' => $itemBreakdowns,
    ];
    ```
  - Breakdown keys: `marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool`, `margin`.
  - Test assertions across `Tier1FeatureCoverageTest.php` (lines 530–585), `Tier2BoundaryCornerCasesTest.php` (lines 410–465), `Tier3CrossFeatureCombinationsTest.php` (lines 60–70, 155–175), `Tier4RealWorldWorkloadsTest.php` (lines 90–110, 185–195):
    - `$this->assertSame(15000, $deduction['pool_deduction_breakdown']['marketing_pool']);`
    - `$this->assertSame(60000, $deduction['pool_deduction_breakdown']['license_pool']);`
    - `$effectiveReferral = max(0, $rawReferral - $marketingPoolDeducted);`
    - `$effectiveFee = max(0, $rawPractitionerFee - $licensePoolDeducted);`
    - `campaign_pool` and `margin` deductions absorb their own shares and DO NOT reduce referral or practitioner commissions.
    - Historical redemption records have `pool_deduction_breakdown = null`.

### 1.5 Legacy Voucher Guard & Deactivation
- `tests/Feature/VoucherSchemeV2/Support/VoucherSchemeV2TestHarness.php`:
  - Line 374: `canReactivateLegacyVoucher(bool $isPoolBased, string $desiredStatus): bool` returns `false` if `!$isPoolBased && $desiredStatus === 'active'`.
- `app/Http/Controllers/Admin/AdminVoucherController.php`:
  - Lines 205–209: The update method validates `status => ['required', Rule::in(['active', 'inactive'])]`, but does not currently check if `!$existingVoucher->is_pool_based`.

---

## 2. Logic Chain

1. **Database Persistence Requirement (F09, F20):**
   - Observation 1.1 reveals `voucher_redemptions` has no `pool_deduction_breakdown` column and no Eloquent array cast.
   - PRD §5.4 and §9.1 item 1.4 require:
     ```sql
     ALTER TABLE voucher_redemptions ADD COLUMN pool_deduction_breakdown JSON NULL AFTER amount;
     ```
   - Therefore, a non-destructive migration `database/migrations/2026_10_02_000004_add_pool_deduction_breakdown_to_voucher_redemptions_table.php` must be created with defensive `Schema::hasColumn` checks.
   - `app/Models/VoucherRedemption.php` must define `protected $casts = ['pool_deduction_breakdown' => 'array'];`.

2. **Deduction Calculation Lifecycle in Checkout (F17):**
   - Observation 1.2 proves `$voucherAmount` must be evaluated **before** `DB::transaction(...)` and before payment gateway link generation, because `$subTotal`, `$adminFee`, `$gatewayFee`, and `$total` determine the payment payload.
   - Therefore, `ApplyPoolBasedVoucherDeductionAction` must be invoked prior to transaction persistence.
   - Input arguments must accept cart item structures (either cart arrays `[['product_variant_id' => ..., 'quantity' => ...]]` or collection of items) and the voucher instance or snapshot.
   - It cannot require a persisted `Transaction` model as a mandatory argument for price calculation.

3. **Pool Allocation Resolution & Units (Nominal vs Percent):**
   - Observation 1.4 and `VoucherPoolSimulationAction` demonstrate snapshot structure:
     - Each entry can be nominal (`['type' => 'nominal', 'value' => 20000]` or integer `20000`).
     - Or percentage (`['type' => 'percent', 'value' => 50]`), which resolves against the variant's pool capacity.
   - Each pool deduction multiplies by the item quantity (`$val * $qty`).
   - The result provides:
     - `total_deducted`: sum across all pools and items.
     - `pool_deduction_breakdown`: aggregated deduction per pool (`marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool`, `margin`).
     - `item_breakdowns`: per-variant itemization.

4. **Commission Deduction Cascade Elimination (F18, F19):**
   - Observations 1.2 and 1.3 show the current system cascades voucher deductions: `referral -> remainder -> feedback session`.
   - PRD §4.2, §6.4 and tests mandate that for pool-based vouchers (`$voucher->is_pool_based`):
     - Referral commission reduction is governed strictly by `marketing_pool_deducted`:
       `effective_referral_commission = max(0, raw_referral - marketing_pool_deducted)`.
     - Practitioner (feedback session) commission reduction is governed strictly by `license_pool_deducted`:
       `effective_practitioner_commission = max(0, raw_practitioner - license_pool_deducted)`.
     - `campaign_pool` and `margin` deductions absorb their own shares and DO NOT reduce commissions.
   - Because `InitializeReferralCommissionAction::execute($transaction, $voucherValue, $referralCode)` calculates `max(0, $raw - $voucherValue)`, passing `$marketingPoolDeducted` as the 2nd argument cleanly produces the exact required commission without breaking the action signature.
   - Because `InitializeFeedbackSessionCommissionAction::execute($transaction, $productVariant, $remainingVoucher)` calculates `max(0, $raw - $remainingVoucher)`, passing `$licensePoolDeducted` as the 3rd argument cleanly produces the exact required practitioner commission without breaking the action signature.

5. **Legacy Voucher Isolation & Backward Compatibility (F21, F22):**
   - When `$voucher === null || !$voucher->is_pool_based`:
     - Run existing legacy calculation (`voucherService->getAmountByProduct(...)`).
     - Pass legacy waterfall values to commission actions.
     - Save `pool_deduction_breakdown = null` in `VoucherRedemption`.
   - `AdminVoucherController` must reject reactivation requests (`status = 'active'`) when `$voucher->is_pool_based === false`.
   - A non-destructive data migration or command `database/migrations/2026_10_02_000005_deactivate_legacy_vouchers.php` safely updates existing legacy vouchers to `status = 'inactive'`.

---

## 3. Caveats

1. **Non-Destructive DB Invariant:**
   - Under no circumstances should `migrate:fresh` or `db:wipe` be run.
   - All migrations must use `if (!Schema::hasColumn(...))` checks.
2. **Transaction Timing:**
   - Because deduction calculation runs before transaction creation, and redemption persistence runs after transaction creation, `ApplyPoolBasedVoucherDeductionAction` should return a result object / DTO that can be held in scope and passed to the persistence block.
3. **Cart Item Input Heterogeneity:**
   - Single-item checkout passes `productVariantId` from `PrepareCheckoutDTO`.
   - Bundle checkout passes prorated items from `ProrateBundlePriceAction`.
   - The deduction action must seamlessly accept both formats.

---

## 4. Conclusion & Actionable Design

### 4.1 Component Blueprint

#### Component A: Migration `2026_10_02_000004_add_pool_deduction_breakdown_to_voucher_redemptions_table.php`
```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('voucher_redemptions', function (Blueprint $table) {
            if (!Schema::hasColumn('voucher_redemptions', 'pool_deduction_breakdown')) {
                $table->json('pool_deduction_breakdown')->nullable()->after('amount');
            }
        });
    }

    public function down(): void
    {
        Schema::table('voucher_redemptions', function (Blueprint $table) {
            if (Schema::hasColumn('voucher_redemptions', 'pool_deduction_breakdown')) {
                $table->dropColumn('pool_deduction_breakdown');
            }
        });
    }
};
```

#### Component B: Model Update `app/Models/VoucherRedemption.php`
Add `$casts`:
```php
    protected $casts = [
        'pool_deduction_breakdown' => 'array',
    ];
```

#### Component C: DTO `app/Domain/Commerce/DTOs/PoolDeductionResultDTO.php`
Implements `\ArrayAccess` to ensure 100% interoperability with both array-based test assertions and typed object-based callers:
```php
namespace App\Domain\Commerce\DTOs;

use ArrayAccess;

class PoolDeductionResultDTO implements ArrayAccess
{
    public function __construct(
        public readonly int $totalDeducted,
        public readonly int $marketingPoolDeducted,
        public readonly int $campaignPoolDeducted,
        public readonly int $licensePoolDeducted,
        public readonly int $transactionFeePoolDeducted,
        public readonly int $marginDeducted,
        public readonly array $poolDeductionBreakdown,
        public readonly array $itemBreakdowns,
    ) {}

    public function toArray(): array
    {
        return [
            'total_deducted' => $this->totalDeducted,
            'pool_deduction_breakdown' => $this->poolDeductionBreakdown,
            'item_breakdowns' => $this->itemBreakdowns,
        ];
    }

    public function offsetExists(mixed $offset): bool
    {
        return array_key_exists($offset, $this->toArray());
    }

    public function offsetGet(mixed $offset): mixed
    {
        return $this->toArray()[$offset] ?? null;
    }

    public function offsetSet(mixed $offset, mixed $value): void {}
    public function offsetUnset(mixed $offset): void {}
}
```

#### Component D: Action `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`
```php
namespace App\Domain\Commerce\Actions;

use App\Domain\Commerce\DTOs\PoolDeductionResultDTO;
use App\Domain\Commerce\Models\ProductPrice;
use App\Models\Voucher;
use Illuminate\Support\Collection;

class ApplyPoolBasedVoucherDeductionAction
{
    public function execute(
        array|Collection $cartItems,
        Voucher|array $voucherOrSnapshot
    ): PoolDeductionResultDTO {
        $snapshot = $voucherOrSnapshot instanceof Voucher
            ? ($voucherOrSnapshot->pool_allocations ?? [])
            : ($voucherOrSnapshot['pool_allocations'] ?? $voucherOrSnapshot);

        $breakdown = [
            'marketing_pool' => 0,
            'campaign_pool' => 0,
            'license_pool' => 0,
            'transaction_fee_pool' => 0,
            'margin' => 0,
        ];
        $totalDeducted = 0;
        $itemBreakdowns = [];

        $normalizedItems = $cartItems instanceof Collection ? $cartItems->all() : $cartItems;

        foreach ($normalizedItems as $item) {
            $variantId = is_array($item)
                ? (string) ($item['product_variant_id'] ?? $item['variant_id'] ?? '')
                : (string) ($item->product_variant_id ?? '');

            $qty = is_array($item)
                ? max(1, (int) ($item['quantity'] ?? $item['qty'] ?? 1))
                : max(1, (int) ($item->qty ?? $item->quantity ?? 1));

            if (empty($variantId) || !isset($snapshot[$variantId])) {
                continue;
            }

            $alloc = $snapshot[$variantId];
            $itemTotal = 0;
            $perItem = [];

            foreach (['marketing_pool', 'campaign_pool', 'license_pool', 'transaction_fee_pool', 'margin'] as $p) {
                $config = $alloc[$p] ?? 0;
                $val = 0;

                if (is_array($config)) {
                    if (($config['type'] ?? 'nominal') === 'percent') {
                        $price = ProductPrice::where('product_variant_id', $variantId)
                            ->whereNull('deleted_at')
                            ->latest()
                            ->first();
                        $capacity = $price ? (int) ($price->{$p} ?? 0) : 0;
                        $val = (int) round($capacity * (($config['value'] ?? 0) / 100));
                    } else {
                        $val = (int) ($config['value'] ?? 0);
                    }
                } else {
                    $val = (int) $config;
                }

                $deducted = $val * $qty;
                $breakdown[$p] += $deducted;
                $perItem[$p] = $deducted;
                $itemTotal += $deducted;
            }

            $perItem['total'] = $itemTotal;
            $totalDeducted += $itemTotal;
            $itemBreakdowns[$variantId] = $perItem;
        }

        return new PoolDeductionResultDTO(
            totalDeducted: $totalDeducted,
            marketingPoolDeducted: $breakdown['marketing_pool'],
            campaignPoolDeducted: $breakdown['campaign_pool'],
            licensePoolDeducted: $breakdown['license_pool'],
            transactionFeePoolDeducted: $breakdown['transaction_fee_pool'],
            marginDeducted: $breakdown['margin'],
            poolDeductionBreakdown: $breakdown,
            itemBreakdowns: $itemBreakdowns,
        );
    }
}
```

#### Component E: Integration in `PrepareCheckoutAction.php`
1. Inject `ApplyPoolBasedVoucherDeductionAction` into constructor.
2. In voucher calculation branch:
   - If `$voucher && $voucher->is_pool_based`:
     - Call `$poolDeduction = $this->applyPoolBasedVoucherDeductionAction->execute($cartItems, $voucher)`.
     - Set `$voucherAmount = $poolDeduction->totalDeducted`.
   - Else: Keep legacy branch.
3. In `DB::transaction(...)`:
   - Persist `'pool_deduction_breakdown' => $poolDeduction?->poolDeductionBreakdown` on `VoucherRedemption`.
   - Call `InitializeReferralCommissionAction::execute($transaction, $poolDeduction->marketingPoolDeducted, $referralCode)`.
   - Call `InitializeFeedbackSessionCommissionAction::execute($transaction, $variant, $poolDeduction->licensePoolDeducted)`.

#### Component F: Legacy Voucher Deactivation & Guard
1. Add migration `2026_10_02_000005_deactivate_legacy_vouchers.php`:
   ```php
   DB::table('vouchers')
       ->where('is_pool_based', false)
       ->update(['status' => 'inactive']);
   ```
2. In `AdminVoucherController::update`:
   Block reactivation if `$existingVoucher && !$existingVoucher->is_pool_based && $request->input('status') === 'active'`.

---

## 5. Verification Method

To verify Milestone M3 implementation independently:

1. **Database Schema Verification:**
   ```bash
   php artisan migrate
   ```
   Inspect columns on `voucher_redemptions`:
   Ensure `pool_deduction_breakdown` is type `json`, nullable.

2. **Automated Test Suite Verification (All Tiers):**
   ```bash
   # Tier 1: Checkout cascade and breakdown structure assertions
   php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php

   # Tier 2: Boundary cases (zero pools, price changed after creation)
   php artisan test tests/Feature/VoucherSchemeV2/Tier2BoundaryCornerCasesTest.php

   # Tier 3: Cross-feature combinations (cascade with match conditions and multi-affiliates)
   php artisan test tests/Feature/VoucherSchemeV2/Tier3CrossFeatureCombinationsTest.php

   # Tier 4: Real-world workloads (end-to-end checkout journeys)
   php artisan test tests/Feature/VoucherSchemeV2/Tier4RealWorldWorkloadsTest.php
   ```

3. **Invalidation Conditions:**
   - If `marketing_pool_deducted` reduces practitioner commission, or `license_pool_deducted` reduces referral commission, the test suite will fail.
   - If `campaign_pool` or `margin` deductions reduce any commissions, tests `test_t1_f33` and Tier 3 combinations will fail.
   - If `pool_deduction_breakdown` is omitted or not formatted as JSON on `VoucherRedemption`, `test_t1_f34` and `test_t1_f40` will fail.
   - If a legacy voucher can be reactivated, `test_t1_f38` will fail.
