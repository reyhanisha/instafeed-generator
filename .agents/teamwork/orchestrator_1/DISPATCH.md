## 2026-10-02T04:19:49Z

You are the Project Orchestrator for implementing Voucher Scheme V.2 on the tm-web platform.

Your working directory is:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_1

The project root is:
d:/01_WORK/_Active/IAM/TM/development/tm-web

Authoritative Original Request:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md

Approved PRD Specification:
d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md

## Critical Safety Constraints
- Non-Destructive Environment & Database Safety: All migrations, testing, and script executions must preserve existing database data.
- Automated tests and verification runs must NEVER use `migrate:fresh`, `db:wipe`, or commands that reset the active database.
- Use database transactions or mocks where appropriate for testing.

## Mission Scope
Implement Voucher Scheme V.2 covering:
1. R1: Financial Pool Model & Pricing Extension (`marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool` with validation rules enforcing `base_price - Σ(pools) >= 0` and commission rule ceilings).
2. R2: Unified Voucher Management with Pool Allocation Snapshots (merging general and affiliate vouchers, multi-affiliate codes via `voucher_affiliates`, frozen `pool_allocations` snapshots, `any`/`all` conditions, simulation endpoint with License Pool severity warnings).
3. R3: Checkout Engine & Commission Deduction Cascade (`PrepareCheckoutAction` refactor, pool-based commission deduction cascade, `pool_deduction_breakdown` in `voucher_redemptions`, deactivating/isolating legacy vouchers).
4. R4: Scoped automated tests and verifications passing safely.
