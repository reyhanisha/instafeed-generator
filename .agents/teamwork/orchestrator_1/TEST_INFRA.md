# Test Infrastructure & Specification: Voucher Scheme V.2

> **Document Type:** Test Infrastructure, Methodology, Architecture & Coverage Matrix  
> **Target Subsystem:** Voucher Scheme V.2 (Configurable Pool-Based Voucher Deductions & Commission Allocation)  
> **Author:** `test_writer_e2e_gen2`  
> **Date:** 2026-10-02  
> **Status:** APPROVED & EXECUTABLE  

---

## 1. Test Philosophy & Core Principles

The test suite for Voucher Scheme V.2 adheres to five uncompromising testing principles:

1. **Strict Specification Derivation (Opaque-Box Testing):**
   Every single test assertion is derived authoritatively from `voucher-scheme-v2-prd.md`, `ORIGINAL_REQUEST.md`, and `PROJECT.md`. Tests do not assert idiosyncratic implementation details; they assert contract compliance, mathematical invariants, domain boundaries, and financial payout correctness.

2. **Non-Destructive Database Safety:**
   In accordance with Safety Rule R4, production and development databases must **never** be compromised. Commands such as `migrate:fresh`, `db:wipe`, or schema drop statements are strictly prohibited. All feature tests interact through `Illuminate\Foundation\Testing\DatabaseTransactions` or Mockery isolation, guaranteeing automatic rollback of every mutation upon test completion.

3. **Four-Tier Hierarchy:**
   The test architecture is layered into 4 progressive tiers:
   - **Tier 1 — Feature Coverage:** Exhaustive happy-path and primary specification coverage (minimum 5 test cases per core feature).
   - **Tier 2 — Boundary & Corner Cases:** Rigorous validation of edge values: zero pools, 100% capacity allocations, single-rupiah margins, cent overflows, empty carts, non-existent variants, and floor boundaries.
   - **Tier 3 — Cross-Feature Combinations:** Pairwise interaction testing across orthogonal dimensions: match conditions (`any` vs `all`) $\times$ allocation units (`nominal` vs `percent`) $\times$ affiliate distribution (single vs multi-affiliate) $\times$ checkout cascades.
   - **Tier 4 — Real-World Workload Scenarios:** Multi-step realistic user journeys modeling actual business flows: end-to-end checkout of test/consultation packages, affiliate code referral attribution, combined cart multi-variant discounts, and financial reconciliation.

4. **Self-Containment & Independence:**
   Each test method is fully isolated, instantiating its required fixtures, testing its specific contract, and cleaning up state. Tests do not rely on execution order or persistent state from preceding tests.

5. **Financial Traceability:**
   Every test involving currency units verifies that:
   $$\sum \text{Deductions} \le \text{Base Price}$$
   $$\text{Margin} = \text{Base Price} - \sum \text{Pools} \ge 0$$
   $$\text{Effective Referral Commission} = \max(0, \text{Raw Referral} - \text{Marketing Pool Deducted})$$
   $$\text{Effective Practitioner Fee} = \max(0, \text{Raw Session Fee} - \text{License Pool Deducted})$$

---

## 2. Test Architecture & Directory Layout

The tests are organized under `tests/Feature/VoucherSchemeV2/` with shared fixture traits in `tests/Feature/VoucherSchemeV2/Support/`:

```
tests/
├── Feature/
│   └── VoucherSchemeV2/
│       ├── Support/
│       │   └── VoucherSchemeV2TestHelper.php     # Shared fixture builders & mock factories
│       ├── Tier1FeatureCoverageTest.php          # Tier 1: Core Feature Verification (>=30 tests)
│       ├── Tier2BoundaryCornerCasesTest.php      # Tier 2: Extreme & Boundary Conditions (>=30 tests)
│       ├── Tier3CrossFeatureCombinationsTest.php # Tier 3: Pairwise & Orthogonal Interactions (>=15 tests)
│       └── Tier4RealWorldWorkloadsTest.php       # Tier 4: End-to-End Persona Journeys (>=10 tests)
```

---

## 3. Feature Inventory Coverage Matrix

