# Adversarial Challenge Report: Practitioner-Restricted Voucher

> **Agent**: Challenger 1 (Adversarial Verifier: Checkout & API Tampering)  
> **Target Subsystem**: Practitioner-Restricted Voucher Checkout Safeguards & Tamper Resistance  
> **Status**: COMPLETE  
> **Verdict**: **APPROVE**  
> **Date**: 2026-10-14  

---

## 1. Observation

Direct code inspections, test runs, and empirical verifications yielded the following observations:

### A. Primary Test Suite Execution
Running command:
```bash
php artisan test tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php
```
Result:
- **Status**: PASS (100% green)
- **Tests**: 12 passed
- **Assertions**: 58 assertions
- **Execution Duration**: 9.64s
- **Zero Database Degradation**: All mutations executed inside `DatabaseTransactions`, zero database wipes (`migrate:fresh`, `db:wipe`, truncate).

### B. Adversarial Attack Scenarios (Empirically Executed in `tests/Feature/Commerce/AdversarialVoucherTamperingTest.php`)
Running command:
```bash
php artisan test tests/Feature/Commerce/AdversarialVoucherTamperingTest.php
```
Result:
- **Status**: PASS (100% green)
- **Tests**: 8 passed
- **Assertions**: 17 assertions
- **Execution Duration**: 6.97s

Specific findings per scenario:
1. **Scenario 1: Can a user apply Sarah's voucher with John's practitioner ID in `PrepareCheckoutAction`?**
   - **Empirical Result**: **BLOCKED (Cannot bypass)**.
   - Code path: `app/Domain/Commerce/Actions/PrepareCheckoutAction.php:448-478` and lines `508-514`.
   - `PrepareCheckoutAction` passes `$dto->practitionerId` to `VoucherService::check`. If mismatched, it throws `InvalidArgumentException` containing: `"Voucher ini khusus untuk sesi konsultasi bersama Praktisi Dr. Sarah Practitioner"`.
   - Furthermore, lines 508-514 act as an independent defense-in-depth barrier:
     ```php
     if ($voucher && $voucher->practitioner_id && $requiresPractitioner) {
         if ((string) $dto->practitionerId !== (string) $voucher->practitioner_id) {
             $practitionerUser = $voucher->practitioner ?: \App\Models\User::find($voucher->practitioner_id);
             $practitionerName = $practitionerUser ? $practitionerUser->name : 'yang ditentukan';
             throw new \InvalidArgumentException("Voucher ini khusus untuk sesi konsultasi bersama Praktisi {$practitionerName}");
         }
     }
     ```
   - Verified that zero transaction items or voucher redemptions were created in the database.

2. **Scenario 2: Can a user submit a null practitioner ID when purchasing a consultation with a restricted voucher?**
   - **Empirical Result**: **BLOCKED (Cannot bypass)**.
   - Code path: `app/Domain/Commerce/Actions/PrepareCheckoutAction.php:181-183`.
     ```php
     if ($requiresPractitioner && $dto->practitionerId === null) {
         throw new PractitionerRequiredException();
     }
     ```
   - Both direct purchases of consultation variants and bundle purchases with consultation add-ons (`wantsAddon = true`) evaluate `$requiresPractitioner = true`. When `$dto->practitionerId === null`, `PractitionerRequiredException` terminates execution before pricing, payment links, or transaction creation.

3. **Scenario 3: Can a user switch practitioners in session while a restricted voucher remains active?**
   - **Empirical Result**: **EVICTED & BLOCKED (Cannot bypass)**.
   - Code path: `app/Domain/Commerce/Actions/PrepareCheckoutViewAction.php:380-424`.
     - When a buyer selects a practitioner (Dr. John) stored in `session('TM-spesific-practitioner')` and navigates to the checkout page, `PrepareCheckoutViewAction` evaluates `$this->voucherService->check(...)`.
     - `VoucherService::check` (lines 339-351) compares `session('TM-spesific-practitioner')->id` with `$voucher->practitioner_id`. Because John != Sarah, `check()` returns `status => false`.
     - Line 424 immediately evicts the voucher: `session()->forget('TM-voucher-co')`.
     - If the buyer attempts to bypass view loading by directly calling `PrepareCheckoutAction` with Dr. John while `TM-voucher-co` was previously in session, `PrepareCheckoutAction` rejects the request with the friendly error message.
     - When the buyer switches back to Dr. Sarah, the voucher can be reapplied normally and checkout completes successfully.

