## 2026-10-17T08:49:30Z
You are an Independent Reviewer (teamwork_preview_reviewer).
Your role: Frontend & UX Reviewer.
Your working directory is: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/reviewer_frontend_r2`.

MANDATORY FIRST STEP:
Read the authoritative user request and acceptance criteria in:
`d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically under `## 2026-10-17T07:48:04Z`).
Also read:
- Scope document: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_6/SCOPE.md`
- Frontend Worker handoff: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_frontend_m2/handoff.md`

TARGET FILES TO REVIEW:
- `resources/views/pages/voucher/partials/_form-scripts.blade.php`
- `resources/views/pages/voucher/partials/_form-card-products.blade.php`
- `resources/views/pages/voucher/partials/_form-templates.blade.php`

REVIEW OBJECTIVES:
1. Objectively review the frontend implementation of Task R1:
   - Does `allocateWaterfall(row)` compute nominal total discount as `round(basePrice * (targetVal / 100))` when in percent mode?
   - Does it sequentially absorb into `campaign_pool` (up to capacity) -> `margin` (up to capacity) -> `marketing_pool` -> `license_pool`?
   - Do `.pool-val` inputs remain formatted in nominal Rupiah with dot separator (`000.000.000.000`) and `Rp` prefix to match the capacity badges?
   - Does `updateRowBalance(row)` compare nominal `allocatedSum` against `totalDiscountNominal`, accurately updating status badges and customer price / remaining margin previews?
   - Does `#btn-apply-bulk-discount` compute target nominal per variant using individual variant base_prices?
   - Does form submit serialize `discount_type = 'percent'`, `discount_amount = targetVal`, and freeze nominal pool allocations?
2. Execute syntax and build verification commands:
   ```powershell
   php -l resources/views/pages/voucher/partials/_form-scripts.blade.php
   php artisan view:cache
   ```
   Run scoped tests:
   ```powershell
   php artisan test --filter=VoucherPoolSimulationTest
   ```
3. Deliver your clear verdict in `handoff.md`:
   - State `VERDICT: APPROVE` or `VERDICT: REQUEST_CHANGES`.
   - Provide concrete evidence for your verdict.

SAFETY RULE:
NEVER execute migrate:fresh, db:wipe, or any command that drops or resets the active database.

When done, write `handoff.md` in your working directory and notify caller via `send_message`.
