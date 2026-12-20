# Handoff Report — Quality & Adversarial Review: Practitioner-Restricted Voucher

**Reviewer**: Reviewer 1 (Teamwork Reviewer & Adversarial Critic)  
**Date**: 2026-10-14  
**Working Directory**: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/reviewer_1`  
**Verdict**: **APPROVE**

---

## 1. Observation

Direct, verbatim observations collected from independent codebase inspection, command execution, and test runs:

1. **Database Schema & Model Integrity (R1)**:
   - Migration file: `database/migrations/2026_10_14_000002_add_practitioner_id_to_vouchers_table.php`
     - Lines 14–19:
       ```php
       Schema::table('vouchers', function (Blueprint $table) {
           if (!Schema::hasColumn('vouchers', 'practitioner_id')) {
               $table->uuid('practitioner_id')->nullable()->after('user_id');
               $table->foreign('practitioner_id')->references('id')->on('users')->nullOnDelete();
           }
       });
       ```
     - Non-destructive, nullable, guarded with `hasColumn`, uses `nullOnDelete()`. Existing vouchers remain unchanged with `NULL`.
   - Model file: `app/Models/Voucher.php`
     - Lines 34: `'practitioner_id'` added to `getActivitylogOptions()->logOnly`.
     - Lines 105–108:
       ```php
       public function practitioner(): BelongsTo
       {
           return $this->belongsTo(User::class, 'practitioner_id');
       }
       ```

2. **Admin Management & Repository Implementation (R2)**:
   - Controller: `app/Http/Controllers/Admin/AdminVoucherController.php`
     - Lines 82–100, 138–160: Queries active practitioners (`roles.name = 'practitioner'` or `profile.user_type` in `['practitioner', 'dev-practitioner']` and `status = 'active'`) and passes `$practitioners` to view `'pages.voucher.voucher-form'`.
     - Lines 384, 553: Validation rule `'practitioner_id' => 'nullable|exists:users,id'` enforced on both `add()` and `update()`.
   - Repository: `app/Repositories/Voucher/VoucherRepository.php`
     - Line 22: `Voucher::with(['products', 'redemptions', 'affiliates.user', 'practitioner'])` eager loads the relationship in `getDataTable()`.
     - Line 87: Persists `'practitioner_id' => !empty($data['practitioner_id']) ? $data['practitioner_id'] : null` on `create()`.
     - Lines 211–213: Persists `practitioner_id` on `update()`.
   - Admin Views:
     - `resources/views/pages/voucher/voucher-form.blade.php`: Lines 559–592 define `#practitioner-restriction-card` with Select2 dropdown. Lines 1505–1523 define `checkConsultationSelection()` that dynamically shows the card if consultation items (`fulfillment_type === 'manual_service'`, `CONS-` SKU, or consultation slug) are selected and hides + clears it otherwise. Lines 2952–2957 handle AJAX submission payload.
     - `resources/views/pages/voucher/voucher.blade.php`: Lines 233–243 render badge `Praktisi: ${pracName}` using `window.escapeHtml(row.practitioner.name)` for XSS prevention.
     - `resources/views/pages/voucher/voucher-detail.blade.php`: Lines 370–393 render a dedicated alert card showing the locked practitioner's name, email, and explanatory notice.

3. **Backend Safeguard & Checkout Validation (R3)**:
   - Service: `app/Services/VoucherService.php`
     - Lines 13: `public function check($voucherCode, $productId, $variantId = null, ?array $cartVariantsOverride = null, ?string $practitionerIdOverride = null)`
     - Lines 295–351: Detects consultation variants across cart items; validates whether `$selectedPractitionerId` matches `$voucher->practitioner_id`. If mismatched, rolls back and returns `status => false` with exact message: `"Voucher ini khusus untuk sesi konsultasi bersama Praktisi {$practitionerName}"`.
     - Lines 353–366: Auto-populates `session(['TM-spesific-practitioner' => ...])` if no practitioner was previously selected, and sets `should_refresh = true`.
     - Lines 397–398: Returns `'practitioner_id'` and `'practitioner_name'` in the return array.
   - Action: `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`
     - Lines 448: Passes `$dto->practitionerId` to `$this->voucherService->check(...)`.
     - Lines 475–478: Intercepts error response and throws `InvalidArgumentException` with the friendly message if restricted.
     - Lines 508–514: Double-guard check:
       ```php
       if ($voucher && $voucher->practitioner_id && $requiresPractitioner) {
           if ((string) $dto->practitionerId !== (string) $voucher->practitioner_id) {
               $practitionerUser = $voucher->practitioner ?: \App\Models\User::find($voucher->practitioner_id);
               $practitionerName = $practitionerUser ? $practitionerUser->name : 'yang ditentukan';
               throw new \InvalidArgumentException("Voucher ini khusus untuk sesi konsultasi bersama Praktisi {$practitionerName}");
           }
       }
       ```
     - Lines 300–304 & 845–850: Consistently creates `TransactionPractitionerAssignments` with `$dto->practitionerId`.
     - Lines 885–896: Preserves `license_pool` deduction cascade via `InitializeFeedbackSessionCommissionAction`.

