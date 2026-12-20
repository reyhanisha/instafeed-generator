# BRIEFING — 2026-10-17T08:12:00Z

## Mission
Investigate frontend admin UI for voucher creation, percentage discount calculation, and pool allocation (waterfall vs manual).

## 🔒 My Identity
- Archetype: explorer
- Roles: Frontend UI Explorer
- Working directory: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_2
- Original parent: 60c325d7-7bbb-430f-b623-94eb575cfab1
- Milestone: Voucher Pool Allocation UI Survey & Specification

## 🔒 Key Constraints
- Read-only investigation — do NOT implement
- Do NOT edit or modify source code files
- NEVER run migrate:fresh, db:wipe, or any command that drops/resets the database
- Work only within `.agents/teamwork/explorer_survey_2` for writing analysis/reports

## Current Parent
- Conversation ID: 60c325d7-7bbb-430f-b623-94eb575cfab1
- Updated: 2026-10-17T08:12:00Z

## Investigation State
- **Explored paths**:
  - `resources/views/pages/voucher/voucher-form.blade.php`
  - `resources/views/pages/voucher/partials/_form-scripts.blade.php`
  - `resources/views/pages/voucher/partials/_form-card-products.blade.php`
  - `resources/views/pages/voucher/partials/_form-templates.blade.php`
  - `resources/views/pages/voucher/partials/_form-modals.blade.php`
  - `resources/views/pages/voucher/voucher-detail.blade.php`
  - `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`
  - `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`
  - `app/Http/Controllers/Admin/AdminVoucherController.php`
  - `app/Repositories/Voucher/VoucherRepository.php`
- **Key findings**:
  - Root cause of percentage voucher bug isolated in `_form-scripts.blade.php:280-303` (`allocateWaterfall`) where `Math.min(targetVal, 100)` absorbed 100% of the percentage into `campaign_pool` without considering `base_price` or pool capacities.
  - In backend `VoucherPoolSimulationAction:91`, percentage was multiplied by `$capacity` instead of `base_price`.
  - Concrete specifications formulated for R1: `allocateWaterfall`, `applyPoolRowMask`, `updateRowBalance`, `#btn-apply-bulk-discount`, and form submit validation.
- **Unexplored areas**: None within frontend survey scope. Ready for implementation by BE/FE.

## Key Decisions Made
- Pool inputs `.pool-val` in manual accordion should represent nominal Rupiah values (formatted with thousand dots), allowing exact precision and direct comparison with Rupiah capacity badges, completely eliminating rounding errors on non-round prices.
- Form submit synchronizes `products[*][discount_type] = 'percent'`, `products[*][discount_amount] = targetVal` (percentage), and frozen nominal pool allocations in `pool_allocations`.

## Artifact Index
- `DISPATCH.md` — Dispatch history
- `BRIEFING.md` — Persistent context & state
- `progress.md` — Liveness heartbeat
- `analysis.md` — Comprehensive architectural and forensic analysis
- `handoff.md` — 5-component handoff report for Lead & Engineering team
