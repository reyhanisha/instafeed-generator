# Milestone M3 Review & Adversarial Challenge Report: E2E Integration & Commission Waterfall

**Reviewer**: `reviewer_m3_2` (Reviewer 2, Roles: reviewer, critic)  
**Milestone**: M3 — Checkout Engine & Commission Deduction Cascade  
**Target Subject**: Milestone M3 implementation by `worker_m3`  
**Verdict**: **APPROVE**  
**Integrity Status**: **VERIFIED CLEAN** (Zero integrity violations, zero facades, zero hardcoded shortcuts)

---

## 1. Observation

### 1.1 Source Code Inspection
- **`app/Domain/Commerce/Actions/PrepareCheckoutAction.php`**:
  - Injected `ApplyPoolBasedVoucherDeductionAction` via constructor (lines 7, 52).
  - Lines 503-544: For pool-based vouchers (`$voucher && $voucher->is_pool_based`), executes:
    ```php
    $poolDeduction = $this->applyPoolBasedVoucherDeductionAction->execute($cartItems, $voucher);
    $voucherAmount = $poolDeduction->totalDeducted;
    ```
  - Lines 942-962: Persists `pool_deduction_breakdown` in `VoucherRedemption::create()`:
    ```php
    'pool_deduction_breakdown' => $poolDeduction?->poolDeductionBreakdown,
    ```
  - Lines 964-991: Dispatches commission initializations strictly parameterized by their designated pools:
    ```php
    app(InitializeReferralCommissionAction::class)->execute(
        $transaction,
        $poolDeduction ? $poolDeduction->marketingPoolDeducted : 0,
        $referralCode
    );
    app(InitializeFeedbackSessionCommissionAction::class)->execute(
        $transaction,
        $variant,
        $poolDeduction ? $poolDeduction->licensePoolDeducted : 0,
    );
    ```
  - Lines 992-1026: Preserves legacy cascade for non-pool vouchers (`$voucher->is_pool_based == false`), ensuring 100% backwards compatibility.

- **`app/Domain/Commission/Actions/InitializeReferralCommissionAction.php`**:
  - Line 28: Accepts `int $marketingPoolDeducted`.
  - Line 76: Enforces strict commission deduction:
    ```php
    $totalCommission = max(0, $rawCommission - $marketingPoolDeducted);
    ```
  - Line 90: Sets `$commission->raw_commission = $rawCommission;`.

- **`app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php`**:
  - Line 42: Accepts `int $licensePoolDeducted = 0`.
  - Line 92: Enforces strict practitioner commission deduction:
    ```php
    $commissionAmount = max(0, $rawCommission - $licensePoolDeducted);
    ```

- **`app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php` & `PoolDeductionResultDTO.php`**:
  - Evaluates snapshot allocations (`nominal` and `percent` against `ProductPrice` capacity).
  - Accumulates separate buckets: `marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool`, and `margin`.
  - Implements `ArrayAccess` on `PoolDeductionResultDTO` for robust typed/array dual-access.

- **`resources/views/pages/referral/voucher/referral-voucher.blade.php`**:
  - Lines 360-370: Renders a disabled toggle switch with tooltip `"Voucher legacy non-pool tidak dapat diaktifkan kembali."` when `!row.is_pool_based && row.status !== 'active'`.

- **`app/Repositories/Voucher/VoucherRepository.php` & `app/Models/Voucher.php`**:
  - `VoucherRepository::update()` (lines 147-152) and `updateReferral()` (lines 323-328) return error response when attempting to set `status = 'active'` on legacy vouchers.
  - `Voucher::booted()` (lines 75-81) provides an ORM-level safeguard throwing `\DomainException` on any status update to active for legacy vouchers.

- **Migrations `2026_10_02_000004` & `2026_10_02_000005`**:
  - Added nullable JSON column `pool_deduction_breakdown` on `voucher_redemptions`.
  - Deactivated active legacy vouchers while preserving all 29 historical vouchers and 48 historical redemptions.

### 1.2 Independent Test Execution Results
All tests were executed directly in the runtime environment:
1. `php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php --filter="test_t1_f3[1-9]|test_t1_f40"`
   - Output: **PASS**, 10 passed (14 assertions), Duration: 3.64s.
2. `php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php`
   - Output: **PASS**, 7 passed (41 assertions), Duration: 6.34s.