| Feature ID | Feature Name | Tier 1 (Coverage) | Tier 2 (Boundaries) | Tier 3 (Combinations) | Tier 4 (Workloads) |
|---|---|---|---|---|---|
| **F01-F03** | Pricing Pools & Margin Invariant | 5 test cases | 5 test cases | Covered in pairwise | Package pricing setup |
| **F04-F05** | CommissionRule Cross-Validation & Pool API | 5 test cases | 5 test cases | Ceiling interplay | Admin configuration journey |
| **F07, F10, F16** | Unified Voucher & Frozen Snapshots | 6 test cases | 5 test cases | Mixed units snapshot | Creation to checkout |
| **F11-F12, F23** | Voucher Pool Simulation & Severity Warnings | 6 test cases | 5 test cases | Multi-variant simulation | Real-time preview journey |
| **F08, F14** | Multi-Affiliate Suffix Codes & Pivot | 5 test cases | 5 test cases | Suffix x Match condition | Affiliate distribution journey |
| **F15** | Match Condition Evaluation (`any` vs `all`) | 5 test cases | 5 test cases | Match x Units x Affiliates | Multi-product cart checkout |
| **F09, F17-F20** | Checkout Cascade & Commission Deductions | 6 test cases | 6 test cases | Cascade x Multi-pools | End-to-end checkout & audit |
| **F21-F22** | Legacy Voucher Deactivation & Guard | 5 test cases | 5 test cases | Legacy fallback x checkout | Backward compatibility journey |

---

## 4. Detailed Test Specification by Tier

### 4.1 Tier 1: Feature Coverage (>=5 test cases per feature)

#### Feature Set A: Pricing Pools & Invariant Constraints (F01, F02, F03)
- `test_t1_f01_product_price_exposes_configurable_pools`: Verifies `marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool` attributes exist on `ProductPrice`.
- `test_t1_f02_computed_margin_accessor_calculates_difference`: Confirms `margin = base_price - sum(pools)` dynamically without database column.
- `test_t1_f03_pool_sum_invariant_passes_when_pools_equal_or_less_than_base`: Asserts `ValidatePoolConstraintsAction` approves valid pool configurations.
- `test_t1_f04_pool_sum_invariant_fails_when_pools_exceed_base`: Asserts `ValidatePoolConstraintsAction` returns false / rejects when `sum(pools) > base_price`.
- `test_t1_f05_pool_configuration_api_updates_pools_successfully`: Tests `PUT /api/admin/product-prices/{priceId}/pools` contract and response payload.

#### Feature Set B: CommissionRule Cross-Validation (F04, F05)
- `test_t1_f06_cross_validation_returns_warning_when_marketing_pool_less_than_referral_rule`: Asserts warning payload when marketing pool is below active referral commission rule.
- `test_t1_f07_cross_validation_returns_warning_when_license_pool_less_than_session_rule`: Asserts warning payload when license pool is below active feedback session rule.
- `test_t1_f08_cross_validation_clean_when_pools_exceed_rules`: Returns empty warnings when pool capacities exceed active rules.
- `test_t1_f09_cross_validation_ignores_inactive_rules`: Ensures soft-deleted or inactive rules do not trigger false warnings.
- `test_t1_f10_pool_api_surfaces_cross_validation_warnings_in_json`: Asserts `warnings` array in `PUT /api/admin/product-prices/{priceId}/pools`.

#### Feature Set C: Unified Voucher & Frozen Allocation Snapshots (F07, F10, F16)
- `test_t1_f11_voucher_persists_frozen_pool_allocations_snapshot`: Asserts `pool_allocations` JSON is frozen upon voucher creation.
- `test_t1_f12_voucher_pool_snapshot_immune_to_subsequent_price_edits`: Verifies mutating `ProductPrice` does not alter existing voucher `pool_allocations`.
- `test_t1_f13_voucher_casts_and_flags_is_pool_based`: Checks `is_pool_based` boolean cast and default attributes.
- `test_t1_f14_unified_voucher_supports_general_voucher_without_affiliate`: Creates valid voucher with null user/affiliate.
- `test_t1_f15_unified_voucher_persists_nominal_and_percentage_values`: Validates snapshot structure stores parsed nominal values.

#### Feature Set D: Simulation Action & Warning Severities (F11, F12, F23)
- `test_t1_f16_simulation_calculates_pool_breakdowns_and_remaining_capacities`: Verifies allocated, available, and remaining math.
- `test_t1_f17_simulation_surfaces_amber_warning_when_license_pool_deducted`: Asserts High/Amber warning when license pool > 0.
- `test_t1_f18_simulation_surfaces_blue_warning_when_marketing_pool_deducted`: Asserts Low/Blue warning when marketing pool > 0.
- `test_t1_f19_simulation_shows_green_when_only_campaign_pool_deducted`: Asserts Normal/Green treatment for campaign-only deductions.
- `test_t1_f20_simulation_endpoint_returns_200_with_expected_payload`: Tests `POST /api/admin/vouchers/simulate-pools`.

