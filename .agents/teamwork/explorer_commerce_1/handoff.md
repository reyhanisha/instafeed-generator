# Handoff Report: Commerce Domain Investigation for Voucher Scheme V.2

**Agent:** `explorer_commerce_1`  
**Working Directory:** `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_commerce_1`  
**Handoff Type:** Hard (Task Complete)  
**Date:** 2026-10-02  

---

## 1. Observation

1. **`ProductPrice` Model and Schema:**
   - Model located at `app/Domain/Commerce/Models/ProductPrice.php` (lines 1–34), uses `HasUuids` and `SoftDeletes`, table `product_prices`.
   - Existing columns in `product_prices`: `id`, `product_variant_id`, `channel_id`, `base_price`, `dpp_amount`, `ppn_amount`, `start_date`, `created_at`, `updated_at`, `deleted_at`.
   - Relevant migrations: `2026_02_23_092303_create_product_prices_table.php`, `2026_07_20_134302_add_dpp_to_product_prices_and_transaction_items_tables.php`, `2026_07_20_140806_add_ppn_to_product_prices_and_transaction_item_tables.php`.

2. **Price Management Flow & Admin UI:**
   - Route `admin.commerce.prices.store` maps to `AdminVariantPriceController::store` (`app/Http/Controllers/Admin/AdminVariantPriceController.php:14-56`) at endpoint `POST /admin/commerce/prices`.
   - Controller delegates to `SetVariantPriceAction::execute` (`app/Domain/Commerce/Actions/Admin/SetVariantPriceAction.php:29-57`) via `SetVariantPriceDTO` (`app/Domain/Commerce/DTOs/SetVariantPriceDTO.php:7-17`).
   - Admin UI form is in `resources/views/pages/master-product/_variant-management.blade.php`:
     - Tab `#tab_pricing` (line 458)
     - Form `#form-pricing` (line 469)
     - Existing inputs: `#base_price` (line 480), `#dpp_amount` (line 491), `#ppn_amount` (line 500)
     - JS drawer load hydration (lines 1152–1157)
     - JS submission via AJAX `sendFormAjax` (lines 1530–1534)
   - Variant data loaded for editing by `AdminProductVariantController::show` (`app/Http/Controllers/Admin/AdminProductVariantController.php:168-193`), which eager-loads `prices`.

