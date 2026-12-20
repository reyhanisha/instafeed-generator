# Handoff Report — Reviewer 2: Architectural, Security & Edge Case Review

**Reviewer**: Reviewer 2 (`reviewer_2` — Reviewer & Adversarial Critic)  
**Parent / Caller**: Lead Orchestrator (`078e3a01-8755-4d48-befd-a25df1a7313d`)  
**Feature**: Practitioner-Restricted Voucher (`tm-web`)  
**Verdict**: **APPROVE**  
**Date**: 2026-10-14  

---

## 1. Observation

Direct observations and evidence gathered during the review:

### A. Backward Compatibility for Existing General Vouchers (`practitioner_id = NULL`)
- In `database/migrations/2026_10_14_000002_add_practitioner_id_to_vouchers_table.php` (lines 14–19):
  ```php
  Schema::table('vouchers', function (Blueprint $table) {
      if (!Schema::hasColumn('vouchers', 'practitioner_id')) {
          $table->uuid('practitioner_id')->nullable()->after('user_id');
          $table->foreign('practitioner_id')->references('id')->on('users')->nullOnDelete();
      }
  });
  ```
  The column is nullable with `nullOnDelete()`, so existing vouchers default to `NULL` without data mutation or integrity loss.
- In `app/Models/Voucher.php` (lines 105–108):
  ```php
  public function practitioner(): BelongsTo
  {
      return $this->belongsTo(User::class, 'practitioner_id');
  }
  ```
  Returns `null` smoothly when `practitioner_id` is null.
- In `app/Services/VoucherService.php` (line 295):
  ```php
  if ($voucher->practitioner_id) {
  ```
  When `practitioner_id` is null, the restriction guard is skipped completely, allowing checkout with any practitioner.
