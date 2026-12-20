## 2026-10-17T08:13:18Z

You are a Frontend Implementation Specialist (teamwork_preview_worker), persona: Han (teamwork_FE_han).
Your role: Frontend Engineer.
Your working directory is: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_frontend_m2`.

MANDATORY FIRST STEP:
Read the authoritative user request and acceptance criteria in:
`d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically under `## 2026-10-17T07:48:04Z`).
Also read:
- Scope document: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_6/SCOPE.md`
- Frontend Explorer handoff: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_2/handoff.md`

FILES YOU EXCLUSIVELY OWN:
- `resources/views/pages/voucher/partials/_form-scripts.blade.php`
- (and related voucher partial views if needed: `resources/views/pages/voucher/partials/_form-card-products.blade.php`, `resources/views/pages/voucher/partials/_form-templates.blade.php`)

TASK INSTRUCTIONS (R1):
1. In `resources/views/pages/voucher/partials/_form-scripts.blade.php`:
   - Refactor `allocateWaterfall(row)`:
     When `unitType === 'percent'`, retrieve `basePrice` for the row (from variant pricing or `.variant-base-price`), compute:
     `totalDiscountNominal = Math.round(basePrice * (targetVal / 100));`
     Then sequentially absorb `totalDiscountNominal` across pools in order:
     1. `campaign_pool` absorbs up to `campCap` (unless locked)
     2. `margin` absorbs remaining up to `marginCap`
     3. `marketing_pool` absorbs remaining up to `mktCap` (unless locked)
     4. `license_pool` absorbs remaining up to `licCap` (unless locked)
     Set the calculated nominal values in the pool inputs (`.pool-val`).
   - Refactor `applyPoolRowMask(row, unitType)`:
     When `unitType === 'percent'`, the discount amount input (`.row-total-discount-input`) uses `%` suffix (range 0-100), but KEEP the pool inputs (`.pool-val`) formatted in nominal Rupiah with dot separator (`"000.000.000.000"` with `Rp` prefix or numerals). This ensures manual pool adjustments represent exact Rupiah amounts matching the Rupiah capacity badges and prevents fractional percentage inaccuracies.
   - Refactor `updateRowBalance(row)`:
     When `unitType === 'percent'`, compute `totalDiscountNominal = Math.round(basePrice * (targetVal / 100));`.
     Compare `allocatedSum` (sum of pool nominal values) against `totalDiscountNominal`.
     Calculate `customerPrice = Math.max(0, basePrice - totalDiscountNominal);`.
     Calculate `remainingMargin = Math.max(0, initialMargin - marginDeducted);` (where `marginDeducted` is the nominal amount assigned to margin).
     Update live preview badges (`.row-customer-price`, `.row-remaining-margin`, status badge `Alokasi Pas` vs `Kelebihan` / `Kurang`).
   - Refactor `#btn-apply-bulk-discount`:
     When applying bulk percentage discount, compute `targetNominal` per variant row using each variant's individual `base_price` so waterfall absorbs appropriately per variant.
   - Refactor form submit pre-validation and serialization:
     Validate that `allocatedSum === totalDiscountNominal` (when percent mode).
     Serialize `products[rowIdx][discount_type] = unitType`, `products[rowIdx][discount_amount] = targetVal`, and serialize frozen nominal pool allocations in `pool_allocations`.
2. Verification commands:
   Verify view syntax:
   `php -l resources/views/pages/voucher/partials/_form-scripts.blade.php`
   `php artisan view:cache`
   Check npm build if configured:
   `npm run build:vue` or `npm run build`
   Document commands and outputs in `handoff.md`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

SAFETY RULE:
NEVER execute migrate:fresh, db:wipe, or any command that drops or resets the active database.

When done, write `handoff.md` in your working directory and notify caller via `send_message`.
