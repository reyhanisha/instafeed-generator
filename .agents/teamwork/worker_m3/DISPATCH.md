# Milestone M3 Implementation Dispatch: `worker_m3`

## Mission
Implement Milestone M3: Checkout Engine & Commission Deduction Cascade (Features F09, F17, F18, F19, F20, F21, F22).

## Mandatory Integrity Warning
> DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Critical Safety Invariants
1. **Non-Destructive Database Operations ONLY**:
   - Absolutely NEVER run `migrate:fresh`, `db:wipe`, or commands that reset the database.
   - Historical records (29 vouchers, 32,973 users) must be preserved 100%.
2. **Defensive Migrations**:
   - All migrations must use `if (!Schema::hasColumn(...))` checks.
3. **Automated Testing**:
   - All automated tests must use `DatabaseTransactions` or Mockery so data changes rollback automatically.

## Authoritative Reference Documents
- `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md`
- `d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md`
- `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_2/PROJECT.md`
- `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m3_checkout/handoff.md` (Detailed checkout, DTO, action blueprint)
- `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m3_commission/handoff.md` (Detailed commission waterfall, legacy migration & guard blueprint)
- `d:/01_WORK/_Active/IAM/TM/development/tm-web/TEST_READY.md`

## File Write Ownership
You have exclusive write ownership over:
- `database/migrations/2026_10_02_000004_add_pool_deduction_breakdown_to_voucher_redemptions_table.php`
- `database/migrations/2026_10_02_000005_deactivate_legacy_vouchers.php`
- `app/Models/VoucherRedemption.php`
- `app/Models/Voucher.php`
- `app/Domain/Commerce/DTOs/PoolDeductionResultDTO.php`
- `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`
- `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`
- `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php`
- `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php`
- `app/Repositories/Voucher/VoucherRepository.php`
- `resources/views/pages/referral/voucher/referral-voucher.blade.php`
- `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php`
- `tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php`
- Files in your working directory `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m3/`

## Step-by-Step Scope of Work

### 1. Database Migrations (F09, F21)
- Create `database/migrations/2026_10_02_000004_add_pool_deduction_breakdown_to_voucher_redemptions_table.php`:
  - `pool_deduction_breakdown` JSON nullable after `amount`.
  - Guard with `if (!Schema::hasColumn('voucher_redemptions', 'pool_deduction_breakdown'))`.
- Create `database/migrations/2026_10_02_000005_deactivate_legacy_vouchers.php`:
  - In `up()`:
    ```php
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
    ```
- Run migrations: `php artisan migrate` (Strictly `migrate`, NEVER `migrate:fresh`!).

### 2. Model Updates (F10, F20, F22)
- In `app/Models/VoucherRedemption.php`:
  - Add `protected $casts = ['pool_deduction_breakdown' => 'array'];`.
- In `app/Models/Voucher.php`:
  - In `booted()`, add a saving invariant hook:
    ```php
    static::saving(function (Voucher $voucher) {
        if ($voucher->exists && $voucher->isDirty('status') && $voucher->status === 'active' && !$voucher->is_pool_based) {
            throw new \DomainException('Voucher legacy non-pool tidak dapat diaktifkan kembali.');
        }
    });
    ```

### 3. DTO Implementation (F17)
- Create `app/Domain/Commerce/DTOs/PoolDeductionResultDTO.php`:
  - Must implement `\ArrayAccess` (to allow `$deduction['pool_deduction_breakdown']['marketing_pool']` access pattern in tests).
  - Properties: `int $totalDeducted`, `int $marketingPoolDeducted`, `int $campaignPoolDeducted`, `int $licensePoolDeducted`, `int $transactionFeePoolDeducted`, `int $marginDeducted`, `array $poolDeductionBreakdown`, `array $itemBreakdowns`.
  - Implement `toArray()`, `offsetExists`, `offsetGet`, `offsetSet`, `offsetUnset`.

### 4. Deduction Action (F17)
- Create `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`:
  - Follow blueprint in `explorer_m3_checkout/handoff.md §4.1 Component D`.
  - Accepts `array|Collection $cartItems, Voucher|array $voucherOrSnapshot`.
  - Normalizes cart items (supports `product_variant_id` / `variant_id` and `quantity` / `qty`).
  - For each item matching a frozen allocation in `pool_allocations`:
    - Evaluates nominal vs percentage pool configurations (percentage calculated against active `ProductPrice` capacity).
    - Multiplies pool amounts by quantity.
    - Accumulates per pool type (`marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool`, `margin`).
  - Returns `PoolDeductionResultDTO`.

### 5. Commission Actions Refactoring (F18, F19)
- In `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php`:
  - Method signature: accepts `int $marketingPoolDeducted` (replacing `$voucherValue`).
  - Formula: `$totalCommission = max(0, $rawCommission - $marketingPoolDeducted);`.
  - Preserves `$commission->raw_commission = $rawCommission;`.
- In `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php`:
  - Method signature: accepts `int $licensePoolDeducted = 0` (replacing `$remainingVoucherAfterReferral`).
  - Formula: `$commissionAmount = max(0, $rawCommission - $licensePoolDeducted);`.

### 6. Checkout Lifecycle Integration (F17, F18, F19, F20)
- In `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`:
  - Inject `ApplyPoolBasedVoucherDeductionAction`.
  - In voucher resolution (before `DB::transaction(...)`):
    - When `$voucher && $voucher->is_pool_based`:
      - Execute `ApplyPoolBasedVoucherDeductionAction`.
      - Store `$poolDeduction`.
      - Set `$voucherAmount = $poolDeduction->totalDeducted`.
    - Else: Maintain legacy calculation.
  - When saving `VoucherRedemption`:
    - Set `'pool_deduction_breakdown' => $poolDeduction?->poolDeductionBreakdown`.
  - In commission initialization:
    - If `$voucher && $voucher->is_pool_based`:
      - Call `InitializeReferralCommissionAction::execute($transaction, $poolDeduction->marketingPoolDeducted, $referralCode)`.
      - Call `InitializeFeedbackSessionCommissionAction::execute($transaction, $variant, $poolDeduction->licensePoolDeducted)`.
      - Note: Campaign pool and margin deductions absorb their own shares and DO NOT reduce referral or feedback session commissions.
    - Else: Maintain legacy waterfall cascade.

### 7. Legacy Reactivation Guard Hardening (F22)
- In `app/Repositories/Voucher/VoucherRepository.php@updateReferral`:
  - Check `if ($data['status'] === 'active' && !$voucher->is_pool_based)`, return error message.
- In `resources/views/pages/referral/voucher/referral-voucher.blade.php`:
  - Add disabled status toggle check for legacy vouchers matching `voucher.blade.php`.

### 8. Testing & Verification
- Create `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php` testing nominal, percent, multi-item, and zero allocation scenarios.
- Create `tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php` testing the checkout pipeline with pool deductions and commission reductions.
- Execute full test verification:
  ```bash
  php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php tests/Unit/Domain/Commission/Actions/ tests/Feature/VoucherSchemeV2/
  ```
  Ensure 100% green with ZERO database wipes.

### 9. Handoff Report
- Write `handoff.md` in `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m3/handoff.md` following the Handoff Protocol.
- Send a message to parent with completion status and verification results.


## 2026-10-02T08:01:51Z
Received dispatch from parent (33c5471b-0ecd-4b82-9c07-6f9cbef6e80c):
Execute Milestone M3 of Voucher Scheme V.2 according to DISPATCH.md specifications and safety invariants.