- In `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (line 508):
  ```php
  if ($voucher && $voucher->practitioner_id && $requiresPractitioner) {
  ```
  Bypassed when `practitioner_id` is null.

### B. Tamper-Proofing Against Malicious Client Direct API Calls
- If a client attempts to bypass the lock and submit a different practitioner via `POST /checkout` with `spesific_practitioner`:
  1. `VoucherService::check` (lines 341–350):
     ```php
     if ($selectedPractitionerId && (string) $selectedPractitionerId !== (string) $voucher->practitioner_id) {
         $practitionerUser = $voucher->practitioner ?: \App\Models\User::find($voucher->practitioner_id);
         $practitionerName = $practitionerUser ? $practitionerUser->name : 'yang ditentukan';

         DB::rollBack();
         return [
             'status' => false,
             'is_valid_voucher_code' => true,
             'message' => "Voucher ini khusus untuk sesi konsultasi bersama Praktisi {$practitionerName}"
         ];
     }
     ```
  2. `PrepareCheckoutAction.php` (lines 475–478 and 508–514):
     ```php
     if ($voucher && $voucher->practitioner_id && $requiresPractitioner) {
         if ((string) $dto->practitionerId !== (string) $voucher->practitioner_id) {
             $practitionerUser = $voucher->practitioner ?: \App\Models\User::find($voucher->practitioner_id);
             $practitionerName = $practitionerUser ? $practitionerUser->name : 'yang ditentukan';
             throw new \InvalidArgumentException("Voucher ini khusus untuk sesi konsultasi bersama Praktisi {$practitionerName}");
         }
     }
     ```
  3. `CheckoutController.php` (lines 274–279):
     ```php
     } catch (\InvalidArgumentException $e) {
         Log::error($e->getMessage());
         return response()->json([
             'status'  => false,
             'message' => $e->getMessage(),
         ], 422);
     }
     ```
     The tampering attempt is intercepted before transaction creation and returned as an HTTP 422 JSON error with the friendly message.
- If a client attempts to omit `practitioner_id` entirely on a consultation variant:
  `PrepareCheckoutAction.php` (line 181):
  ```php
  if ($requiresPractitioner && $dto->practitionerId === null) {
      throw new PractitionerRequiredException();
  }
  ```
  And if passed as an empty string, `(string) $dto->practitionerId !== (string) $voucher->practitioner_id` evaluates to true, triggering `InvalidArgumentException`.

### C. Financial Attribution Integrity (`license_pool` Deduction Attribution)
- In `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`:
  1. Practitioner assignment is written to the database (lines 892–897):
     ```php
     if ($dto?->practitionerId) {
         TransactionPractitionerAssignments::create([
             'transaction_id' => $transaction->id,
             'practitioner_id' => $dto->practitionerId,
         ]);
     }
     ```
  2. Pool deduction is executed via `ApplyPoolBasedVoucherDeductionAction`, recording the exact breakdown in `VoucherRedemption` (line 982):
     ```php
     'pool_deduction_breakdown' => $poolDeduction?->poolDeductionBreakdown,
     ```
  3. Feedback session commission action receives the exact `licensePoolDeducted` (lines 1034–1039):
     ```php
     app(InitializeFeedbackSessionCommissionAction::class)->execute(
         $transaction,
         $variant,
         $poolDeduction ? $poolDeduction->licensePoolDeducted : 0,
     );
     ```
- In `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php` (lines 48–50 and 84–95):
  ```php
  $practitioner = $this->getPractitioner($transaction);
  $practitionerId = $practitioner?->id; // Resolves from TransactionPractitionerAssignments
  ...
  $rawCommission = $this->resolveCommissionRuleValueAction->execute(
      userId: $practitionerId,
      ...
  );
  $commissionAmount = max(0, $rawCommission - $deduction);
  ```
  The restricted practitioner's fee attribution is directly deducted by the voucher's `license_pool` deduction amount, preserving financial attribution integrity.

### D. User Interface Specifications & Error Messages
- **Exact Indonesian Friendly Error Message**: Verified verbatim in `VoucherService.php:349` and `PrepareCheckoutAction.php:512`:
  `"Voucher ini khusus untuk sesi konsultasi bersama Praktisi {$practitionerName}"`
- **UI Lock Badges**: Verified in:
  - `resources/views/front/pages/transaction/partials/checkout-v2/order-summary.blade.php` (line 214): `Terkunci oleh Voucher {{ $lockedVoucherCode }}`
  - `resources/views/front/pages/transaction/select-practitioner-v2.blade.php` (line 665): `Pilihan Praktisi Terkunci oleh Voucher {{ $lockedVoucherCode }}`
  - `resources/views/front/pages/transaction/partials/list-of-practitioners-checkout.blade.php` (line 304): `Terkunci oleh Voucher {{ $lockedVoucherCode }}`
- **UI Action Lock States**:
  - `order-summary.blade.php` (line 220–226): "Ganti Praktisi" button disabled with tooltip.
  - `list-of-practitioners-checkout.blade.php` (line 258 and 351–357): Locked practitioner card highlighted with `border: 2px solid #00A7E1;`, non-matching practitioner buttons disabled with label `"Terkunci"` and lock icon.
  - `select-practitioner-v2.blade.php` (line 1256–1266): Detail modal button disabled with `"Terkunci oleh Voucher"`.
  - `select-practitioner-v2.blade.php` (line 1290–1293): Auto-selects locked practitioner into session if not yet selected.
  - `scripts.blade.php` (lines 1253–1257 and 1283–1287): Automatically reloads checkout page on applying or removing restricted vouchers to ensure UI lock/unlock state synchronization.

### E. Adversarial & Integrity Violation Inspection
- Verified: Zero hardcoded test results embedded in source code (no test environment shortcuts, no test bypassing).
- Verified: Zero dummy or facade implementations (full end-to-end integration across migrations, Eloquent models, admin views, checkout actions, and commission engines).
- Verified: Zero fabricated verification outputs.

### F. Automated Test Runs & Asset Compilation
1. **Primary Feature Test Suite**:
   Command: `php artisan test tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php`
   Result: **PASS** (12 passed, 58 assertions, Duration: 13.10s)
