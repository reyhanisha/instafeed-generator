# Project: Voucher Scheme V.2

## Architecture

Voucher Scheme V.2 establishes a configurable, multi-pool financial allocation architecture on `tm-web`, replacing the legacy hardcoded voucher waterfall with independent, traceable pool deductions.

```
┌────────────────────────────────────────────────────────────────────────┐
│ Product Pricing Layer (Source of Truth)                                 │
│   ProductPrice (marketing_pool, campaign_pool, license_pool, tx_pool)    │
│   Virtual Margin: base_price - sum(pools) >= 0                         │
│   Cross-Validation: marketing_pool >= referral, license_pool >= session │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Unified Voucher Management Layer                                       │
│   Voucher (is_pool_based, match_condition, pool_allocations snapshot)   │
│   voucher_affiliates (multi-affiliate unique suffix codes)              │
│   VoucherPoolSimulationAction (real-time preview & severity warnings)   │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Checkout & Commission Deduction Cascade Layer                          │
│   PrepareCheckoutAction -> ApplyPoolBasedVoucherDeductionAction        │
│   -> InitializeReferralCommissionAction (reduced by marketing_pool)    │
│   -> InitializeFeedbackSessionCommissionAction (reduced by license)    │
│   -> VoucherRedemption (pool_deduction_breakdown JSON audit log)       │
└────────────────────────────────────────────────────────────────────────┘
```

## Feature Inventory

| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| F01 | Pool Columns Migration | Add `marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool` to `product_prices` | M1 | PRD §5.1, ORIGINAL_REQUEST R1 |
| F02 | Computed Margin Accessor | Compute variant margin dynamically as `base_price - sum(pools) >= 0` | M1 | PRD §5.1, §6.1 |
| F03 | Pool Sum Invariant Validation | Enforce `sum(pools) <= base_price` at price update (`ValidatePoolConstraintsAction`) | M1 | PRD §6.1, ORIGINAL_REQUEST R1 |
| F04 | CommissionRule Ceiling Cross-Validation | Cross-check pool updates against active CommissionRules for referral and feedback_session | M1 | PRD §6.2, §8.1 |
| F05 | Pool Configuration API | Endpoint `PUT /api/admin/product-prices/{priceId}/pools` and `AdminVariantPriceController` integration | M1 | PRD §8.1 |
| F06 | Product Price Admin UI Editor | Interactive pool breakdown inputs in variant pricing view (`_variant-management.blade.php`) | M1 | PRD §7.1 |
| F07 | Schema Extension for Pools | Add `pool_allocations` (JSON), `match_condition`, `is_pool_based` to `vouchers` | M2 | PRD §5.2, ORIGINAL_REQUEST R2 |
| F08 | Multi-Affiliate Pivot Table | Create `voucher_affiliates` table for multi-affiliate suffix code assignment | M2 | PRD §5.3, ORIGINAL_REQUEST R2 |
| F09 | Redemptions Breakdown Column | Add `pool_deduction_breakdown` JSON to `voucher_redemptions` | M3 | PRD §5.4, ORIGINAL_REQUEST R3 |
| F10 | Unified Voucher Model & Relations | Update `Voucher.php` with casts, `affiliates()` relation, and `VoucherAffiliate` model | M2 | PRD §5.2, §9.1 |
| F11 | Voucher Pool Simulation Action | Compute real-time deduction breakdown and commission deltas (`VoucherPoolSimulationAction`) | M2 | PRD §8.2, §9.3 |
| F12 | Voucher Simulation API Endpoint | `POST /api/admin/vouchers/simulate-pools` | M2 | PRD §8.2 |
| F13 | Unified Voucher Creation Form | Single Blade form merging general and affiliate voucher creation (`voucher.blade.php`) | M2 | PRD §7.2, §9.3 |
| F14 | Multi-Affiliate Code Generation | Automatically generate unique affiliate suffix codes (e.g. `BASE-USER`) | M2 | PRD §3 (D12), §8.3 |
| F15 | Match Condition Logic | Evaluate cart items against voucher match condition (`any` vs `all`) | M2 | PRD §6.6, ORIGINAL_REQUEST R2 |
| F16 | Frozen Pool Snapshot Creation | Freeze resolved nominal pool allocations in `pool_allocations` JSON at voucher save | M2 | PRD §6.3, ORIGINAL_REQUEST R2 |
| F17 | Pool-Based Voucher Deduction Action | Dedicated action to compute and apply pool-based deduction at checkout | M3 | PRD §4.2, §9.4 |
| F18 | Referral Commission Reduction | Reduce referral payout by `marketing_pool_deducted` (`max(0, raw - deducted)`) | M3 | PRD §6.4, ORIGINAL_REQUEST R3 |
| F19 | Practitioner Commission Reduction | Reduce feedback session payout by `license_pool_deducted` (`max(0, raw - deducted)`) | M3 | PRD §6.4, ORIGINAL_REQUEST R3 |
| F20 | Redemption Breakdown Persistence | Write `pool_deduction_breakdown` JSON to `voucher_redemptions` record | M3 | PRD §5.4, ORIGINAL_REQUEST R3 |
| F21 | Legacy Voucher Deactivation Script | Batch update legacy vouchers to `is_pool_based = false` and `status = inactive` | M3 | PRD §6.5, ORIGINAL_REQUEST R3 |
| F22 | Legacy Voucher Reactivation Guard | Admin UI & backend validation block reactivating `is_pool_based = false` vouchers | M3 | PRD §6.5, §9.5 |
| F23 | Warning Severity Badge & Card Renderers | Dynamic color-coded alerts (Green, Blue, Amber, Red) based on affected pool in voucher UI | M2 | PRD §7.4 |
| F24 | Activity Log Integration | Spatie ActivityLog integration for pricing pool and voucher updates | M1 | PRD §9.6 |