4. **Frontend Client UI Locking (R4)**:
   - `resources/views/front/pages/transaction/partials/checkout-v2/order-summary.blade.php`:
     - Lines 174–192: Detects locked voucher state via `$voucher`, `$affiliateVoucher`, or session `TM-voucher-co`.
     - Lines 212–216: Renders badge `"Terkunci oleh Voucher {{ $lockedVoucherCode }}"`.
     - Lines 219–233: Replaces "Ganti Praktisi" button with disabled button and explanatory tooltip when locked.
   - `resources/views/front/pages/transaction/select-practitioner-v2.blade.php`:
     - Lines 661–669: Renders warning alert `"Pilihan Praktisi Terkunci oleh Voucher {{ $lockedVoucherCode }}"`.
     - Lines 1256–1259: Disables modal selection button `#btn-modal-select` with `"Terkunci oleh Voucher"` for non-matching practitioners.
     - Lines 1289–1300: Auto-selects the locked practitioner into session on page load if not already selected.
   - `resources/views/front/pages/transaction/partials/list-of-practitioners-checkout.blade.php`:
     - Lines 301–306: Highlights locked practitioner card with badge `"Terkunci oleh Voucher {{ $lockedVoucherCode }}"`.
     - Lines 351–357: Disables selection button on all other practitioner cards with `"Terkunci"` and a lock icon.

5. **Test Runs & Build Verification (R5)**:
   - Command: `php artisan test tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php`
     - Result: `PASS` — 12 passed (58 assertions), Duration: 10.18s.
   - Command: `php artisan test tests/Feature/VoucherSchemeV2/AffiliateVoucherUsageTrackingTest.php tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php tests/Feature/Admin/VoucherDetailAndMonitoringTest.php`
     - Result: `PASS` — 17 passed (109 assertions), Duration: 9.64s.
   - Command: `npm run build:vue`
     - Result: Exited with code 0, built in 19.65s.

---

## 2. Logic Chain

1. **Observation 1 -> Schema Safety & Compatibility**:
   The migration adds `practitioner_id` as a nullable foreign key with `nullOnDelete()`. Existing records default to `NULL`. This directly fulfills R1 and guarantees zero disruption to existing general vouchers and historic database records.
2. **Observation 2 -> Administrative Control & Visibility**:
   `AdminVoucherController` queries eligible active practitioners and validates `practitioner_id`. `voucher-form.blade.php` uses dynamic DOM inspection (`checkConsultationSelection`) to only display the practitioner selector when a consultation variant is included in the voucher, preventing misconfiguration. DataTables and detail views surface the restriction with proper XSS escaping. This completely satisfies R2.
3. **Observation 3 -> Robust Safeguard Against Mismatches**:
   Enforcement happens at two layers:
   - `VoucherService::check()` validates the cart and practitioner override, auto-assigning the practitioner to session if absent and rejecting mismatches.
   - `PrepareCheckoutAction` acts as an authoritative defense-in-depth gatekeeper, rejecting any mismatched `practitioner_id` via `InvalidArgumentException` before payment generation or database persistence.
   - Successful checkouts reliably write to `TransactionPractitionerAssignments` and deduct the practitioner fee from `license_pool`. This completely satisfies R3.
4. **Observation 4 -> Seamless User Experience & Tamper Prevention**:
   Frontend interfaces in `order-summary.blade.php`, `select-practitioner-v2.blade.php`, and `list-of-practitioners-checkout.blade.php` reflect the locked state: auto-selecting the practitioner, badging them with `"Terkunci oleh Voucher [KODE]"`, disabling switching buttons, and blocking modal selection for other practitioners. If the voucher is removed, normal selection behavior is restored. This completely satisfies R4.
5. **Observation 5 -> Zero Integrity Violations & Solid Test Suite**:
   All 12 feature test cases and 17 regression test cases execute without database reset, using non-destructive transactions. Frontend assets compile cleanly under Vite. No hardcoded shortcuts, facades, or fake passes exist in the implementation. This completely satisfies R5.

---

## 3. Caveats

1. **Voucher Removal Flow**: When a buyer removes a locked voucher, the locked status in the summary disappears and "Ganti Praktisi" is re-enabled. The previously auto-selected practitioner remains in the session as the currently selected practitioner until the buyer explicitly switches to another practitioner. This is the expected and intended UX behavior.
2. **Vite vs Mix Asset Tooling**: In tm-web, `npm run build:vue` (Vite) is the official and functional build pipeline. `npm run production` (Laravel Mix) contains a known legacy ESM path issue in unrelated test files, so Vite must be used as specified in `PROJECT.md`.

---

## 4. Conclusion

The Practitioner-Restricted Voucher implementation cleanly, completely, and robustly fulfills all authoritative requirements (R1 through R5) from `ORIGINAL_REQUEST.md`.

- **Verdict**: **APPROVE**
- **Integrity Status**: CLEAN — No hardcoded values, facades, or shortcuts. Real domain logic, database queries, and session management are in place.
- **Safety**: 100% Non-destructive database operations.
- **Test Results**: 12/12 feature tests pass (58 assertions); 17/17 regression tests pass (109 assertions); Vue asset build passes with exit code 0.

---

## 5. Verification Method

To independently re-verify this review:

1. **Run Primary Feature Test Suite**:
   ```bash
   php artisan test tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php
   ```
   *Expected output*: 12 passed (58 assertions).

2. **Run Non-Regression Test Suites**:
   ```bash
   php artisan test tests/Feature/VoucherSchemeV2/AffiliateVoucherUsageTrackingTest.php tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php tests/Feature/Admin/VoucherDetailAndMonitoringTest.php
   ```
   *Expected output*: 17 passed (109 assertions).

3. **Verify Frontend Asset Compilation**:
   ```bash
   npm run build:vue
   ```
   *Expected output*: Exit code 0 with all chunks emitted cleanly.

4. **Verify Database Non-Destructiveness**:
   Inspect `database/migrations/2026_10_14_000002_add_practitioner_id_to_vouchers_table.php` to confirm nullable UUID, `Schema::hasColumn` guard, and zero table drops or truncates.
