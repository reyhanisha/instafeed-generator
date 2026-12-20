# Master Plan: Practitioner-Restricted Voucher Implementation

## Objective
Implement practitioner-restricted voucher functionality on tm-web platform across Database schema & models, Admin Voucher management, Backend checkout engine & safeguards, and Frontend auto-lock practitioner selection interface, backed by comprehensive automated testing without any destructive database operations.

## Architecture & Scope
1. **Database & Models**:
   - Non-destructive migration adding nullable `practitioner_id` foreign key referencing `users(id)` on `vouchers` table.
   - `Voucher` model relation `practitioner(): BelongsTo`.
   - Existing vouchers default to `NULL`.
2. **Admin Interface**:
   - `AdminVoucherController` and Blade views (`resources/views/admin/vouchers/*`).
   - Dynamic practitioner selector showing when consultation products/variants are included.
   - Persisting `practitioner_id` on create/update and displaying in datatable and edit view.
3. **Backend Validation & Checkout**:
   - `VoucherService@checkVoucher`: validate cart matches restricted practitioner if set.
   - User-friendly error message on mismatch: *"Voucher ini khusus untuk sesi konsultasi bersama Praktisi [Nama Praktisi]"*.
   - `PrepareCheckoutAction`: enforce practitioner restriction, ensure `transaction_practitioner_assignments` properly linked, and accurately attribute `license_pool` fee deduction to the restricted practitioner.
4. **Frontend Experience**:
   - Practitioner selection component (`select-practitioner` / checkout flow).
   - Auto-select restricted practitioner and disable/lock alternative selections with badge *"Terkunci oleh Voucher [KODE]"*.
   - Unlock selections if voucher is removed.
5. **Quality Assurance & Safety**:
   - Absolute prohibition against `migrate:fresh`, `db:wipe`, or table truncation.
   - Automated test suite `tests/Feature/VoucherPractitionerRestrictionTest.php`.
   - Non-regression verification on `AffiliateVoucherUsageTrackingTest` and `PrepareCheckoutActionTest`.
   - Frontend asset compilation verification (`npm run build:vue` / `npm run build`).

## Execution Phases
- **Phase 0: Survey**: 3 parallel explorers to inspect DB/models, Admin Blade/controller, and Checkout/Frontend workflows.
- **Phase 1: Project Plan & Contracts**: Compile PROJECT.md and TEST_INFRA.md.
- **Phase 2: Milestone Iteration Loop**:
  - M1: DB Migration & Voucher Model
  - M2: Admin Voucher Controller & Blade
  - M3: Backend Checkout Engine & Safeguard
  - M4: Frontend Practitioner Lock & UI
  - M5: Automated Tests & Regressions
- **Phase 3: Forensic Audit & Review Gate**: Strict verification.
- **Phase 4: Synthesis & Human Report**.