## Milestones

| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Financial Pool Model & Pricing Extension (R1) | F01, F02, F03, F04, F05, F06, F24: Schema migration, ProductPrice margin accessor, validation actions, pricing API, variant drawer UI, cross-validation warnings | none | DONE |
| M2 | Unified Voucher Management & Pool Allocation Snapshots (R2) | F07, F08, F10, F11, F12, F13, F14, F15, F16, F23: Migrations for vouchers and voucher_affiliates, models, simulation action/API, unified Blade UI, match conditions, multi-affiliate suffix generator, visual severity warnings | M1 | DONE |
| M3 | Checkout Engine & Commission Deduction Cascade (R3) | F09, F17, F18, F19, F20, F21, F22: voucher_redemptions migration, ApplyPoolBasedVoucherDeductionAction, PrepareCheckoutAction refactor, commission actions refactor, breakdown persistence, legacy deactivation & reactivation guard | M1, M2 | DONE |
| M4 | Final Milestone: E2E Test Suite Pass & Adversarial Coverage Hardening (R4) | Phase 1: Pass 100% of E2E tests (Tiers 1-4). Phase 2: Adversarial Coverage Hardening (Tier 5). Scoped verification without DB wipe. | M1, M2, M3, TEST_READY.md | DONE |

## Interface Contracts

### M1 ↔ M2: Financial Pools & Product Price Data Contract
- `ProductPrice` exposes:
  - `marketing_pool: int`
  - `campaign_pool: int`
  - `license_pool: int`
  - `transaction_fee_pool: int`
  - `margin: int` (virtual accessor)
- Invariant: `base_price - (marketing_pool + campaign_pool + license_pool + transaction_fee_pool) >= 0`
- Validation Action: `ValidatePoolConstraintsAction::execute(array $pools, int $basePrice): bool`
- Cross-Validation Action: `ValidateCommissionRulePoolCeilingAction::execute(string $productVariantId, array $pools): array` (returns warnings list)

### M2 ↔ M3: Voucher Snapshot & Match Condition Contract
- `Voucher` model exposes:
  - `is_pool_based: bool`
  - `match_condition: string` ('any' | 'all')
  - `pool_allocations: array` (snapshot JSON keyed by `product_variant_id`)
