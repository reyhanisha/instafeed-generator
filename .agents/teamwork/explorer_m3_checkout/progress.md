# Progress — explorer_m3_checkout

Last visited: 2026-10-02T07:59:15Z

## Status: COMPLETE

### Tasks:
- [x] 1. Inspect `voucher_redemptions` table schema and determine if column `pool_deduction_breakdown` exists or needs a migration.
  - Confirmed: Column does not exist in `voucher_redemptions`. Migration required: `database/migrations/YYYY_MM_DD_HHMMSS_add_pool_deduction_breakdown_to_voucher_redemptions_table.php` with `ADD COLUMN pool_deduction_breakdown JSON NULL AFTER amount;`.
  - Confirmed: `VoucherRedemption` model needs `protected $casts = ['pool_deduction_breakdown' => 'array'];`.
- [x] 2. Inspect `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (trace voucher application, discount calculation, VoucherRedemption creation/saving).
  - Traced: Vouchers applied before transaction creation to compute `sub_total`, `total`, and payment gateway payloads.
  - Traced: `VoucherRedemption::create` occurs inside `DB::transaction(...)` when creating `Transaction` and `TransactionItem`s.
  - Traced: Existing commission waterfall (`referral_commission -> remainder -> feedback_session_commission`).
- [x] 3. Inspect `VoucherSchemeV2TestHarness.php` (specifically `applyPoolBasedVoucherDeduction`, referral/feedback session commission, expected interfaces/return types).
  - Traced: `applyCheckoutPoolDeduction(array $cartItems, array $voucherSnapshot): array` returns `['total_deducted' => int, 'pool_deduction_breakdown' => array, 'item_breakdowns' => array]`.
  - Traced: `calculateEffectiveCommission(int $rawCommission, int $poolDeduction): int` computes `max(0, $rawCommission - $poolDeduction)`.
  - Traced: `canReactivateLegacyVoucher(bool $isPoolBased, string $desiredStatus): bool` prevents legacy voucher reactivation.
- [x] 4. Inspect PRD, PROJECT.md, TEST_READY.md, ORIGINAL_REQUEST.md for M3 checkout engine details.
  - Traced: Features F09, F17, F18, F19, F20, F21, F22.
- [x] 5. Analyze `ApplyPoolBasedVoucherDeductionAction.php` design.
  - Inputs: `array|Collection $cartItems`, `Voucher|array $voucherOrSnapshot`, `?Transaction $transaction = null`.
  - Normalization: handles both cart arrays and Eloquent `TransactionItem`s; handles both `Voucher` instances and raw snapshots.
  - Pool resolution: resolves per-variant snapshot entries against quantity. Converts nominal vs percent (if percent, resolves against variant pool capacity).
  - Output: `PoolDeductionResultDTO` implementing `\ArrayAccess` and `toArray()`.
  - Cascade: `marketing_pool_deducted` passed to `InitializeReferralCommissionAction`; `license_pool_deducted` passed to `InitializeFeedbackSessionCommissionAction`.
- [x] 6. Synthesize findings and write `handoff.md`.
  - Written to: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m3_checkout/handoff.md`
- [x] 7. Send completion message to parent.
