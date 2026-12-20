# Adversarial Challenger Report: Pool Economics & Multi-Item Edge Cases

**Agent:** Challenger 2 (`challenger_2`)  
**Role:** EMPIRICAL CHALLENGER (Adversarial Verifier: Pool Economics & Multi-Item Edge Cases)  
**Parent Agent:** `078e3a01-8755-4d48-befd-a25df1a7313d`  
**Verdict:** **APPROVE**  
**Timestamp:** 2026-10-14T13:25:00Z  

---

## 1. Observation

### 1.1 Direct Test Execution Commands and Verbatim Results

#### Command 1: Practitioner-Restricted Voucher Suite
```bash
php artisan test tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php
```
**Result:**
```text
   PASS  Tests\Feature\Commerce\VoucherPractitionerRestrictionTest
  ✓ tier1 voucher model practitioner relationship persists and resolves user                                     0.32s  
  ✓ tier1 checkout with matching practitioner succeeds and creates assignment                                    0.90s  
  ✓ tier1 checkout with general voucher null practitioner allows any practitioner                                1.44s  
  ✓ tier2 voucher service check rejects mismatched practitioner with friendly message                            0.31s  
  ✓ tier2 prepare checkout action rejects mismatched practitioner with friendly message                          0.47s  
  ✓ tier2 prepare checkout action rejects missing practitioner on consultation variant                           0.31s  
  ✓ tier2 voucher service check returns practitioner metadata when matching                                      0.41s  
  ✓ tier2 practitioner voucher scoped to consultation rejected on non consultation product                       0.30s  
  ✓ tier3 pool based practitioner voucher deducts license pool and attributes to restricted practitioner         1.09s  
  ✓ tier3 multi affiliate and practitioner voucher redemptions attribution                                       0.93s  
  ✓ tier4 complete real world checkout flow simulation                                                           0.98s  
  ✓ tier4 bundle consultation purchase with practitioner voucher                                                 1.21s  

  Tests:    12 passed (58 assertions)
  Duration: 15.23s
```

#### Command 2: Pool Deduction Non-Regression Suite
```bash
php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php
```
**Result:**
```text
   PASS  Tests\Feature\Commerce\PrepareCheckoutPoolDeductionTest
  ✓ checkout with pool based voucher applies deduction and persists breakdown                                    0.64s  
  ✓ checkout with legacy voucher persists null pool deduction breakdown                                          0.70s  
  ✓ referral commission reduced strictly by marketing pool                                                       0.31s  
  ✓ feedback session commission reduced strictly by license pool                                                 0.35s  
  ✓ campaign and margin deductions do not reduce commissions                                                     0.33s  
  ✓ legacy voucher reactivation blocked at all layers                                                            0.28s  
  ✓ repository blocks legacy voucher reactivation                                                                0.27s  

  Tests:    7 passed (41 assertions)
  Duration: 4.22s
```

#### Command 3: Empirical Adversarial Stress Test Suite (Authored by Challenger 2)
```bash
php artisan test tests/Feature/Commerce/ChallengerPoolEconomicsStressTest.php
```
**Result:**
```text
   PASS  Tests\Feature\Commerce\ChallengerPoolEconomicsStressTest
  ✓ stress pool economics dual deduction isolation in bundle                                                     1.36s  
  ✓ stress bundle with assessment primary rejects mismatched practitioner                                        0.55s  
  ✓ stress bundle with consultation addon rejects missing practitioner                                           0.31s  
  ✓ stress license pool deduction floor at zero                                                                  0.37s  
  ✓ stress marketing pool deduction floor at zero                                                                0.38s  
  ✓ stress general voucher does not penalize unrelated affiliate                                                 1.00s  
  ✓ stress voucher service check cart variants override enforces restriction                                     0.51s  
  ✓ stress inactive or unavailable practitioner rejected                                                         0.46s  
  ✓ stress zero license pool deduction leaves practitioner fee intact                                            1.11s  
  ✓ stress affiliate voucher enforces practitioner restriction                                                   0.42s  

  Tests:    10 passed (31 assertions)
  Duration: 7.40s
```

#### Command 4: Complete Commerce Feature Test Directory Run
```bash
php artisan test tests/Feature/Commerce/
```
**Result:**
```text
   PASS  Tests\Feature\Commerce\AdversarialVoucherTamperingTest (8 passed, 17 assertions)
   PASS  Tests\Feature\Commerce\ChallengerPoolEconomicsStressTest (10 passed, 31 assertions)
   PASS  Tests\Feature\Commerce\PrepareCheckoutPoolDeductionTest (7 passed, 41 assertions)
   PASS  Tests\Feature\Commerce\VoucherPractitionerRestrictionTest (12 passed, 58 assertions)

  Tests:    37 passed (147 assertions)
  Duration: 22.62s
```