- `pool_allocations` schema:
  ```json
  {
    "<variant_uuid>": {
      "marketing_pool":       { "type": "nominal", "value": 30000 },
      "campaign_pool":        { "type": "nominal", "value": 30000 },
      "license_pool":         { "type": "nominal", "value": 40000 },
      "transaction_fee_pool": { "type": "nominal", "value": 0 },
      "margin":               { "type": "nominal", "value": 20000 }
    }
  }
  ```
- Action: `VoucherPoolSimulationAction::execute(array $variantIds, array $allocations): array`
- Match Evaluation: `VoucherService::evaluateMatchCondition(Voucher $voucher, Collection $cartVariantIds): bool`

### M3 ↔ Checkout & Commissions Contract
- Action: `ApplyPoolBasedVoucherDeductionAction::execute(Transaction $transaction, Voucher $voucher, Collection $items): PoolDeductionResultDTO`
- Output DTO provides:
  - `marketing_pool_deducted: int`
  - `license_pool_deducted: int`
  - `campaign_pool_deducted: int`
  - `margin_deducted: int`
  - `breakdown_by_item: array`
- In `PrepareCheckoutAction`:
  - `InitializeReferralCommissionAction::execute($transaction, $marketingPoolDeducted, $referralCode)`
  - `InitializeFeedbackSessionCommissionAction::execute($transaction, $variant, $licensePoolDeducted)`
  - Persists `voucher_redemptions.pool_deduction_breakdown = $deductionResultDTO->toArray()`

## Code Layout

- Migrations: `database/migrations/`
  - `YYYY_MM_DD_HHMMSS_add_pools_to_product_prices_table.php` (Done in M1)
  - `YYYY_MM_DD_HHMMSS_add_pool_columns_to_vouchers_table.php` (Done in M2)
  - `YYYY_MM_DD_HHMMSS_create_voucher_affiliates_table.php` (Done in M2)
  - `YYYY_MM_DD_HHMMSS_add_pool_deduction_breakdown_to_voucher_redemptions_table.php` (M3)
  - `YYYY_MM_DD_HHMMSS_deactivate_legacy_vouchers.php` (M3)
- Models:
  - `app/Domain/Commerce/Models/ProductPrice.php` (Done in M1)
  - `app/Models/Voucher.php` (Done in M2)
  - `app/Models/VoucherAffiliate.php` (Done in M2)
  - `app/Models/VoucherRedemption.php` (M3)
- Actions:
  - `app/Domain/Commerce/Actions/ValidatePoolConstraintsAction.php` (Done in M1)
  - `app/Domain/Commerce/Actions/ValidateCommissionRulePoolCeilingAction.php` (Done in M1)
  - `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php` (Done in M2)
  - `app/Domain/Voucher/Actions/GenerateAffiliateVoucherCodeAction.php` (Done in M2)
  - `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php` (M3)
  - `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` (M3)
  - `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php` (M3)
  - `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php` (M3)
- Controllers & Form Requests:
  - `app/Http/Controllers/Admin/AdminVariantPriceController.php` (Done in M1)
  - `app/Http/Controllers/Admin/AdminVoucherController.php` (Done in M2)
  - `app/Http/Controllers/Api/Admin/ProductPricePoolApiController.php` (Done in M1)
  - `app/Http/Controllers/Api/Admin/VoucherSimulationApiController.php` (Done in M2)
- Views:
  - `resources/views/pages/master-product/_variant-management.blade.php` (Done in M1)
  - `resources/views/pages/voucher/voucher.blade.php` (Done in M2)
- Tests:
  - `tests/Unit/Domain/Commerce/Actions/ValidatePoolConstraintsActionTest.php` (Done in M1)
  - `tests/Unit/Domain/Commerce/Actions/ValidateCommissionRulePoolCeilingActionTest.php` (Done in M1)
  - `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php` (Done in M2)
  - `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php` (M3)
  - `tests/Feature/Admin/ProductPricePoolTest.php` (Done in M1)
  - `tests/Feature/Admin/VoucherPoolSimulationTest.php` (Done in M2)
  - `tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php` (M3)
  - `tests/Feature/VoucherSchemeV2/...` (162 tests passed)
