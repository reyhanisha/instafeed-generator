# Handoff Report: Voucher Scheme V.2 Specification Mining

**Agent:** `spec_miner_survey_1`  
**Working Directory:** `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/spec_miner_survey_1/`  
**Target:** Voucher Scheme V.2 Technical Specification Inventory  
**Handoff Type:** Hard  

---

## 1. Observation

1. **Source Documents Examined:**
   - `d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md`: 550 lines containing approved PRD with design decisions (D1–D14), schema alterations, mathematical formulas, wireframes, API contracts, and implementation plan phases 1–7.
   - `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md`: 49 lines detailing core requirements R1–R4, acceptance criteria for pools, simulation, checkout cascade, and non-destructive database constraints.

2. **Existing Codebase Architecture Directly Inspected:**
   - `app/Domain/Commerce/Models/ProductPrice.php` (lines 10–33): Uses `HasUuids` and `SoftDeletes`. Fields include `id`, `product_variant_id`, `channel_id`, `base_price`, `start_date`, soft deletes. Migrations (`2026_07_20_134302_...` and `2026_07_20_140806_...`) show `dpp_amount` and `ppn_amount` added to `product_prices`.
   - `app/Models/Voucher.php` (lines 13–84): Uses `HasUuids`, `LogsActivity`. Has `redemptions()`, `products()` (belongsToMany with pivot fields `discount_type`, `discount_amount`, `product_variant_id`), and `user()` relations.
   - `app/Models/VoucherRedemption.php` (lines 9–24): Uses `HasUuids`, belongsTo `voucher` and `transaction`. Migration `2024_10_23_083324_add_amount_in_voucher_redemptions_table.php` shows `amount` column present.
   - `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (lines 890–950): Current checkout execution creates `VoucherRedemption` records, then passes `$totalVoucherValue` to `InitializeReferralCommissionAction` and the remainder (`$remainingVoucherAfterReferral = max(0, $totalVoucherValue - (int) ($commissionReferral?->raw_commission ?? 0))`) to `InitializeFeedbackSessionCommissionAction`.
   - `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php` (lines 76): Currently computes `$totalCommission = max(0, $rawCommission - $voucherValue)`.
   - `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php` (lines 93): Currently computes `$commissionAmount = max(0, $rawCommission - $remainingVoucherAfterReferral)`.
   - `app/Domain/Commission/Models/CommissionRule.php` (lines 15–57): Contains `action_type` (`referral`, `feedback_session`), `product_variant_id`, `user_id`, `master_practitioner_tier_id`, `calculation_base`, `value_type`, `value`, `is_active`.
   - `app/Domain/Commission/Actions/ResolveCommissionRuleValueAction.php` (lines 40–123): Evaluates rules in descending hierarchy order (User Specific [score +100] > Tier Specific [+50] > Generic/Product [+10] + variant match [+5]). Calculates effective nominal IDR value from `value_type` (`percentage` vs nominal).
   - `app/Services/VoucherService.php` (lines 13–120): Validates voucher active status, date window, allowed products/variants, and usage limits.

---

## 2. Logic Chain

1. **Schema Extension Rationale (Observation 1, 2):**
   - In `product_prices`, adding `marketing_pool`, `campaign_pool`, `license_pool`, and `transaction_fee_pool` directly establishes the financial breakdown per variant.
   - The margin cannot be stored physically as a column because storing derived values introduces synchronization drift; it must be exposed via a computed virtual accessor `getMarginAttribute()` enforcing $\text{margin} = \text{base\_price} - \sum(\text{pools})$.
   - `vouchers` needs `pool_allocations` (JSON), `match_condition` (`any`/`all`), and `is_pool_based` (boolean) to distinguish V.2 vouchers from legacy vouchers and store the snapshot.
   - Multi-affiliate vouchers require a pivot table `voucher_affiliates` linking `voucher_id` and `user_id` with unique `affiliate_code` to prevent voucher record duplication.
   - `voucher_redemptions` requires `pool_deduction_breakdown` JSON to preserve an immutable financial audit trail.

2. **Mathematical Invariant & Cross-Validation Logic (Observation 1, 2):**
   - If $\sum(\text{pools}) > \text{base\_price}$, margin would be negative, meaning the company loses money on gross pricing before discounts. Hence, validation at save time strictly requires $\text{margin} \ge 0$.
   - Active `CommissionRule`s represent expected payouts. If an admin sets `marketing_pool` or `license_pool` below the rule value, payouts could be underfunded. Cross-validation surfaces warnings without unilaterally mutating the rule.

3. **Checkout Cascade Transformation Logic (Observation 2):**
   - The current waterfall in `PrepareCheckoutAction.php:916-948` blindly subtracts voucher amounts from referral, then passes the leftover to practitioner.
   - Under V.2, this is replaced by the dedicated pool allocation: `marketing_pool_deducted` reduces referral commission, while `license_pool_deducted` reduces practitioner commission independently. Legacy vouchers are routed to the legacy logic or rejected based on deactivation rules.

---

## 3. Caveats

1. **Transaction Item Level vs Order Level Vouchers:** The PRD specifies per-variant pool allocations. In orders with multiple items, the deduction engine matches items against their respective variant snapshot in `pool_allocations`.
2. **DPP Amount vs License Pool:** In the existing schema, `dpp_amount` exists on `product_prices`. In the PRD glossary and text, `license_pool` represents the DPP budget (e.g. LeadPro fee for assessments, practitioner fee for consultations). The formula for margin is `base_price - sum(pools)` where license pool represents this cost bucket.
3. **Legacy Data Migration:** The migration to set `is_pool_based = false` and `status = 'inactive'` will touch existing records in `vouchers`. This must be executed as a non-destructive data update without dropping rows.

---

## 4. Conclusion

The specification mining for Voucher Scheme V.2 is complete and documented in full detail in `spec_report.md`. The design is fully specified with:
- Complete database schema definitions for 4 tables (`product_prices`, `vouchers`, `voucher_affiliates`, `voucher_redemptions`).
- Exact mathematical formulas and invariants for pool sums, computed margins, commission rule ceilings, and checkout cascades.
- Comprehensive request/response API contracts for pool updates, simulation, and voucher CRUD.
- Warning severity matrix (Green, Blue, Amber, Red).
- An inventory of 24 distinct features and 15 edge cases.
- Safe, non-destructive execution guidelines complying with R4.

The project is fully prepared for Implementation Planning and subsequent backend/frontend execution.

---

## 5. Verification Method

1. **Inspect Mined Specification Report:**
   - Path: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/spec_miner_survey_1/spec_report.md`
   - Verify coverage against all R1–R4 requirements in `ORIGINAL_REQUEST.md` and PRD sections.
2. **Schema Invariant Check:**
   - Cross-check `product_prices` columns against `voucher-scheme-v2-prd.md` §5.1.
   - Cross-check `vouchers` columns against §5.2.
   - Cross-check `voucher_affiliates` columns and constraints against §5.3.
   - Cross-check `voucher_redemptions` breakdown column against §5.4.
3. **Mathematical Formulation Check:**
   - Verify pool sum constraint: $\text{marketing} + \text{campaign} + \text{license} + \text{transaction\_fee} \le \text{base\_price}$.
   - Verify computed margin: $\text{base\_price} - \sum(\text{pools}) \ge 0$.
   - Verify commission deduction formulas: $\text{max}(0, \text{raw\_commission} - \text{pool\_deducted})$.
4. **Invalidation Condition:**
   - If user requires percentage-based pool definitions at the product price level (out of scope per PRD §11), or requests changes to the `voucher_affiliates` schema structure, this specification must be updated.