### 1.2 Implementation Observations in Codebase

1. **Practitioner Payout Deduction Attribution (`InitializeFeedbackSessionCommissionAction.php`)**:
   - Lines 48-51 & 93-100:
     ```php
     $practitioner = $this->getPractitioner($transaction);
     $practitionerId = $practitioner?->id;
     ...
     $rawCommission = $this->resolveCommissionRuleValueAction->execute(
         userId:                   $practitionerId,
         masterPractitionerTierId: $practitionerTierId,
         productVariantIds:        $productVariantIds,
         actionType:               'feedback_session',
         grossPrice:               $totalGrossPrice,
         netProfit:                $totalNetProfit,
     );
     // Deduct practitioner/license pool voucher deduction.
     $commissionAmount = max(0, $rawCommission - $deduction);
     ```
   - Lines 121-124: Practitioner is strictly resolved from `$transaction->transactionPractitionerAssignments?->practitioner`.
   - The license pool deduction (`$deduction = $poolDeduction->licensePoolDeducted`) directly reduces the payout owed to this assigned practitioner. If `$deduction > $rawCommission`, `max(0, ...)` floors the payout at 0 without negative balances or calculation exceptions.

2. **Affiliate Referral Attribution Isolation (`PrepareCheckoutAction.php`)**:
   - Lines 997-1018:
     ```php
     $commissionUser = CommissionUserConfig::where('referral_code', $referralCode)->first();
     $isAffiliatorVoucher = false;
     if ($commissionUser && $commissionUser->user_id) {
         $targetAffUserId = (string) $commissionUser->user_id;
         if ((string) $voucher->user_id === $targetAffUserId) {
             $isAffiliatorVoucher = true;
         } elseif ($voucher->affiliates()->where('user_id', $targetAffUserId)->where('is_active', true)->exists()) {
             $isAffiliatorVoucher = true;
         }
     }
     $marketingPoolDeductionForReferral = ($isAffiliatorVoucher && $poolDeduction)
         ? $poolDeduction->marketingPoolDeducted
         : 0;
     ```
   - Marketing pool deductions reduce referral commission ONLY if the voucher is attributed to that affiliator. Unrelated general vouchers do NOT reduce the affiliate's commission.
   - License pool deductions do NOT bleed into referral commission, and marketing pool deductions do NOT bleed into practitioner fee.

3. **Multi-Item & Bundle Safeguard (`PrepareCheckoutAction.php` & `VoucherService.php`)**:
   - Lines 163-179 (`PrepareCheckoutAction.php`): When purchasing a bundle where the primary variant is an assessment, the system inspects `$bundleRelation->items` for child variants with `fulfillment_type === 'manual_service'`. If found, `$requiresPractitioner` is set to `true`.
   - Lines 181-183: If `$requiresPractitioner && $dto->practitionerId === null`, throws `PractitionerRequiredException`.
   - Lines 508-514:
     ```php
     if ($voucher && $voucher->practitioner_id && $requiresPractitioner) {
         if ((string) $dto->practitionerId !== (string) $voucher->practitioner_id) {
             $practitionerUser = $voucher->practitioner ?: \App\Models\User::find($voucher->practitioner_id);
             $practitionerName = $practitionerUser ? $practitionerUser->name : 'yang ditentukan';
             throw new \InvalidArgumentException("Voucher ini khusus untuk sesi konsultasi bersama Praktisi {$practitionerName}");
         }
     }
     ```
   - Lines 327-351 (`VoucherService.php`): In multi-item carts where `$cartVariantsOverride` is provided, `VoucherService` inspects all variants in the cart. If any variant is `manual_service`, it enforces that the selected practitioner matches `$voucher->practitioner_id`, returning friendly error `Voucher ini khusus untuk sesi konsultasi bersama Praktisi [Nama]` on mismatch.

4. **Database Safety**:
   - All 4 test classes (`VoucherPractitionerRestrictionTest`, `PrepareCheckoutPoolDeductionTest`, `AdversarialVoucherTamperingTest`, `ChallengerPoolEconomicsStressTest`) use `Illuminate\Foundation\Testing\DatabaseTransactions`.
   - Zero tests use `RefreshDatabase`, `DatabaseMigrations`, or execute `migrate:fresh`, `db:wipe`, or `truncate`. Existing database rows and historical transactions remain 100% intact.

---

## 2. Logic Chain

