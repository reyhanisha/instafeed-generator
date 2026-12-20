# Handoff Report — explorer_commission_1

**Milestone:** Voucher Scheme V.2 Codebase Investigation  
**Type:** Hard Handoff  
**Working Directory:** `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_commission_1`  
**Report Artifact:** `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_commission_1/commission_report.md`  

---

## 1. Observation

1. **Checkout Waterfall Execution:**
   - In `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` lines 916–948:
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
   - Direct observation: Referral commission absorbs `$totalVoucherValue` first without pool distinction. Any remaining voucher value after referral's raw commission spills over directly to reduce practitioner session commission.

2. **Referral Commission Deduction:**
   - In `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php` line 76:
     ```php
     $totalCommission = max(0, $rawCommission - $voucherValue);
     ```
     and line 90:
     ```php
     $commission->raw_commission = $rawCommission;
     ```

3. **Practitioner Feedback Session Deduction:**
   - In `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php` line 93:
     ```php
     $commissionAmount = max(0, $rawCommission - $remainingVoucherAfterReferral);
     ```

4. **Product Price Schema & Pricing UI:**
   - In `app/Domain/Commerce/Models/ProductPrice.php` lines 19–23: only `base_price` and `start_date` are cast. Existing migration `2026_07_20_134302_add_dpp_to_product_prices_and_transaction_items_tables.php` added `dpp_amount`.
   - In `resources/views/pages/master-product/_variant-management.blade.php` lines 469–518: `#form-pricing` accepts `base_price`, `dpp_amount`, and `ppn_amount` submitted to `admin.commerce.prices.store`.
   - In `app/Http/Controllers/Admin/AdminVariantPriceController.php` lines 16–23: validates `base_price`, `dpp_amount`, `ppn_amount`.

5. **Existing Voucher Management:**
   - In `app/Http/Controllers/Admin/AdminVoucherController.php` lines 24–33: general voucher view `pages.voucher.voucher`.
   - In `app/Http/Controllers/Admin/AdminReferralVoucherController.php` lines 25–36: affiliate voucher view `pages.referral.voucher.referral-voucher`.
   - In `app/Models/Voucher.php` lines 77–83: `products()` uses pivot `voucher_product` with `discount_type`, `discount_amount`, `product_variant_id`. Single affiliate is tied to `user_id` on `vouchers` table.

6. **Test Environment & Execution:**
   - In `phpunit.xml` lines 24–25: SQLite in-memory database configuration is commented out (`<!-- <env name="DB_CONNECTION" value="sqlite"/> -->`). Tests run against live MySQL connection.
   - Command `php artisan test tests/Unit/Domain/Commission/Actions/InitializeReferralCommissionActionTest.php` executed cleanly (5 tests passed, 7 assertions, duration 2.52s, exit code 0).
   - Command `php artisan test tests/Unit/Domain/Commission/Actions/InitializeFeedbackSessionCommissionActionTest.php` executed cleanly (3 tests passed, 4 assertions, duration 2.16s, exit code 0).

---

## 2. Logic Chain

1. **Step 1 (Waterfall Deficiency):**
   - Observation 1 shows that `PrepareCheckoutAction` passes the aggregate voucher amount `$totalVoucherValue` directly to `InitializeReferralCommissionAction`, and whatever remains (`$totalVoucherValue - raw_commission`) to `InitializeFeedbackSessionCommissionAction`.
   - Inferences: There is currently zero pool budget separation. The referral budget is unconditionally depleted before practitioner fee, and company margin absorbs whatever remains implicitly.

2. **Step 2 (Pool Architecture Feasibility):**
   - Observations 4 shows that `ProductPrice` already manages per-variant base price, DPP, and PPN through `SetVariantPriceAction` and `_variant-management.blade.php`.
   - Inference: Adding `marketing_pool`, `campaign_pool`, `license_pool`, and `transaction_fee_pool` to `product_prices` integrates seamlessly into the existing pricing architecture without disrupting legacy columns.

3. **Step 3 (Voucher Decoupling & Snapshots):**
   - Observations 2 and 3 show that commission actions calculate `$rawCommission` first, then deduct a passed integer.
   - Inference: By passing `marketing_pool_deducted` to `InitializeReferralCommissionAction` and `license_pool_deducted` to `InitializeFeedbackSessionCommissionAction`, the waterfall cascade is completely dismantled into independent pool reductions without needing `remainingVoucherAfterReferral`.

4. **Step 4 (Admin Form Unification):**
   - Observation 5 shows two disconnected controllers and views (`AdminVoucherController` and `AdminReferralVoucherController`) managing identical voucher entities with or without `user_id`.
   - Inference: Merging into a single unified form in `voucher.blade.php` with optional `voucher_affiliates` pivot relationships eliminates code duplication and enables multi-affiliate voucher generation as mandated by PRD Section 7.2.

5. **Step 5 (Safe Verification Protocol):**
   - Observation 6 confirms that domain tests use Mockery partial mocks to isolate database calls, and that running tests directly does not mutate data.
   - Inference: Developers can develop and verify V.2 actions safely by following the existing Mockery unit test pattern without ever running destructive database commands.

---

## 3. Caveats

1. **Payment Gateway Fee Pool:**
   - In PRD, `transaction_fee_pool` is defined on `product_prices`, but payment gateway fees (e.g. Xendit admin fees) are calculated dynamically at checkout based on payment channel (`CalculateCheckoutTotalAction`). The `transaction_fee_pool` in `product_prices` serves as a platform budget ceiling, not an override of gateway fees.
2. **Multi-Currency:**
   - Out of scope per PRD Section 11; all nominal values are assumed IDR (integer).
3. **Automatic Commission Rule Truncation:**
   - Per PRD Section 6.2, lowering a product price pool below an active commission rule generates an admin cross-validation warning, but does NOT automatically mutate or truncate the commission rule.

---

## 4. Conclusion

The implementation path for Voucher Scheme V.2 is clearly defined and maps directly into existing architectural seams:
1. **Schema:** Extend `product_prices` (4 pool columns), extend `vouchers` (`pool_allocations`, `match_condition`, `is_pool_based`), create `voucher_affiliates` pivot, extend `voucher_redemptions` (`pool_deduction_breakdown`).
2. **Checkout Engine:** Implement `ApplyPoolBasedVoucherDeductionAction` and refactor `PrepareCheckoutAction` to dispatch discrete pool deductions (`marketing_pool_deducted` to referral commission, `license_pool_deducted` to practitioner commission), retiring the hardcoded waterfall.
3. **Unified Admin UI:** Consolidate general and referral voucher forms into `voucher.blade.php` with real-time simulation via `/api/admin/vouchers/simulate-pools`.
4. **Legacy Isolation:** Automatically flag historical vouchers as `is_pool_based = false` and `status = 'inactive'`, preventing reactivation via admin UI guards.

---

## 5. Verification Method

1. **Referral Commission Action Unit Test:**
   ```powershell
   php artisan test tests/Unit/Domain/Commission/Actions/InitializeReferralCommissionActionTest.php
   ```
2. **Feedback Session Commission Action Unit Test:**
   ```powershell
   php artisan test tests/Unit/Domain/Commission/Actions/InitializeFeedbackSessionCommissionActionTest.php
   ```
3. **Full Commission Domain Suite:**
   ```powershell
   php artisan test tests/Unit/Domain/Commission
   ```
4. **Code Inspection Checkpoints:**
   - Verify `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` lines 916–948.
   - Verify `resources/views/pages/master-product/_variant-management.blade.php` lines 469–518 (`#form-pricing`).
   - Verify `app/Models/Voucher.php` lines 15–35.
