# BRIEFING — 2026-10-02T04:31:00Z

## Mission
Investigate the existing Commission and Voucher codebase on `tm-web` to identify exact implementation touchpoints for Voucher Scheme V.2 (pool-based cascade, voucher model updates, commission actions, admin UI, legacy isolation, tests).

## 🔒 My Identity
- Archetype: explorer
- Roles: codebase investigation, commission & voucher architecture analysis
- Working directory: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_commission_1
- Original parent: 7478d2fe-b6de-428a-a6f9-14ebdd08dab8
- Milestone: Voucher Scheme V.2 Codebase Investigation

## 🔒 Key Constraints
- Read-only investigation — do NOT implement or modify application source code/tests
- NEVER run `migrate:fresh`, `db:wipe`, or commands that reset the database
- Only write metadata and reports to working directory: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_commission_1`

## Current Parent
- Conversation ID: 7478d2fe-b6de-428a-a6f9-14ebdd08dab8
- Updated: 2026-10-02T04:31:00Z

## Investigation State
- **Explored paths**:
  - `app/Models/Voucher.php`, `app/Models/VoucherRedemption.php`
  - `app/Domain/Commerce/Models/ProductPrice.php`, `ProductVariant.php`
  - `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`, `PrepareCheckoutViewAction.php`
  - `app/Domain/Commerce/Actions/Admin/SetVariantPriceAction.php`, `AdminVariantPriceController.php`
  - `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php`
  - `app/Domain/Commission/Actions/InitializeFeedbackSessionCommissionAction.php`
  - `app/Domain/Commission/Actions/ResolveCommissionRuleValueAction.php`, `CommissionRule.php`
  - `app/Domain/Commission/Actions/Admin/CreateCommissionRuleAction.php`, `UpdateCommissionRuleAction.php`
  - `app/Http/Controllers/Admin/AdminVoucherController.php`, `AdminReferralVoucherController.php`
  - `resources/views/pages/voucher/voucher.blade.php`, `referral-voucher.blade.php`, `_variant-management.blade.php`
  - `tests/Unit/Domain/Commission/Actions/*`, `tests/Unit/Domain/Voucher/Actions/*`
- **Key findings**:
  - Located existing hardcoded waterfall in `PrepareCheckoutAction.php` (lines 916–948).
  - Confirmed decoupling strategy: pass `marketing_pool_deducted` to referral commission and `license_pool_deducted` to feedback session commission.
  - Confirmed pricing UI extension point in `_variant-management.blade.php` (`#form-pricing`).
  - Confirmed unified voucher form requirements in `voucher.blade.php` with multi-affiliate suffix codes.
  - Formulated legacy voucher deactivation and UI guard strategy.
  - Verified safe Mockery-based test execution (`php artisan test tests/Unit/Domain/Commission/...`).
- **Unexplored areas**: None within investigation scope.

## Key Decisions Made
- Structured implementation matrix across 6 phases aligned with approved PRD.
- Recommended dedicated `ApplyPoolBasedVoucherDeductionAction` to isolate pool allocation mathematics.

## Artifact Index
- `DISPATCH.md` — Ingested dispatch instructions
- `BRIEFING.md` — Situational awareness and persistent memory
- `progress.md` — Heartbeat and step tracking
- `commission_report.md` — Comprehensive technical exploration report
- `handoff.md` — 5-component hard handoff report