3. **Checkout Orchestration (`PrepareCheckoutAction`):**
   - File: `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (lines 1–1040).
   - Price calculation: calls `CalculateFinalPriceAction->execute` (lines 80–88).
   - Voucher checks: checks `session('TM-voucher-co')` via `$this->voucherService->check(...)` (line 446) and `$this->voucherService->getAffiliateVoucherForProduct(...)` (line 479).
   - Strict 1-voucher policy: affiliate voucher overrides manual voucher (lines 492–495).
   - Transaction persistence: inside `DB::transaction` (lines 717–951), creates `Transaction`, `TransactionItem` (lines 777, 810), and `VoucherRedemption` (lines 896, 907).
   - Commission cascade (lines 916–948):
     ```php
     $remainingVoucherAfterReferral = $totalVoucherValue;
     if ($referralCode && !$isUpgrade) {
         $commissionReferral = app(InitializeReferralCommissionAction::class)->execute($transaction, $totalVoucherValue, $referralCode);
         $remainingVoucherAfterReferral = max(0, $totalVoucherValue - (int) ($commissionReferral?->raw_commission ?? 0));
     }
     app(InitializeFeedbackSessionCommissionAction::class)->execute($transaction, $variant, $remainingVoucherAfterReferral);
     ```

4. **Transaction & Redemption Data Models:**
   - `Transaction` (`app/Models/Transaction.php`): table `transaction`, relationships `transactionItems`, `redemptions`.
   - `TransactionItem` (`app/Models/TransactionItem.php`): table `transaction_item`, columns `price`, `dpp`, `ppn`, `sub_total`, `total`, `discount_nominal`, `voucher_nominal`.
   - `VoucherRedemption` (`app/Models/VoucherRedemption.php`): table `voucher_redemptions`, currently lacks `pool_deduction_breakdown`.

5. **Test Setup & Execution:**
   - `phpunit.xml` (lines 24–25): SQLite in-memory database configuration is commented out; test runner connects to active application database.
   - Non-destructive execution confirmed: running tests using `php artisan test <path>` works without invoking destructive migration commands.
   - `Tests\Unit\Domain\Commerce\Enums\PricingRuleEnumTest` passes in 0.36s (16 tests).
   - `Tests\Unit\Domain\Voucher\Actions\ResolveAffiliateReferralActionTest` passes in 3.46s (4 tests).
   - Existing feature tests (e.g. `CustomPageModelTest`) use `Illuminate\Foundation\Testing\DatabaseTransactions` to ensure automatic rollback after each test.

---

## 2. Logic Chain

1. **Financial Pools in ProductPrice (Observation 1 & 2):**
   - Because `product_prices` is the single source of truth for variant pricing and is queried during both drawer editing (`AdminProductVariantController::show`) and checkout (`PrepareCheckoutAction`), adding `marketing_pool`, `campaign_pool`, `license_pool`, and `transaction_fee_pool` to `product_prices` allows the financial pool budget to be stored per variant/channel directly alongside `base_price`.
   - Adding `getMarginAttribute()` to `ProductPrice` enables computing `margin = base_price - sum(pools)` dynamically, fulfilling R1.

2. **Admin Price Management (Observation 2):**
   - Since `_variant-management.blade.php` posts to `AdminVariantPriceController::store` via `SetVariantPriceDTO`, extending `SetVariantPriceDTO` and `SetVariantPriceAction` to handle the four pools will cleanly update the prices table.
   - Cross-validation with `CommissionRule` can be executed within `AdminVariantPriceController::store` by verifying that active rules for the variant do not exceed `marketing_pool` (for referral) or `license_pool` (for feedback_session).

3. **Checkout Transformation (Observation 3 & 4):**
   - Currently, `PrepareCheckoutAction` applies voucher discounts via a waterfall cascade where referral commission absorbs voucher first, and the remaining voucher reduces feedback session commission.
   - In Voucher Scheme V.2, this waterfall must be replaced by reading `voucher->pool_allocations`. By passing `marketing_pool_deducted` into `InitializeReferralCommissionAction` and `license_pool_deducted` into `InitializeFeedbackSessionCommissionAction`, the commission amounts are reduced directly from their designated pools without waterfall spillover, fulfilling R3.
   - Adding `pool_deduction_breakdown` to `voucher_redemptions` allows storing the exact per-pool deduction audit record for every redemption.

4. **Safety & Testability (Observation 5):**
   - Because `phpunit.xml` connects to the active database, any test touching the database must use `DatabaseTransactions` to prevent permanent state mutations or data wiping.
   - New unit tests for validation and deduction logic can be written without database access by mocking models or using pure domain actions with DTOs.

---

## 3. Caveats

- **Frontend JS Bundle Dependencies:** Metronic / Bootstrap drawer UI in `_variant-management.blade.php` relies on vanilla jQuery AJAX (`sendFormAjax`). Any dynamic simulation widgets must match this existing pattern rather than introducing heavy reactive frameworks.
- **Scope Exclusion:** Front-end checkout blade view (`checkout.blade.php`) and detailed voucher creation forms (`voucher.blade.php` and `referral-voucher.blade.php`) were reviewed for integration context, but detailed UI redesign belongs to the dedicated frontend/voucher tasks.

---

## 4. Conclusion

The Commerce domain architecture on `tm-web` is cleanly structured and well-suited for Voucher Scheme V.2. The implementation requires modifications across four primary components:
1. `ProductPrice.php` and related migration (adding 4 pool columns and computed margin).
2. `AdminVariantPriceController.php`, `SetVariantPriceAction.php`, `SetVariantPriceDTO.php`, and `_variant-management.blade.php` (capturing and validating pool configurations).
3. `PrepareCheckoutAction.php` (reading voucher pool snapshot, branching between pool-based and legacy vouchers, passing direct pool deductions to commission actions, and storing `pool_deduction_breakdown` on `VoucherRedemption`).
4. Non-destructive unit/feature tests scoped with `DatabaseTransactions` and Mockery.

Full technical details, method signatures, line numbers, and data structures are documented in `commerce_report.md`.

---

## 5. Verification Method

To independently verify the findings and safe execution harness:
1. **Inspect Report:** Read `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_commerce_1/commerce_report.md`.
2. **Verify Non-Destructive Test Runner:**
   Run the following scoped unit tests:
   ```powershell
   php artisan test tests/Unit/Domain/Commerce/Enums/PricingRuleEnumTest.php
   php artisan test tests/Unit/Domain/Voucher/Actions/ResolveAffiliateReferralActionTest.php
   ```
   Confirm that all tests execute and pass without issuing any migration or wipe commands.
3. **Verify File References:**
   Check that `app/Domain/Commerce/Models/ProductPrice.php`, `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`, and `resources/views/pages/master-product/_variant-management.blade.php` match the exact lines and structures cited in this report.
