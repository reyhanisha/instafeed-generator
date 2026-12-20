# Milestone M3 Investigation Report: Commission Waterfall Reductions & Legacy Voucher Deactivation

**Agent**: `explorer_m3_commission`  
**Date**: 2026-10-02  
**Milestone**: M3 (Checkout Engine & Commission Deduction Cascade)  
**Target Subsystem**: `App\Domain\Commission` & `App\Domain\Commerce` & `App\Domain\Voucher`

---

## 1. Observation

### 1.1 `InitializeReferralCommissionAction` Current State & Callers
- **File**: `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php`
- **Method Signature** (lines 26-30):
  ```php
  public function execute(
      Transaction $transaction,
      int $voucherValue,
      string $referralCode
  ): ?CommissionReferral
  ```
- **Deduction Formula** (line 76):
  ```php
  $totalCommission = max(0, $rawCommission - $voucherValue);
  ```
- **Cascade Temporary Property** (lines 88-90):
  ```php
  // Attach raw (pre-voucher) commission as a temporary attribute
  // so the caller can calculate the correct voucher cascade.
  $commission->raw_commission = $rawCommission;
  ```
- **Callers in Codebase**:
  1. `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (lines 920-928):
     ```php
     $commissionReferral = app(InitializeReferralCommissionAction::class)->execute(
         $transaction,
         $totalVoucherValue,
         $referralCode
     );
     $remainingVoucherAfterReferral = max(0, $totalVoucherValue - (int) ($commissionReferral?->raw_commission ?? 0));
     ```
  2. `app/Domain/Commerce/Actions/CreateManualRetailTransactionAction.php` (lines 155-162):
     ```php
     $commissionReferral = $this->initReferralCommission->execute(
         $transaction,
         $voucherDiscount,
         $referralCode
     );
     $remainingVoucherAfterReferral = max(0, $voucherDiscount - (int) ($commissionReferral?->raw_commission ?? 0));
     ```
  3. `tests/Unit/Domain/Commission/Actions/InitializeReferralCommissionActionTest.php` (line 131):
     ```php
     $result = $this->action->execute($tx, 15000, 'REFCODE');
     ```

### 1.2 `InitializeFeedbackSessionCommissionAction` Current State & Callers
- **File**: `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php`
- **Method Signature** (lines 40-44):
  ```php
  public function execute(
      Transaction $transaction,
      ProductVariant $productVariant,
      int $remainingVoucherAfterReferral,
  ): void
  ```
- **Deduction Formula** (line 93):
  ```php
  // Deduct remaining voucher (after referral has already absorbed its portion).
  $commissionAmount = max(0, $rawCommission - $remainingVoucherAfterReferral);
  ```
- **Callers in Codebase**:
  1. `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (lines 367-371): Zero-price checkout path:
     ```php
     app(InitializeFeedbackSessionCommissionAction::class)->execute(
         $transaction,
         $variant,
         0, // No voucher deduction for free checkout
     );
     ```
  2. `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (lines 938-942): Standard checkout path:
     ```php
     app(InitializeFeedbackSessionCommissionAction::class)->execute(
         $transaction,
         $variant,
         $remainingVoucherAfterReferral,
     );
     ```
  3. `app/Domain/Commerce/Actions/CreateManualRetailTransactionAction.php` (line 164):
     ```php
     $this->initFeedbackCommission->execute($transaction, $variant, $remainingVoucherAfterReferral);
     ```
  4. `tests/Unit/Domain/Commission/Actions/InitializeFeedbackSessionCommissionActionTest.php` (line 95):
     ```php
     $this->action->execute($tx, $variant, 50000);
     ```

### 1.3 Database Legacy Vouchers Status
- **Inspection Command**:
  ```bash
  php artisan tinker --execute="echo 'Total: ' . App\Models\Voucher::count() . PHP_EOL . 'Pool-based: ' . App\Models\Voucher::where('is_pool_based', true)->count() . PHP_EOL . 'Non-pool-based: ' . App\Models\Voucher::where('is_pool_based', false)->count() . PHP_EOL . 'Non-pool status breakdown: ' . json_encode(App\Models\Voucher::where('is_pool_based', false)->groupBy('status')->selectRaw('status, count(*) as count')->pluck('count', 'status'));"
  ```
- **Output Result**:
  - `Total`: 29
  - `Pool-based`: 0
  - `Non-pool-based`: 29
  - `Non-pool status breakdown`: `{"active":15,"inactive":14}`
- **Active Legacy Examples**:
  - `ITAIFB` (percent, 15%, `is_pool_based = false`, `status = active`)
  - `ARIF20` (percent, 20%, `is_pool_based = false`, `status = active`)
  - `TES77777` (nominal, 1000, `is_pool_based = false`, `status = active`)
  - `TMADA` (percent, 15%, `is_pool_based = false`, `status = active`)
  - `BINUS ONLINE` (percent, 15%, `is_pool_based = false`, `status = active`)

### 1.4 Reactivation Guard Inspection & Coverage Analysis
- **Where Guard Exists**:
  1. `app/Repositories/Voucher/VoucherRepository.php` (lines 146-152):
     ```php
     if (array_key_exists('status', $data)) {
         if ($data['status'] === 'active' && !$voucher->is_pool_based) {
             return [
                 'status' => false,
                 'message' => 'Voucher legacy non-pool tidak dapat diaktifkan kembali.',
             ];
         }
         $voucher->update(['status' => $data['status']]);
         return ['status' => true, 'message' => 'Berhasil mengubah status'];
     }
     ```
  2. `resources/views/pages/voucher/voucher.blade.php` (lines 494-502):
     ```javascript
     const isLegacy = !row.is_pool_based;
     const isInactive = row.status !== 'active';
     if (isLegacy && isInactive) {
         return `
             <div class="form-check form-switch form-check-custom form-check-solid" data-bs-toggle="tooltip" data-bs-placement="top" title="Voucher legacy non-pool tidak dapat diaktifkan kembali.">
                 <input class="form-check-input h-20px w-30px" type="checkbox" disabled />
             </div>
         `;
     }
     ```
  3. `tests/Feature/VoucherSchemeV2/Support/VoucherSchemeV2TestHarness.php` (lines 374-381):
     ```php
     public function canReactivateLegacyVoucher(bool $isPoolBased, string $desiredStatus): bool
     {
         if (!$isPoolBased && $desiredStatus === 'active') {
             return false;
         }
         return true;
     }
     ```

- **Where Guard Is Missing (Critical Vulnerabilities / Blind Spots)**:
  1. `app/Repositories/Voucher/VoucherRepository.php` -> `updateReferral()` (lines 317-325):
     ```php
     public function updateReferral($id, $data)
     {
         try {
             $voucher = Voucher::find($id);

             if (array_key_exists('status', $data)) {
                 $voucher->update(['status' => $data['status']]);
                 return ['status' => true, 'message' => 'Berhasil mengubah status'];
             }
     ```
     **Defect**: No legacy check is performed here. An admin or automated call hitting `AdminReferralVoucherController@update` can reactivate legacy referral vouchers.
  2. `resources/views/pages/referral/voucher/referral-voucher.blade.php` (lines 356-368):
     **Defect**: The status toggle switch does NOT check `!row.is_pool_based` and renders a clickable toggle switch for legacy referral vouchers.
  3. `app/Repositories/Voucher/VoucherRepository.php` -> `update()` (lines 157-178):
     **Defect**: When an edit request does NOT specify `status`, but updates other fields on a legacy voucher, it allows mutating legacy vouchers unless prevented.
  4. Model layer (`app/Models/Voucher.php`):
     **Defect**: No Eloquent event (`saving` or `updating`) checks `!$voucher->is_pool_based && $voucher->status === 'active'`, allowing Eloquent direct updates (`$voucher->update(['status' => 'active'])`) to bypass repository checks.

---

## 2. Logic Chain

### 2.1 Referral Commission Waterfall Reduction
1. **From Observation 1.1**: The legacy system passed the entire transaction voucher amount (`$voucherValue`) to `InitializeReferralCommissionAction`, which took all or part of the discount out of the referral commission.
2. **From PRD §6.4 & PROJECT.md § M3 ↔ Checkout & Commissions Contract**:
   - `effective_referral_commission = max(0, raw_referral_commission - marketing_pool_deducted)`
   - In Voucher Scheme V.2, discounts are explicitly budgeted across financial pools. The voucher discount allocated to `marketing_pool` is calculated by `ApplyPoolBasedVoucherDeductionAction` (e.g. `$marketingPoolDeducted`).
   - Only `$marketingPoolDeducted` must reduce the referral commission.
   - If `$marketingPoolDeducted == 0` (e.g., voucher allocated from Campaign Pool, License Pool, or Margin), the affiliator receives 100% of their commission (`max(0, $rawCommission - 0)`).
   - If `$marketingPoolDeducted >= $rawCommission`, the payout is floored at 0.
3. **Recommended Implementation for `InitializeReferralCommissionAction`**:
   - Update signature to:
     ```php
     public function execute(
         Transaction $transaction,
         int $marketingPoolDeducted,
         string $referralCode
     ): ?CommissionReferral
     ```
   - Update calculation:
     ```php
     $totalCommission = max(0, $rawCommission - $marketingPoolDeducted);
     ```
   - Keep `$commission->raw_commission = $rawCommission;` intact for backwards compatibility and audit logging.

### 2.2 Feedback Session Commission Waterfall Reduction
1. **From Observation 1.2**: The legacy system passed `$remainingVoucherAfterReferral` to `InitializeFeedbackSessionCommissionAction`, chaining referral and feedback session deductions in a single shared cascade.
2. **From PRD §6.4 & PROJECT.md § M3 Contract**:
   - `effective_practitioner_commission = max(0, raw_practitioner_commission - license_pool_deducted)`
   - In Voucher Scheme V.2, the feedback session commission budget is bounded by `license_pool`. The voucher deduction from `license_pool` is computed independently by `ApplyPoolBasedVoucherDeductionAction`.
   - The deduction from practitioner commission is decoupled from referral commission: it depends exclusively on `$licensePoolDeducted`.
   - If `$licensePoolDeducted == 0` (e.g., promotional test voucher, or voucher from marketing/campaign pools), the practitioner receives 100% of their resolved commission.
3. **Recommended Implementation for `InitializeFeedbackSessionCommissionAction`**:
   - Update signature to:
     ```php
     public function execute(
         Transaction $transaction,
         ProductVariant $productVariant,
         int $licensePoolDeducted = 0,
     ): void
     ```
   - Update calculation:
     ```php
     $commissionAmount = max(0, $rawCommission - $licensePoolDeducted);
     ```
   - Log `$licensePoolDeducted` and `$rawCommission` in the success log.

### 2.3 Legacy Voucher Deactivation Migration (F21)
1. **From Observation 1.3**: There are currently 29 vouchers in the database, all of which are `is_pool_based = false`. 15 are currently `active` and 14 are `inactive`.
2. **From PRD §6.5 & Decision D13**:
   - "All existing vouchers (created before V.2): Set is_pool_based = FALSE, Set status = 'inactive' (deactivated, cannot be reactivated)".
3. **Recommended Migration**:
   - Create migration: `database/migrations/2026_10_02_000005_deactivate_legacy_vouchers.php`.
   - In `up()`:
     ```php
     public function up(): void
     {
         DB::table('vouchers')
             ->where(function ($query) {
                 $query->where('is_pool_based', false)
                       ->orWhereNull('is_pool_based');
             })
             ->where('status', 'active')
             ->update([
                 'status' => 'inactive',
                 'updated_at' => now(),
             ]);
     }
     ```
   - In `down()`: No-op with a documented reason that business invariant forbids reactivating legacy vouchers.
   - Preserves 100% data safety: non-destructive `UPDATE` only on affected records.

### 2.4 Legacy Reactivation Guard & Full Coverage Remediation (F22)
1. **From Observation 1.4**: `VoucherRepository::update()` and `voucher.blade.php` have the reactivation guard, but `VoucherRepository::updateReferral()` and `referral-voucher.blade.php` lack it, and there is no model-level defense.
2. **Remediation Plan**:
   - **Fix 1 (Repository Layer)**: In `VoucherRepository::updateReferral($id, $data)`, add the identical check:
     ```php
     if (array_key_exists('status', $data)) {
         if ($data['status'] === 'active' && !$voucher->is_pool_based) {
             return [
                 'status' => false,
                 'message' => 'Voucher legacy non-pool tidak dapat diaktifkan kembali.',
             ];
         }
         $voucher->update(['status' => $data['status']]);
         return ['status' => true, 'message' => 'Berhasil mengubah status'];
     }
     ```
   - **Fix 2 (Model Defense Invariant)**: In `app/Models/Voucher.php`, hook `saving`:
     ```php
     protected static function booted()
     {
         static::saving(function (Voucher $voucher) {
             if ($voucher->exists && $voucher->isDirty('status') && $voucher->status === 'active' && !$voucher->is_pool_based) {
                 throw new \DomainException('Voucher legacy non-pool tidak dapat diaktifkan kembali.');
             }
         });
     }
     ```
   - **Fix 3 (UI Layer)**: In `resources/views/pages/referral/voucher/referral-voucher.blade.php`, render disabled switch for legacy inactive vouchers matching `voucher.blade.php`.
   - **Fix 4 (Checkout Guard)**: In `app/Services/VoucherService.php@check`, reject vouchers if `!$voucher->is_pool_based` with message `'Oops! Voucher ini adalah voucher versi lama dan sudah tidak dapat digunakan.'`.

---

## 3. Caveats

1. **Transaction Items Proration in Multi-Item Carts**:
   - In multi-item checkout, if a cart contains both a test product and a consultation product, each item may have a distinct pool allocation snapshot in the voucher.
   - `ApplyPoolBasedVoucherDeductionAction` must aggregate deductions per pool type across all cart items before passing `$marketingPoolDeducted` to referral and `$licensePoolDeducted` to feedback session.
2. **Third-Party / Manual Transaction Path**:
   - `CreateManualRetailTransactionAction.php` also initializes referral and feedback session commissions. It should be aligned with the same pool deduction contract when manual transactions support vouchers in the future.
3. **Database Reversibility**:
   - The legacy voucher deactivation is intentionally irreversible because legacy vouchers cannot be made pool-based without manual administrative recreation of variant pool snapshots.

---

## 4. Conclusion

1. **Commission Action Refactoring**:
   - `InitializeReferralCommissionAction`: Change `$voucherValue` to `$marketingPoolDeducted`. Formula: `$totalCommission = max(0, $rawCommission - $marketingPoolDeducted)`. Zero marketing pool deduction yields full raw commission.
   - `InitializeFeedbackSessionCommissionAction`: Change `$remainingVoucherAfterReferral` to `$licensePoolDeducted = 0`. Formula: `$commissionAmount = max(0, $rawCommission - $licensePoolDeducted)`. Fully decouples practitioner payout from affiliate deductions.
2. **Legacy Voucher Migration**:
   - Safely deactivates exactly 15 active legacy vouchers (`is_pool_based = false`), leaving historical redemptions intact.
3. **Reactivation Guard Hardening**:
   - Patch `VoucherRepository::updateReferral()`, add `Voucher::saving` domain check, update `referral-voucher.blade.php`, and enforce `is_pool_based` validation in `VoucherService::check()`.

---

## 5. Verification Method

### 5.1 Automated Test Execution Commands
Run the existing and newly planned test suites without database wiping:

```bash
# 1. Commission Actions Unit Tests
php artisan test tests/Unit/Domain/Commission/Actions/InitializeReferralCommissionActionTest.php
php artisan test tests/Unit/Domain/Commission/Actions/InitializeFeedbackSessionCommissionActionTest.php

# 2. Voucher Scheme V.2 Tier 1 Feature Coverage (Tests 31-40 cover M3 cascade & legacy deactivation)
php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php --filter="test_t1_f3[1-9]|test_t1_f40"

# 3. Voucher Scheme V.2 All Tiers
php artisan test tests/Feature/VoucherSchemeV2/
```

### 5.2 Database Integrity Check Queries
Verify legacy vouchers count and status post-migration:

```bash
php artisan tinker --execute="echo 'Active legacy vouchers: ' . App\Models\Voucher::where('is_pool_based', false)->where('status', 'active')->count() . ' (expected: 0)' . PHP_EOL;"
```

### 5.3 Reactivation Guard Verification Query
Verify legacy reactivation rejection:

```bash
php artisan tinker --execute="try { \$v = App\Models\Voucher::where('is_pool_based', false)->first(); \$v->status = 'active'; \$v->save(); echo 'ERROR: reactivation succeeded'; } catch (\Throwable \$e) { echo 'SUCCESS: reactivation blocked with ' . get_class(\$e) . ': ' . \$e->getMessage(); }"
```
