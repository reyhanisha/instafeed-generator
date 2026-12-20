## 2026-10-02T05:27:05Z
You are worker_m1_gen2, replacing worker_m1 who encountered a transient network connection error.

Your working directory is:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m1_gen2

Project root:
d:/01_WORK/_Active/IAM/TM/development/tm-web

Authoritative References:
- ORIGINAL_REQUEST: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md
- PRD Specification: d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md
- PROJECT Master Plan: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_1/PROJECT.md
- Spec Miner Report: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/spec_miner_survey_1/spec_report.md
- Commerce Report: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_commerce_1/commerce_report.md
- Commission Report: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_commission_1/commission_report.md
- Predecessor progress: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_m1/progress.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

CRITICAL SAFETY RULES:
- Non-Destructive Environment: NEVER run `migrate:fresh`, `db:wipe`, or commands that reset the active database.
- Database migrations must be purely additive.
- Tests must use `DatabaseTransactions` or Mockery so data changes rollback automatically.

Scope of Milestone M1 (Features F01, F02, F03, F04, F05, F06, F24):
1. Migration: Create migration to add `marketing_pool`, `campaign_pool`, `license_pool`, and `transaction_fee_pool` as `integer default 0` to `product_prices` immediately after `ppn_amount`. Run migration with `php artisan migrate`.
2. Model: Update `app/Domain/Commerce/Models/ProductPrice.php` with integer casts, fillables, and computed margin accessor:
   `getMarginAttribute(): int` returning `base_price - (marketing_pool + campaign_pool + license_pool + transaction_fee_pool)`.
3. Validation Actions:
   - Create `app/Domain/Commerce/Actions/ValidatePoolConstraintsAction.php`: validates that all pools >= 0 and `sum(pools) <= base_price` (computed margin >= 0).
   - Create `app/Domain/Commerce/Actions/ValidateCommissionRulePoolCeilingAction.php`: inspects active CommissionRules for the variant and cross-validates referral commission <= marketing_pool and feedback_session commission <= license_pool, returning structured warning details if exceeded.
4. Pricing Update Integration & API:
   - Update `SetVariantPriceDTO` and `SetVariantPriceAction` to handle the 4 pool fields.
   - Update `AdminVariantPriceController::store` to validate pool constraints using `ValidatePoolConstraintsAction` and return warnings from `ValidateCommissionRulePoolCeilingAction`.
   - Implement dedicated API endpoint `PUT /api/admin/product-prices/{priceId}/pools` (`ProductPricePoolApiController`) returning computed margin and warnings as specified in PRD §8.1.
5. Admin UI Integration:
   - In `resources/views/pages/master-product/_variant-management.blade.php` (`#tab_pricing` / `#form-pricing`), add inputs for the 4 pools.
   - Add real-time client-side calculation in JavaScript: dynamic margin display, red alert when margin < 0, warning pills when commission rules exceed pool capacity.
   - Ensure variant drawer hydration in `AdminProductVariantController::show` passes the pool values to the form.
6. Activity Log:
   - Ensure pool updates on `product_prices` are logged with Spatie ActivityLog.
7. Verification & Automated Tests:
   - Write unit tests for `ValidatePoolConstraintsActionTest` and `ValidateCommissionRulePoolCeilingActionTest`.
   - Write feature tests for pricing updates with pools in `tests/Feature/Admin/ProductPricePoolTest.php`.
   - Run tests safely using `php artisan test <path>` and ensure 100% green.

Deliverables:
- Maintain `progress.md` with timestamp.
- Write `handoff.md` with complete documentation of changes, commands run, and passing test results.
- Send completion message to parent via `send_message`.
