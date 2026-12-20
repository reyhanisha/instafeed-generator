# BRIEFING — 2026-10-02T08:00:00Z

## Mission
Investigate commission waterfall reductions (referral & feedback session) and legacy voucher deactivation for Milestone M3 of Voucher Scheme V.2.

## 🔒 My Identity
- Archetype: explorer
- Roles: investigator, synthesis
- Working directory: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_m3_commission
- Original parent: 33c5471b-0ecd-4b82-9c07-6f9cbef6e80c
- Milestone: M3 (Voucher Scheme V.2 - Commission Waterfall Reductions & Legacy Voucher Deactivation)

## 🔒 Key Constraints
- Read-only investigation — do NOT implement
- Non-destructive database operations ONLY. NEVER run migrate:fresh, db:wipe, or reset database.
- Adhere to blast radius minimization and architectural consistency.

## Current Parent
- Conversation ID: 33c5471b-0ecd-4b82-9c07-6f9cbef6e80c
- Updated: 2026-10-02T08:00:00Z

## Investigation State
- **Explored paths**:
  - `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php`
  - `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php`
  - `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`
  - `app/Domain/Commerce/Actions/CreateManualRetailTransactionAction.php`
  - `app/Repositories/Voucher/VoucherRepository.php`
  - `app/Services/VoucherService.php`
  - `app/Models/Voucher.php`, `VoucherRedemption.php`, `VoucherAffiliate.php`
  - `resources/views/pages/voucher/voucher.blade.php`
  - `resources/views/pages/referral/voucher/referral-voucher.blade.php`
  - Database voucher tables & live DB inspection (29 vouchers)
  - Existing test suites (`Tier1FeatureCoverageTest`, action unit tests)
- **Key findings**:
  - Referral commission currently deducts full `$voucherValue` using `max(0, $rawCommission - $voucherValue)`. In M3, it must accept `$marketingPoolDeducted` and apply `max(0, $rawCommission - $marketingPoolDeducted)`.
  - Feedback session commission currently deducts `$remainingVoucherAfterReferral` from the legacy cascade. In M3, it must accept `$licensePoolDeducted` and apply `max(0, $rawCommission - $licensePoolDeducted)`. It is fully decoupled from referral commission.
  - Active legacy vouchers in DB: 29 total legacy vouchers (`is_pool_based = false`), 15 currently `active`, 14 `inactive`.
  - Legacy deactivation migration must execute `UPDATE vouchers SET status = 'inactive' WHERE (is_pool_based = false OR is_pool_based IS NULL) AND status = 'active'`.
  - Reactivation guard is currently present in `VoucherRepository::update()` and `voucher.blade.php`, but has 3 critical blind spots: missing in `VoucherRepository::updateReferral()`, missing in `referral-voucher.blade.php`, and absent at model/database level (`Voucher::saving`).
- **Unexplored areas**: None for M3 commission/legacy scope; all core questions fully answered.

## Key Decisions Made
- Fully specified exact method signatures, formulas, call chains, migration scripts, and guard defenses for the implementing worker.

## Artifact Index
- DISPATCH.md — Initial dispatch prompt
- progress.md — Heartbeat and progress tracking
- handoff.md — Comprehensive 5-component handoff report