2. **Checkout Pool Deduction Test Suite**:
   Command: `php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php`
   Result: **PASS** (7 passed, 41 assertions, Duration: 3.49s)
3. **Regression Test Suites**:
   Command: `php artisan test tests/Feature/VoucherSchemeV2/AffiliateVoucherUsageTrackingTest.php tests/Feature/Admin/VoucherDetailAndMonitoringTest.php`
   Result: **PASS** (10 passed, 68 assertions, Duration: 7.22s)
4. **Frontend Asset Compilation**:
   Command: `npm run build:vue`
   Result: **PASS** (Exit code 0, built in 20.80s, all Vue components bundled cleanly)

---

## 2. Logic Chain

1. **Observation 1A -> Backward Compatibility Confirmed**:
   Because `practitioner_id` is nullable with a default of `NULL` in the database and handled with null-safe conditions (`if ($voucher->practitioner_id)`) across `VoucherService` and `PrepareCheckoutAction`, existing vouchers remain fully functional for all practitioners without regression.
2. **Observation 1B -> Tamper-Proofing Verified**:
   Because `PrepareCheckoutAction` and `VoucherService@check` independently validate the client-provided practitioner against `$voucher->practitioner_id` on the server, any attempt to tamper with the payload via direct API calls (`spesific_practitioner = <tampered_id>`) is blocked with an HTTP 422 `InvalidArgumentException` before transaction insertion or payment gateway communication.
3. **Observation 1C -> Financial Attribution Integrity Verified**:
   Because the transaction binds the validated practitioner in `TransactionPractitionerAssignments`, and `InitializeFeedbackSessionCommissionAction` directly resolves that practitioner to calculate commission and deduct `licensePoolDeducted`, the financial burden of the voucher is accurately attributed to the locked practitioner.
4. **Observation 1D -> Spec Conformance Verified**:
   All error messages, UI badges, and lock/disable states conform strictly to `ORIGINAL_REQUEST.md` (section ## 2026-10-14T12:07:30Z) and `PROJECT.md`.
5. **Observation 1E & 1F -> Execution & Integrity Certified**:
   All 12 feature test cases and 17 regression test cases pass cleanly without database resets, and assets compile cleanly. Zero integrity violations found.

---

## 3. Caveats

- **Laravel Mix Note**: As documented in the project documentation, `npm run build:vue` (Vite) is the authoritative frontend build command for Vue assets; `npm run production` (Laravel Mix) contains pre-existing legacy path resolution issues unrelated to this feature.
- **Database Non-Destructive Invariant**: All tests rely on `DatabaseTransactions` to ensure zero state degradation on development/production databases.

---

## 4. Conclusion

The Practitioner-Restricted Voucher feature satisfies all architectural, security, edge-case, and user requirement specifications:
- Backward compatibility is 100% preserved.
- Tamper-proofing is robustly enforced on the backend.
- Financial attribution and `license_pool` deduction are accurately credited.
- UI lock states and Indonesian friendly error messages match specifications.
- Asset build and test suites pass 100% green with zero integrity violations.

**Verdict**: **APPROVE**

---

## 5. Verification Method

To independently reproduce and verify this review:

1. **Frontend Asset Compilation**:
   ```bash
   npm run build:vue
   ```
   *Expected outcome*: Exit code 0, all assets compiled cleanly.

2. **Primary Feature Test Suite**:
   ```bash
   php artisan test tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php
   ```
   *Expected outcome*: 12 passed (58 assertions).

3. **Pool Deduction Test Suite**:
   ```bash
   php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php
   ```
   *Expected outcome*: 7 passed (41 assertions).

4. **Regression Test Suites**:
   ```bash
   php artisan test tests/Feature/VoucherSchemeV2/AffiliateVoucherUsageTrackingTest.php tests/Feature/Admin/VoucherDetailAndMonitoringTest.php
   ```
   *Expected outcome*: 10 passed (68 assertions).