#### Feature Set E: Multi-Affiliate Codes & Pivot (F08, F14)
- `test_t1_f21_voucher_affiliates_pivot_creates_unique_suffix_codes`: Asserts auto-generation of unique codes (e.g. `PROMO-USER`).
- `test_t1_f22_voucher_affiliates_rejects_duplicate_affiliate_codes`: Asserts unique constraint on `voucher_affiliates.affiliate_code`.
- `test_t1_f23_voucher_affiliates_cascade_deletes_with_voucher`: Asserts foreign key cascade delete.
- `test_t1_f24_voucher_tracks_affiliate_usage_count_independently`: Asserts individual `usage_count` increment per affiliate code.
- `test_t1_f25_voucher_model_exposes_affiliates_has_many_relation`: Asserts `Voucher::affiliates()` relationship.

#### Feature Set F: Match Condition Evaluation (F15)
- `test_t1_f26_match_condition_any_passes_with_single_matching_product`: Asserts condition `'any'` evaluates true when at least 1 item matches.
- `test_t1_f27_match_condition_any_fails_when_no_cart_items_match`: Asserts condition `'any'` evaluates false when 0 items match.
- `test_t1_f28_match_condition_all_passes_when_all_products_present`: Asserts condition `'all'` evaluates true when all specified products are present.
- `test_t1_f29_match_condition_all_fails_when_subset_present`: Asserts condition `'all'` evaluates false when 1 of 2 required products is missing.
- `test_t1_f30_match_condition_all_fails_when_cart_is_empty`: Asserts condition `'all'` rejects empty cart.

#### Feature Set G: Checkout Cascade & Commission Reduction (F09, F17, F18, F19, F20)
- `test_t1_f31_checkout_reduces_referral_commission_by_marketing_pool_deducted`: Asserts `effective_referral = max(0, raw - marketing_deducted)`.
- `test_t1_f32_checkout_reduces_practitioner_commission_by_license_pool_deducted`: Asserts `effective_session = max(0, raw - license_deducted)`.
- `test_t1_f33_checkout_campaign_and_margin_deductions_do_not_reduce_commissions`: Asserts campaign pool deductions do not penalize affiliate/practitioner.
- `test_t1_f34_checkout_persists_pool_deduction_breakdown_in_voucher_redemptions`: Asserts JSON structure in `voucher_redemptions.pool_deduction_breakdown`.
- `test_t1_f35_checkout_floors_commission_at_zero_when_deduction_exceeds_raw`: Asserts no negative commission payouts.

#### Feature Set H: Legacy Voucher Deactivation & Guard (F21, F22)
- `test_t1_f36_legacy_vouchers_flagged_with_is_pool_based_false`: Asserts pre-V.2 vouchers have `is_pool_based = false`.
- `test_t1_f37_legacy_vouchers_marked_inactive`: Asserts pre-V.2 vouchers have `status = 'inactive'`.
- `test_t1_f38_legacy_voucher_reactivation_blocked_by_backend`: Asserts 422 error when attempting to activate `is_pool_based = false` voucher.
- `test_t1_f39_legacy_voucher_rejected_at_checkout`: Asserts checkout check rejects inactive legacy voucher.
- `test_t1_f40_historical_voucher_redemptions_remain_intact`: Asserts existing redemption rows without pool breakdown continue to load without error.

---

### 4.2 Tier 2: Boundary & Corner Cases (>=5 test cases per feature)

- **Zero-Value Pools & Total Absorption:**
  1. `test_t2_b01_zero_pools_yield_100_percent_margin`: When all pools are 0, margin equals base price exactly.
  2. `test_t2_b02_zero_margin_boundary_valid`: When sum(pools) = base_price exactly, margin = 0 (valid, zero profit).
  3. `test_t2_b03_single_rupiah_overflow_rejected`: When sum(pools) = base_price + 1, validation rejects with margin = -1.
  4. `test_t2_b04_negative_pool_rejected`: Negative integer in any pool field is rejected by validator (`min:0`).
  5. `test_t2_b05_zero_capacity_pool_cannot_be_allocated`: When product `transaction_fee_pool` = 0, allocation > 0 is rejected.

- **Discount Boundaries & Over-Deductions:**
  6. `test_t2_b06_100_percent_discount_absorbs_entire_pools`: 100% discount allocating all pools brings final price to 0 without underflow.
  7. `test_t2_b07_marketing_pool_deduction_exceeding_raw_commission_floored_at_zero`: `raw = 25,000`, `deducted = 50,000` $\rightarrow$ `effective = 0`.
  8. `test_t2_b08_license_pool_deduction_exceeding_practitioner_fee_floored_at_zero`: `raw = 100,000`, `deducted = 150,000` $\rightarrow$ `effective = 0`.
  9. `test_t2_b09_commission_rule_at_exact_ceiling_produces_no_warning`: Rule value = Pool value produces 0 warnings.
  10. `test_t2_b10_commission_rule_one_rupiah_above_ceiling_triggers_warning`: Rule value = Pool value + 1 triggers warning.

