# Progress — explorer_m3_commission

Last visited: 2026-10-02T07:58:00Z

## Status
- [x] Initialized workspace and briefing
- [x] Read authoritative reference documents (PRD, ORIGINAL_REQUEST.md, PROJECT.md, TEST_READY.md)
- [x] Inspect InitializeReferralCommissionAction.php & callers
- [x] Inspect InitializeFeedbackSessionCommissionAction.php & callers
- [x] Check legacy vouchers in database and codebase (count, status, migration, reactivation guards)
- [ ] Synthesize findings and write handoff.md
- [ ] Send handoff message to parent

## Key Discoveries
1. **InitializeReferralCommissionAction**:
   - Signature: `execute(Transaction $transaction, int $voucherValue, string $referralCode): ?CommissionReferral`
   - Current calculation: `$totalCommission = max(0, $rawCommission - $voucherValue);`
   - In M3: Replace `$voucherValue` with `$marketingPoolDeducted` (or keep positional signature with `$marketingPoolDeducted`), computing `$totalCommission = max(0, $rawCommission - $marketingPoolDeducted)`. If `$marketingPoolDeducted = 0`, affiliator receives full raw commission.
   - Preserves `$commission->raw_commission = $rawCommission;` for audit/backwards compatibility.

2. **InitializeFeedbackSessionCommissionAction**:
   - Signature: `execute(Transaction $transaction, ProductVariant $productVariant, int $remainingVoucherAfterReferral): void`
   - Current calculation: `$commissionAmount = max(0, $rawCommission - $remainingVoucherAfterReferral);`
   - In M3: Replace 3rd parameter with `$licensePoolDeducted = 0`, computing `$commissionAmount = max(0, $rawCommission - $licensePoolDeducted)`. If `$licensePoolDeducted = 0`, practitioner receives full raw commission.
   - Decoupled from referral commission: feedback session deduction no longer depends on whether referral commission absorbed the voucher or not.

3. **Legacy Vouchers in DB**:
   - Total vouchers in DB: 29.
   - All 29 are `is_pool_based = false` (or 0).
   - Status breakdown: 15 active, 14 inactive.
   - Deactivation migration needed (F21): `database/migrations/YYYY_MM_DD_HHMMSS_deactivate_legacy_vouchers.php` running `UPDATE vouchers SET status = 'inactive' WHERE is_pool_based = 0 AND status = 'active'`.

4. **Reactivation Guard & Coverage Gaps**:
   - Enforced in `VoucherRepository::update()` (lines 147-152) and disabled in `voucher.blade.php` datatable (lines 494-502).
   - GAP 1: `VoucherRepository::updateReferral()` (lines 317-325) MISSES the guard! Setting `status = 'active'` for a legacy referral voucher is currently permitted.
   - GAP 2: `referral-voucher.blade.php` datatable does not disable the status switch for legacy inactive vouchers.
   - GAP 3: `VoucherRepository::update()` only guards the status-toggle request. A full form edit request without `status` could modify legacy voucher attributes.
   - Recommendation: Add guard at Eloquent model level (`Voucher::saving` or `VoucherObserver`) as well as in `VoucherRepository::updateReferral()` and `referral-voucher.blade.php`.
