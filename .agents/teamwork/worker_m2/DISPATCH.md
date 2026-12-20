## 2026-10-02T06:03:38Z
You are worker_m2, the implementation worker for Milestone M2 of Voucher Scheme V.2.

Your working directory is:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m2

Project root:
d:/01_WORK/_Active/IAM/TM/development/tm-web

Authoritative References:
- ORIGINAL_REQUEST: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md
- PRD Specification: d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md
- PROJECT Master Plan: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_1/PROJECT.md
- Spec Miner Report: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/spec_miner_survey_1/spec_report.md
- Worker M1 Handoff: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m1_gen2/handoff.md
- E2E Test Suite: d:/01_WORK/_Active/IAM/TM/development/tm-web/tests/Feature/VoucherSchemeV2/ (and TEST_READY.md)

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

CRITICAL SAFETY RULES:
- Non-Destructive Environment: NEVER run `migrate:fresh`, `db:wipe`, or commands that reset the active database.
- Database migrations must be purely additive.
- Tests must use `DatabaseTransactions` or Mockery so data changes rollback automatically.

Scope of Milestone M2 (Features F07, F08, F10, F11, F12, F13, F14, F15, F16, F23):
1. Migrations (F07, F08):
   - Additive migration for `vouchers` table: add `pool_allocations JSON NULL`, `match_condition VARCHAR(10) NOT NULL DEFAULT 'any'`, `is_pool_based BOOLEAN NOT NULL DEFAULT FALSE`.
   - Migration for new `voucher_affiliates` pivot table: `id` (UUID), `voucher_id` (UUID references vouchers), `user_id` (UUID references users), `affiliate_code` (VARCHAR unique), `usage_count` (int default 0), `is_active` (bool default true), timestamps, unique constraint on `(voucher_id, user_id)`.
   - Run migrations with `php artisan migrate`.
2. Models (F10):
   - Update `app/Models/Voucher.php`: casts for `pool_allocations` (array), `is_pool_based` (boolean), fillables, `affiliates(): HasMany` returning `VoucherAffiliate::class`.
   - Create `app/Models/VoucherAffiliate.php`: `HasUuids`, fillables, `voucher(): BelongsTo`, `user(): BelongsTo`.
3. Actions (F11, F14):
   - Create `app/Domain/Voucher/Actions/VoucherPoolSimulationAction.php`: accepts `$variantIds` and `$allocations`. Converts nominal/percent allocations to resolved nominal values against `product_prices`, computes remaining capacities, computes commission impact for referral and feedback_session, and generates warning payloads (Amber for license pool deduction, Blue for marketing pool, Red blocker for negative margin/over-allocation) matching PRD §8.2.
   - Create `app/Domain/Voucher/Actions/GenerateAffiliateVoucherCodeAction.php`: generates unique affiliate suffix codes (e.g., base code + user identifier) ensuring uniqueness in `voucher_affiliates`.
4. Match Condition & Voucher Service (F15):
   - Update `app/Services/VoucherService.php` to implement match condition evaluation:
     - `match_condition = 'any'`: cart contains at least 1 matching variant.
     - `match_condition = 'all'`: cart contains all specified variants.
5. Controllers & APIs (F12, F16):
   - Create `app/Http/Controllers/Api/Admin/VoucherSimulationApiController.php` and register route `POST /api/admin/vouchers/simulate-pools` matching PRD §8.2.
   - Update `AdminVoucherController` (or dedicated store action) to handle unified voucher creation:
     - Saves frozen `pool_allocations` snapshot JSON.
     - Sets `is_pool_based = true`.
     - Populates `voucher_affiliates` if affiliate IDs are supplied using `GenerateAffiliateVoucherCodeAction`.
6. Admin UI Integration (F13, F23):
   - Update `resources/views/pages/voucher/voucher.blade.php`:
     - Single unified form replacing separate general and affiliate voucher creation.
     - Affiliate association multi-select with live suffix code preview badges.
     - Scope & Match Condition toggles (`any` vs `all`).
     - Per-product variant pool allocation cards with `Rp` / `%` inputs.
     - Dynamic debounced AJAX calls to simulation endpoint, rendering real-time License Pool warning cards (Amber) and commission impact summaries.
7. Verification & Automated Tests:
   - Write unit tests for simulation action, affiliate code generator, and match condition.
   - Write feature tests for voucher simulation API and unified voucher creation.
   - Run tests:
     `php artisan test tests/Feature/VoucherSchemeV2/`
     and scoped unit tests, verifying 100% green execution without DB wipes.