1. **Premise 1 (Attribution Accuracy)**: Requirement R3 mandates that license pool deductions reduce practitioner fee and attribute to the restricted practitioner, while marketing pool deductions reduce referral commission.
2. **Observation 1**: In `InitializeFeedbackSessionCommissionAction.php` lines 48-96, the practitioner is resolved via `transactionPractitionerAssignments`. The fee is computed as `max(0, $rawCommission - $deduction)`, where `$deduction` is `$poolDeduction->licensePoolDeducted`.
3. **Inference 1**: Because `transactionPractitionerAssignments` stores the exact practitioner bound to the voucher, the deduction is directly attributed to that practitioner's feedback session commission.
4. **Premise 2 (Deduction Isolation)**: In a combined checkout (bundle containing assessment and consultation, with an affiliate referral code and a pool voucher deducting both marketing and license pools), neither deduction must pollute the other.
5. **Observation 2**: In `ChallengerPoolEconomicsStressTest::test_stress_pool_economics_dual_deduction_isolation_in_bundle`, a bundle was checked out with marketing_pool deduction = 15,000 and license_pool deduction = 35,000. Practitioner raw fee of 100,000 resulted in exactly 65,000 (100k - 35k), and affiliate raw referral of 40,000 resulted in exactly 25,000 (40k - 15k).
6. **Inference 2**: The deductions are strictly isolated and attributed to their respective pool budgets without cross-contamination.
7. **Premise 3 (Multi-Item & Bundle Integrity)**: A cart containing a non-consultation item (such as an online assessment) bundled with a consultation item must enforce the practitioner restriction on the consultation item.
8. **Observation 3**: In `test_stress_bundle_with_assessment_primary_rejects_mismatched_practitioner`, submitting Practitioner B on a bundle whose parent is an assessment variant and child is a consultation variant threw an `InvalidArgumentException` with message: `"Voucher ini khusus untuk sesi konsultasi bersama Praktisi Dr. Empirical Alice"`. Furthermore, `Transaction::count()` remained unchanged, proving zero orphaned records.
9. **Inference 3**: Multi-item bundle transactions safely guard against unauthorized practitioner selection across all item permutations.
10. **Premise 4 (Database Safety)**: In compliance with R4 & R5, testing must never wipe the database.
11. **Observation 4**: All 37 feature tests ran within database transactions and rolled back cleanly upon completion.
12. **Conclusion**: The implementation satisfies all functional, architectural, economic, and safety requirements.

---

## 3. Caveats

1. **Payment Gateway Network Calls**: Payment gateway calls are mocked using `PaymentGatewayContract` mock instances in test runs to prevent real external API calls to Xendit.
2. **Product Price Pool Capacity**: Pool deductions in `ApplyPoolBasedVoucherDeductionAction` are capped by the variant's configured pool capacities (`ProductPrice`). When testing pool deductions, the underlying product variant must have non-zero pool ceilings configured.
3. No other caveats.

---

## 4. Conclusion

**Verdict: APPROVE**

The practitioner-restricted voucher subsystem and pool deduction mechanics operate with complete financial integrity, strict attribution isolation, and robust multi-item boundary validation:
1. `license_pool` deductions are attributed directly and exclusively to the locked practitioner's feedback session payout, with non-negative lower bounding (`max(0, ...)`).
2. `marketing_pool` deductions reduce affiliate commissions only when attributed, without interfering with the practitioner fee or restriction.
3. Bundled purchases containing both assessment and consultation variants enforce practitioner auto-locking, rejection of mismatches, and rejection of null selections.
4. Database safety is 100% maintained with clean transactional rollback.

---

## 5. Verification Method

To independently reproduce and verify this verdict, run the following commands from the project root:

1. **Run Practitioner Restriction Feature Test Suite:**
   ```bash
   php artisan test tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php
   ```
   *Expected:* 12 passed (58 assertions).

2. **Run Pool Deduction Non-Regression Suite:**
   ```bash
   php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php
   ```
   *Expected:* 7 passed (41 assertions).

3. **Run Adversarial Stress Test Suite:**
   ```bash
   php artisan test tests/Feature/Commerce/ChallengerPoolEconomicsStressTest.php
   ```
   *Expected:* 10 passed (31 assertions).

4. **Run Complete Commerce Feature Suites:**
   ```bash
   php artisan test tests/Feature/Commerce/
   ```
   *Expected:* 37 passed (147 assertions).

**Invalidation Conditions:**
- Any regression or failure in commission deduction isolation between `license_pool` and `marketing_pool`.
- Any leak where a bundle with consultation allows checkout with a mismatched practitioner or null practitioner.
- Any test execution that resets or alters existing database records outside transaction rollback.