- **Voucher Allocation & Percentage Conversion Boundaries:**
  11. `test_t2_b11_percentage_allocation_rounds_correctly`: 33.33% of Rp 100,000 rounds to Rp 33,333 without floating point drift.
  12. `test_t2_b12_allocation_exceeding_individual_pool_capacity_rejected`: Requesting Rp 31,000 from a Rp 30,000 marketing pool fails validation.
  13. `test_t2_b13_empty_allocations_rejected_in_simulation`: Empty variant allocations payload returns 422.
  14. `test_t2_b14_non_existent_variant_in_allocations_handled_gracefully`: Returns 422/404 without crashing server.
  15. `test_t2_b15_duplicate_variant_in_payload_sanitized`: Duplicate variant IDs deduplicated safely.

- **Cart & Match Condition Boundaries:**
  16. `test_t2_b16_empty_cart_evaluates_false_for_any_condition`: Empty cart returns false.
  17. `test_t2_b17_empty_cart_evaluates_false_for_all_condition`: Empty cart returns false.
  18. `test_t2_b18_cart_with_extra_unrelated_items_does_not_break_all_condition`: Cart with required [A, B] + unrelated [C] passes `all`.
  19. `test_t2_b19_cart_with_zero_quantity_item_ignored`: Items with qty <= 0 excluded from match check.
  20. `test_t2_b20_single_item_cart_matching_all_condition_with_single_variant_passes`: Single required variant with 1 item in cart satisfies `all`.

- **Affiliate Code Collision Boundaries:**
  21. `test_t2_b21_affiliate_code_generator_handles_special_characters_in_names`: Names with spaces, quotes, emojis sanitized to valid uppercase slugs.
  22. `test_t2_b22_affiliate_code_generator_resolves_name_collision_with_counter`: Two affiliates named "John Doe" produce `BASE-JOHN` and `BASE-JOHN-2`.
  23. `test_t2_b23_affiliate_code_case_insensitivity_enforced`: Code lookup works uniformly regardless of user input case (`promo-oct` == `PROMO-OCT`).
  24. `test_t2_b24_affiliate_voucher_usage_limit_exhausted_rejects`: Usage limit reached on affiliate code prevents checkout.
  25. `test_t2_b25_affiliate_voucher_with_inactive_user_rejected`: Inactive affiliate user prevents redemption.

- **Checkout Corner Scenarios:**
  26. `test_t2_b26_non_service_product_skips_practitioner_deduction`: Assessment test without practitioner skips feedback commission cleanly.
  27. `test_t2_b27_checkout_with_price_changed_after_voucher_creation_preserves_snapshot_values`: Snapshot values persist unchanged.
  28. `test_t2_b28_checkout_with_multiple_quantities_multiplies_deductions_proportionally`: 2x qty scales pool deduction accordingly.
  29. `test_t2_b29_legacy_voucher_in_checkout_returns_specific_error_message`: "Oops! Voucher ini sudah tidak aktif."
  30. `test_t2_b30_redemption_breakdown_handles_all_zero_pools`: Proper JSON persisted even when all pools are 0.

---

### 4.3 Tier 3: Cross-Feature Combinations (Pairwise & Orthogonal Interactions)

1. `test_t3_c01_match_any_with_nominal_allocations_multi_affiliate`: Condition `any` + nominal IDR units + multi-affiliate redemption.
2. `test_t3_c02_match_any_with_percentage_allocations_single_affiliate`: Condition `any` + percent % units + single affiliate code.
3. `test_t3_c03_match_all_with_mixed_nominal_and_percent_allocations`: Condition `all` + variant 1 nominal & variant 2 percentage.
4. `test_t3_c04_match_all_multi_affiliate_checkout_cascade_both_commissions`: Condition `all` deducting both marketing pool and license pool, verifying reductions on both referral and practitioner wallets simultaneously.
5. `test_t3_c05_simulation_to_creation_to_checkout_full_pipeline`: Simulates pool allocations, captures output, creates voucher with exact simulated snapshot, executes checkout, and validates persisted breakdown matches simulation.
6. `test_t3_c06_multi_affiliate_concurrent_redemptions_track_independent_usage`: Multiple affiliates sharing the base voucher redeem simultaneously; verifies independent `usage_count` updates on `voucher_affiliates`.
7. `test_t3_c07_checkout_cascade_with_zero_commission_buyer_self_referral`: Buyer applies affiliate voucher belonging to themselves; referral commission skipped while license pool deduction still applies.
8. `test_t3_c08_mixed_cart_pool_voucher_and_non_pool_items`: Cart containing 1 voucher-discounted variant and 1 full-price variant; confirms pool deductions isolate strictly to the eligible variant.
9. `test_t3_c09_cross_validation_warning_acknowledged_then_voucher_created_and_redeemed`: Admin updates pool triggering warning, proceeds, creates voucher absorbing full pool, checkout reduces commission to 0.
10. `test_t3_c10_legacy_voucher_migration_then_new_pool_voucher_coexistence`: Verifies legacy voucher is rejected while new V.2 pool-based voucher succeeds in checkout.