3. `php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php tests/Unit/Domain/Commission/Actions/`
   - Output: **PASS**, 53 passed (101 assertions), Duration: 23.76s.
4. Tinker Introspection:
   - Command: `App\Models\Voucher::where("is_pool_based", false)->where("status", "active")->count()` -> Output: `0`
   - Command: `App\Models\Voucher::count()` -> Output: `29`
   - Command: `Schema::hasColumn("voucher_redemptions", "pool_deduction_breakdown")` -> Output: `YES`
   - Command: `App\Models\VoucherRedemption::count()` -> Output: `48`
   - Direct model reactivation test threw expected `\DomainException`: `"SUCCESS: Voucher legacy non-pool tidak dapat diaktifkan kembali."`.

---

## 2. Logic Chain

1. **Question 1: Does `marketing_pool_deducted` strictly reduce referral commission?**
   - *Observation Reference*: `PrepareCheckoutAction.php:969` passes `$poolDeduction->marketingPoolDeducted` into `InitializeReferralCommissionAction::execute()`. In `InitializeReferralCommissionAction.php:76`, `$totalCommission = max(0, $rawCommission - $marketingPoolDeducted)`.
   - *Deduction*: Only the marketing pool portion is subtracted from the referral commission. Neither license pool, campaign pool, nor margin impact this figure.
   - *Result*: **CONFIRMED**.

2. **Question 2: Does `license_pool_deducted` strictly reduce feedback session commission?**
   - *Observation Reference*: `PrepareCheckoutAction.php:984` passes `$poolDeduction->licensePoolDeducted` into `InitializeFeedbackSessionCommissionAction::execute()`. In `InitializeFeedbackSessionCommissionAction.php:92`, `$commissionAmount = max(0, $rawCommission - $licensePoolDeducted)`.
   - *Deduction*: Only the license pool portion is subtracted from the practitioner feedback commission. Floored at 0 to prevent negative commissions.
   - *Result*: **CONFIRMED**.

3. **Question 3: Do `campaign_pool` and `margin` deductions absorb without affecting commissions?**
   - *Observation Reference*: `ApplyPoolBasedVoucherDeductionAction.php:97` aggregates `$breakdown['campaign_pool']` and `$breakdown['margin']` into `$totalDeducted`, giving the customer the full discount. However, in `PrepareCheckoutAction.php:964-991`, only `marketingPoolDeducted` and `licensePoolDeducted` are dispatched to commission handlers.
   - *Deduction*: The discount from campaign pool and margin is absorbed as platform promotional discount without reducing affiliate or practitioner commissions. Verified by `test_campaign_and_margin_deductions_do_not_reduce_commissions`.
   - *Result*: **CONFIRMED**.

4. **Question 4: Is `pool_deduction_breakdown` stored as valid JSON on `voucher_redemptions`?**
   - *Observation Reference*: Migration `000004` created the JSON column. `VoucherRedemption.php:16` defines cast `'pool_deduction_breakdown' => 'array'`. `PrepareCheckoutAction.php:947, 959` writes `$poolDeduction?->poolDeductionBreakdown`.
   - *Deduction*: Eloquent automatically serializes the breakdown array into valid JSON in the database and deserializes it to an array upon query. Legacy redemptions store `null`. Verified by `test_checkout_with_pool_based_voucher_applies_deduction_and_persists_breakdown` and `test_checkout_with_legacy_voucher_persists_null_pool_deduction_breakdown`.
   - *Result*: **CONFIRMED**.

5. **Question 5: Are legacy vouchers properly blocked from reactivation in referral views?**
   - *Observation Reference*:
     - Database: 15 legacy active vouchers updated to inactive by migration `000005`.
     - Model Hook: `Voucher::booted()` throws `\DomainException` on saving if `is_pool_based == false` and `status == 'active'`.
     - Repository: `VoucherRepository::update()` and `updateReferral()` reject `status => 'active'` for legacy vouchers.
     - View: `referral-voucher.blade.php:360-370` renders a disabled checkbox switch.
   - *Deduction*: Complete 4-layer defense-in-depth guarantees legacy vouchers cannot be reactivated via UI, API, repository, or ORM saves.
   - *Result*: **CONFIRMED**.

---

## 3. Adversarial Challenges & Stress Testing