### C. Error Message Verification
- **Authoritative Requirement**: `"Voucher ini khusus untuk sesi konsultasi bersama Praktisi [Nama Praktisi]"`.
- **Observed Outputs**:
  - `VoucherService::check` (line 349): `"Voucher ini khusus untuk sesi konsultasi bersama Praktisi {$practitionerName}"`
  - `PrepareCheckoutAction` (lines 475, 512): `"Voucher ini khusus untuk sesi konsultasi bersama Praktisi {$practitionerName}"`
- **Assertion**: Tested with `Dr. Sarah Practitioner` and `Budi Santoso, M.Psi.`. Assertion `assertSame("Voucher ini khusus untuk sesi konsultasi bersama Praktisi Budi Santoso, M.Psi.", $e->getMessage())` passed 100%.

### D. Non-Regression & Frontend Build Verification
1. `tests/Feature/VoucherSchemeV2/AffiliateVoucherUsageTrackingTest.php` -> 5 passed (33 assertions).
2. `tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php` -> 7 passed (40 assertions).
3. `npm run build:vue` -> built cleanly with 0 errors in 22.58s.

---

## 2. Logic Chain

1. **Premise 1**: The security model requires that any consultation voucher with a non-null `practitioner_id` cannot be redeemed with any other practitioner or with no practitioner.
2. **Empirical Proof 1**: Calling `PrepareCheckoutAction::execute()` with Dr. Sarah's voucher and Dr. John's ID consistently throws `InvalidArgumentException` before creating any transaction.
3. **Empirical Proof 2**: Calling `PrepareCheckoutAction::execute()` with a null practitioner ID on a consultation variant or bundle with consultation child consistently throws `PractitionerRequiredException`.
4. **Empirical Proof 3**: Tampering with session variables (`TM-spesific-practitioner` vs `TM-voucher-co`) causes `PrepareCheckoutViewAction` to detect the discrepancy on load and immediately evict `TM-voucher-co`. Direct API calls are also blocked by `PrepareCheckoutAction`.
5. **Empirical Proof 4**: The exact Indonesian message format specified in `ORIGINAL_REQUEST.md` (`"Voucher ini khusus untuk sesi konsultasi bersama Praktisi [Nama Praktisi]"`) is returned consistently across both `VoucherService` and `PrepareCheckoutAction`.
6. **Inference**: The implementation provides true defense-in-depth (view-level session eviction, service-level validation, and action-level invariant enforcement), preventing unauthorized practitioner substitutions at both the UI and API levels.

---

## 3. Caveats

- **Network Gateway Mocking**: Testing checkout orchestration utilizes a mocked `PaymentGatewayContract` to prevent external network calls to third-party payment providers (Xendit), which is standard practice for unit and feature testing.
- **Session Lifecycles in CLI**: Session testing in feature tests uses Laravel's `Session` facade within test transactions, accurately simulating web requests without requiring headless browser runs.

---

## 4. Conclusion

The implementation of **Practitioner-Restricted Voucher** checkout safeguards and API tamper resistance is robust, secure, and compliant with all authoritative requirements in `ORIGINAL_REQUEST.md` (2026-10-14T12:07:30Z) and `PROJECT.md`.

- Sarah's voucher cannot be applied with John's practitioner ID.
- Null practitioner ID cannot be submitted for consultation variants or bundles with consultation variants.
- Practitioner switching in session automatically evicts the mismatched voucher.
- The exact Indonesian friendly message is verified.
- Existing suites and frontend builds pass cleanly.

**Final Verdict**: **APPROVE**.

---

## 5. Verification Method

To independently verify this evaluation, run the following commands from the project root:

```bash
# 1. Primary Feature Test Suite (12 tests)
php artisan test tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php

# 2. Adversarial Challenge Test Suite (8 tests)
php artisan test tests/Feature/Commerce/AdversarialVoucherTamperingTest.php

# 3. Non-Regression Suites (12 tests)
php artisan test tests/Feature/VoucherSchemeV2/AffiliateVoucherUsageTrackingTest.php tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php

# 4. Frontend Asset Build
npm run build:vue
```