---

### 4.4 Tier 4: Real-World Workload Scenarios (Realistic User Journeys)

1. `test_t4_w01_journey_assessment_package_with_campaign_voucher`:
   - Admin configures Professional Assessment Package (Base: Rp 200k, Mkt: 30k, Camp: 30k, Lic: 100k, Margin: 40k).
   - Admin creates 100% Campaign Pool voucher (`Rp 30,000` discount).
   - Customer applies voucher at checkout.
   - Payout verification: Final price = Rp 170,000. Referral commission = Rp 30,000 (100% intact). Practitioner fee = Rp 100,000 (100% intact). Platform margin absorbs nothing extra.
2. `test_t4_w02_journey_affiliate_shared_voucher_referral_conversion`:
   - Admin creates promo voucher `LEADPRO-OCT` associated with Affiliates Alex and Maya.
   - Suffix codes `LEADPRO-OCT-ALEX` and `LEADPRO-OCT-MAYA` generated.
   - Marketing pool allocated at Rp 20,000 out of Rp 30,000 available.
   - Customer checks out using `LEADPRO-OCT-ALEX`.
   - Affiliate referral commission reduced by Rp 20,000 (`Rp 30,000 - Rp 20,000 = Rp 10,000`).
   - Alex's usage count increments to 1; Maya's usage count remains 0.
3. `test_t4_w03_journey_consultation_bundle_match_all_license_pool_deduction`:
   - Consultation bundle requires Variant A (Assessment) and Variant B (1-on-1 Feedback Session).
   - Voucher configured with `match_condition = 'all'`.
   - License pool deducted by Rp 50,000 on Variant B.
   - Customer adds only Variant A $\rightarrow$ Voucher fails to apply ("Voucher ini memerlukan semua produk yang ditentukan berada dalam keranjang").
   - Customer adds Variant B $\rightarrow$ Voucher applies successfully.
   - Practitioner payout reduced by Rp 50,000.
4. `test_t4_w04_journey_price_reconfiguration_snapshot_insulation`:
   - Product Price created in October with Marketing Pool = Rp 40,000.
   - Voucher created in October allocating Rp 40,000 to Marketing Pool.
   - In November, Admin adjusts Product Price Marketing Pool down to Rp 20,000.
   - Customer redeems October voucher in November.
   - Deduction engine uses frozen snapshot (Rp 40,000), leaving customer and transaction unaffected by subsequent price edit.
5. `test_t4_w05_journey_legacy_system_deactivation_and_graceful_rejection`:
   - System migrates legacy vouchers to `is_pool_based = false`, `status = inactive`.
   - Customer attempts checkout with old voucher `LEGACY-DISCOUNT`.
   - System gracefully rejects with "Oops! Voucher ini sudah tidak aktif."
   - Customer applies new V.2 voucher `NEW-OCTOBER` $\rightarrow$ checkout completes with valid `pool_deduction_breakdown`.

---

## 5. Test Runner & Verification Commands

```bash
# Execute entire Voucher Scheme V.2 Test Suite
php artisan test tests/Feature/VoucherSchemeV2/

# Execute individual tiers
php artisan test tests/Feature/VoucherSchemeV2/Tier1FeatureCoverageTest.php
php artisan test tests/Feature/VoucherSchemeV2/Tier2BoundaryCornerCasesTest.php
php artisan test tests/Feature/VoucherSchemeV2/Tier3CrossFeatureCombinationsTest.php
php artisan test tests/Feature/VoucherSchemeV2/Tier4RealWorldWorkloadsTest.php
```

All tests are guaranteed to run in `DatabaseTransactions` without mutating persistent database records or requiring table drops.