| Challenge | Attack Scenario | Evaluated Behavior | Outcome |
|---|---|---|---|
| **AC-1: Extreme Deductions** | Voucher pool deduction exceeds raw commission amount (`marketing_pool_deducted > raw_commission`). | Both actions enforce `max(0, $raw - $deducted)`, strictly flooring effective commission at 0 without negative balance or debiting wallets. | **PASS** |
| **AC-2: Transaction Atomicity & Failure Rollback** | Exception occurs during checkout payment link creation or database persistence. | All database inserts (`Transaction`, `TransactionItem`, `VoucherRedemption`, `CommissionReferral`, `CommissionFeedbackSession`) occur within `DB::transaction()`. Payment gateway failure occurs before commit. Any failure triggers complete atomicity rollback. | **PASS** |
| **AC-3: Bundling & Multi-Item Cart** | Customer purchases bundle with multiple variants. | `ApplyPoolBasedVoucherDeductionAction` iterates all cart items, matches snapshot per variant ID, scales by quantity, and computes item-level breakdowns accurately. | **PASS** |
| **AC-4: Percentage Allocations against Margin** | Percentage allocation configured for `margin`. | `ApplyPoolBasedVoucherDeductionAction` evaluates `ProductPrice::margin` dynamic accessor (`base_price - sum(pools)`), computing proportional discount accurately without throwing on virtual properties. | **PASS** |
| **AC-5: Historical Data Invariant** | Existing 29 vouchers and 48 redemptions present before migration. | Verified via tinker: all 29 vouchers remain present; all 48 historical redemptions retain their original data with `pool_deduction_breakdown = null`; zero database wipes or destructive migrations occurred. | **PASS** |

---

## 4. Integrity Attestation

- **Hardcoded Results Check**: None detected. All deductions, commissions, and JSON structures are calculated dynamically via mathematical domain rules.
- **Dummy/Facade Implementations**: None detected. Implementations are production-grade domain classes, models, migrations, and Blade templates.
- **Task Shortcut Check**: All milestone requirements (F09, F17, F18, F19, F20, F21, F22) have been implemented natively in the target codebase.
- **Fabrication Check**: All test suites and tinker queries were executed directly and verified through independent terminal logs.

---

## 5. Caveats

- **No Caveats**: The implementation fully satisfies the PRD specifications (§4.2, §5.4, §6.4, §6.5), the PROJECT.md M3 contract, and all safety constraints.

---

## 6. Conclusion

Milestone M3 is architecturally sound, thoroughly tested, non-destructive, and robust against adversarial edge cases.
- Commission reductions are decoupled and strictly driven by their respective financial pools.
- Platform campaign and margin deductions absorb cleanly.
- Audit trail JSON is persisted to `voucher_redemptions`.
- Legacy vouchers are permanently safeguarded against reactivation across all architectural layers.

**Final Verdict**: **APPROVE**

---

## 7. Verification Method

To reproduce and verify these findings independently:

1. **Verify Database Non-Destruction and Legacy Invariant**:
   ```bash
   php artisan tinker --execute='echo "Active legacy: " . App\Models\Voucher::where("is_pool_based", false)->where("status", "active")->count() . ", Total vouchers: " . App\Models\Voucher::count() . PHP_EOL;'
   ```
   *Expected*: `Active legacy: 0, Total vouchers: 29`

2. **Verify Reactivation Safeguard**:
   ```bash
   php artisan tinker --execute='try { $v = App\Models\Voucher::where("is_pool_based", false)->first(); $v->status = "active"; $v->save(); echo "FAILED"; } catch (\DomainException $e) { echo "SUCCESS: " . $e->getMessage(); }'
   ```
   *Expected*: `SUCCESS: Voucher legacy non-pool tidak dapat diaktifkan kembali.`

3. **Verify Tier 1 Feature Coverage (F31-F40)**:
   ```bash
   php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php --filter="test_t1_f3[1-9]|test_t1_f40"
   ```
   *Expected*: 10 passed (14 assertions).

4. **Verify Checkout Pool Deduction & Persistence Feature Tests**:
   ```bash
   php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php
   ```
   *Expected*: 7 passed (41 assertions).

5. **Verify Deduction Action & Commission Actions Unit Tests**:
   ```bash
   php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php tests/Unit/Domain/Commission/Actions/
   ```
   *Expected*: 53 passed (101 assertions).
