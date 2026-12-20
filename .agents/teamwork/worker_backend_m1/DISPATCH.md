## 2026-10-17T08:03:19Z
You are a Backend Implementation Specialist (teamwork_preview_worker), persona: Joe (teamwork_BE_joe).
Your role: Backend Engineer.
Your working directory is: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_backend_m1`.

MANDATORY FIRST STEP:
Read the authoritative user request and acceptance criteria in:
`d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically under `## 2026-10-17T07:48:04Z`).
Also read:
- Scope document: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_6/SCOPE.md`
- Backend Explorer handoff: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_1/handoff.md`
- Test Explorer handoff: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_3/handoff.md`

FILES YOU EXCLUSIVELY OWN:
- `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`
- `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`
- `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php`
- `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php`

TASK INSTRUCTIONS (R2 & R3):
1. In `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`:
   - Extract `$basePrice = (int) ($priceData['base_price'] ?? 0);` in the loop before evaluating pools.
   - Update line 91: when `($config['type'] ?? 'nominal') === 'percent'`, compute:
     `$allocated = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));`
   - In simulation mode, do NOT clamp `$allocated` to `$capacity` before evaluating warnings, so that `$allocated > $capacity` accurately raises a blocker warning to the admin UI.
   - Calculate `$remaining = max(0, $capacity - $allocated)`.
2. In `app/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionAction.php`:
   - Hoist `ProductPrice` query outside the 4-pool loop to avoid N+1 queries.
   - Sourcing `$basePrice = (int) ($item['base_price'] ?? $item['original_price'] ?? $price?->base_price ?? 0);`
   - In the pool loop, when `($config['type'] ?? 'nominal') === 'percent'`:
     `$rawDeduction = (int) round($basePrice * (((float) ($config['value'] ?? 0)) / 100));`
     `$val = min($rawDeduction, $capacity);`
   - Ensure the returned `$breakdown` array includes all 5 pool keys:
     `'marketing_pool' => 0, 'campaign_pool' => 0, 'license_pool' => 0, 'margin' => 0, 'transaction_fee_pool' => 0`
     (This fixes the `Undefined array key "transaction_fee_pool"` failure discovered in `PrepareCheckoutPoolDeductionTest`).
3. In `tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php`:
   - Update `test_simulation_calculates_percentage_allocations_with_proper_rounding` to assert percentage against `base_price` (e.g. 10% on 200.000 = 20.000, which fits in 30.000 campaign pool capacity; or if testing overflow, assert that blocker warning is raised).
4. In `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php`:
   - Update `test_applies_percentage_allocations_against_product_price_capacity` to assert `min(round(base_price * percent / 100), capacity)` semantics.
5. Verification commands:
   Run the following tests to verify your implementation:
   ```powershell
   php artisan test tests/Unit/Domain/Voucher/Actions/VoucherPoolSimulationActionTest.php
   php artisan test tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php
   php artisan test tests/Feature/Commerce/PrepareCheckoutPoolDeductionTest.php
   ```
   All must pass 100% green.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

SAFETY RULE:
NEVER execute migrate:fresh, db:wipe, or any command that drops or resets the active database.

When done, write `handoff.md` in your working directory and notify caller via `send_message`.
