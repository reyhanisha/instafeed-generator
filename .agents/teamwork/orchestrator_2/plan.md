# Execution Plan — Voucher Scheme V.2 Successor Orchestration

## Roadmap Overview

### Milestone M2: Unified Voucher Management & Pool Allocation Snapshots (R2)
1. **Explorer Investigation**: Inspect existing migrations (`2026_10_02_000002_add_pool_columns_to_vouchers_table.php`, `2026_10_02_000003_create_voucher_affiliates_table.php`), `Voucher.php`, `VoucherService.php`, and `voucher.blade.php`.
2. **Worker Implementation**:
   - Run additive migrations safely (`add_pool_columns_to_vouchers_table`, `create_voucher_affiliates_table`).
   - Update `app/Models/Voucher.php` and create `app/Models/VoucherAffiliate.php`.
   - Implement `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php` and `GenerateAffiliateVoucherCodeAction.php`.
   - Implement match condition evaluation (`any` vs `all`) in `VoucherService.php`.
   - Create `VoucherSimulationApiController.php` and integrate unified voucher store logic.
   - Update Admin UI `resources/views/pages/voucher/voucher.blade.php` (unified form, dynamic simulation, warning badges).
   - Verify unit & feature tests.
3. **Reviewers & Challengers Verification**:
   - 2 Reviewers independently reviewing correctness and interface contracts.
   - 2 Challengers testing edge cases (boundary conditions, collision, match conditions).
4. **Forensic Audit**: Verify genuine implementation (CLEAN verdict).
5. **Gate Check**: Proceed if all pass.

### Milestone M3: Checkout Engine & Commission Deduction Cascade (R3)
1. Explorer mapping of checkout waterfall (`PrepareCheckoutAction`, commission actions).
2. Worker implementation:
   - Migration for `pool_deduction_breakdown` in `voucher_redemptions`.
   - `ApplyPoolBasedVoucherDeductionAction.php`.
   - Refactor `PrepareCheckoutAction.php` to cascade pool deductions into `InitializeReferralCommissionAction` and `InitializeFeedbackSessionCommissionAction`.
   - Persist redemption audit log.
   - Migration / script to deactivate legacy vouchers and add reactivation guard.
3. Review, Challenge, and Forensic Audit.
4. Gate Check.

### Milestone M4: Scoped Automated Testing & Safe Verification (R4)
1. Run full E2E test suite across all 4 tiers (85 tests in `tests/Feature/VoucherSchemeV2/`) with `DatabaseTransactions`.
2. Adversarial coverage hardening (Tier 5).
3. Final Forensic Audit across entire Voucher Scheme V.2 codebase.
4. Gate Check.

### Final Presentation & Delivery
1. Synthesize completion report, architecture changes, and verification evidence.
2. Present complete delivery to human user.
