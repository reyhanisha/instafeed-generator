# BRIEFING — 2026-10-17T07:58:00Z

## Mission
Investigate backend architecture for voucher percentage calculation in `VoucherPoolSimulationAction.php` and `ApplyPoolBasedVoucherDeductionAction.php`, sourcing of `base_price`, capping at pool capacity, and payout integrations for R2 and R3.

## 🔒 My Identity
- Archetype: explorer
- Roles: survey, database schema, models, practitioner relations, backend architecture explorer
- Working directory: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_1
- Original parent: 078e3a01-8755-4d48-befd-a25df1a7313d
- Milestone: milestone-1-survey
- Current Milestone: voucher-percent-calculation-survey

## 🔒 Key Constraints
- Read-only investigation — do NOT implement
- Genuine exploration / no cheats / accurate evidence chains
- Never run migrate:fresh, db:wipe, or any command that drops/resets the database

## Current Parent
- Conversation ID: 60c325d7-7bbb-430f-b623-94eb575cfab1
- Updated: 2026-10-17T07:58:00Z

## Investigation State
- **Explored paths**:
  - `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`
  - `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`
  - `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`
  - `app/Domain/Commerce/Actions/ProrateBundlePriceAction.php`
  - `app/Http/Controllers/Admin/AdminVoucherController.php`
  - `resources/views/pages/voucher/partials/_form-scripts.blade.php`
  - `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php`
  - `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php`
  - `tests/Feature/Admin/VoucherPoolSimulationTest.php`
  - `tests/Feature/VoucherSchemeV2/CheckoutPoolDeductionEngineTest.php`
- **Key findings**:
  - Found root defect in `VoucherPoolSimulationAction.php`: line 91 computes `round($capacity * ($percent/100))` instead of multiplying with `$basePrice`.
  - Found root defect in `ApplyPoolBasedVoucherDeductionAction.php`: line 94 computes `round($capacity * ($percent/100))` without `base_price` and without capping at pool capacity.
  - Sourced `base_price` resolution order from `$item['base_price'] ?? $item['original_price']` falling back to `ProductPrice::base_price`.
  - Formulated capping rule: `$val = min($deduction, $capacity)`.
  - Confirmed zero-regression integration with `InitializeReferralCommissionAction` and `InitializeFeedbackSessionCommissionAction`.
- **Unexplored areas**: None within backend architecture scope.

## Key Decisions Made
- Confirmed surgical fix specifications for R2 (< 10 lines) and R3 (< 15 lines).
- Produced comprehensive `analysis.md` and 5-component `handoff.md`.

## Artifact Index
- DISPATCH.md — incoming instructions log
- BRIEFING.md — persistent memory
- progress.md — liveness heartbeat
- analysis.md — comprehensive technical findings
- handoff.md — 5-component handoff report
