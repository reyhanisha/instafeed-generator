# Scope: Voucher Percentage Discount Calculation Fix

## Architecture
- Backend Actions: `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`, `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`
- Frontend UI & Scripts: `resources/views/pages/voucher/partials/_form-scripts.blade.php`, `_form-card-products.blade.php`, `_form-templates.blade.php`
- Checkout Orchestration: `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`
- Commission & Payouts: `InitializeReferralCommissionAction.php`, `InitializeFeedbackSessionCommissionAction.php`
- Automated Tests: `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php`, `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php`, `tests/Feature/Admin/VoucherPoolSimulationTest.php`, `tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php`, `tests/Feature/VoucherSchemeV2/*`

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Backend Simulation Percent of base_price | In `VoucherPoolSimulationAction`, calculate percent allocation against `base_price` instead of `$capacity`. Evaluate warnings without premature clamping. | M1 | Survey (explorer_survey_1) |
| 2 | Checkout Engine Percent of base_price | In `ApplyPoolBasedVoucherDeductionAction`, hoist query, calculate percent deduction against `base_price`, cap deduction at available pool capacity `min(deduction, capacity)`, and include missing `'transaction_fee_pool' => 0`. | M1 | Survey (explorer_survey_1, 3) |
| 3 | Frontend UI Client-side Waterfall Distribution | In `_form-scripts.blade.php:allocateWaterfall`, when in percent mode, compute nominal total discount `Math.round(basePrice * (targetVal / 100))`, then sequentially absorb across `campaign_pool` -> `margin` -> `marketing_pool` -> `license_pool`. | M2 | Survey (explorer_survey_2) |
| 4 | Frontend UI Manual Pool Distribution & Validation | In `_form-scripts.blade.php:updateRowBalance` and `applyPoolRowMask`, keep pool inputs in nominal Rupiah with dot formatting. Validate `allocatedSum === totalDiscountNominal`. Update live customer price and remaining margin. | M2 | Survey (explorer_survey_2) |
| 5 | Bulk Applicator & Form Submit Sync | Support percent bulk discount in `#btn-apply-bulk-discount`. In form submit, serialize `discount_type = 'percent'`, `discount_amount = targetVal`, and frozen nominal pool allocations. | M2 | Survey (explorer_survey_2) |
| 6 | Automated Test Suite Updates & Scenarios | Update existing unit tests to test `base_price` semantics, create comprehensive feature test suite covering 10% on Rp 200k, waterfall spillover to margin, commission reductions, multi-quantity carts. | M3 | Survey (explorer_survey_3) |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Backend Actions (R2 & R3) | `VoucherPoolSimulationAction.php` and `ApplyPoolBasedVoucherDeductionAction.php` | none | DONE |
| M2 | Frontend UI & Scripts (R1) | `_form-scripts.blade.php` (waterfall, manual, live preview, bulk, submit) | M1 (interface aligned) | DONE |
| M3 | Test Suite & Regression Verification (R4) | Unit & feature test updates and new scenarios | M1, M2 | DONE |
| M4 | Gate Verification & Forensic Audit | Reviewers, Challengers, and Forensic Auditor verification | M1, M2, M3 | DONE |

## Interface Contracts
### Client Form ↔ Backend Simulation
- Request POST `route('admin.voucher.simulate-pools')`:
  ```json
  {
    "variants": ["var-101"],
    "allocations": {
      "var-101": {
        "campaign_pool": { "type": "nominal", "value": 20000 },
        "margin": { "type": "nominal", "value": 0 },
        "marketing_pool": { "type": "nominal", "value": 0 },
        "license_pool": { "type": "nominal", "value": 0 }
      }
    }
  }
  ```
- Or direct percentage simulation (if tested via API):
  ```json
  {
    "variants": ["var-101"],
    "allocations": {
      "var-101": {
        "campaign_pool": { "type": "percent", "value": 10 }
      }
    }
  }
  ```
  Returns `pool_breakdown[campaign_pool][allocated] = 20000` (for base_price 200.000).

### Checkout Engine ↔ Downstream Commissions
- `ApplyPoolBasedVoucherDeductionAction::execute($cartItems, $voucher)` returns `PoolDeductionResultDTO`:
  - `totalDeducted`: total voucher discount applied to checkout
  - `marketingPoolDeducted`: amount to subtract from referral commission
  - `licensePoolDeducted`: amount to subtract from practitioner session fee
  - `poolDeductionBreakdown`: JSON breakdown including `campaign_pool`, `marketing_pool`, `license_pool`, `margin`, `transaction_fee_pool`.

## Code Layout
- Backend Domain: `app/Domain/Voucher/Actions/`, `app/Domain/Commerce/Actions/`
- Views: `resources/views/pages/voucher/partials/`
- Tests: `tests/Unit/Domain/Voucher/Actions/`, `tests/Unit/Domain/Commerce/Actions/`, `tests/Feature/VoucherSchemeV2/`
