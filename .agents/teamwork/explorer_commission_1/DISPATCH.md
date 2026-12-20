## 2026-10-02T04:21:05Z
You are explorer_commission_1, an Explorer subagent for Voucher Scheme V.2.

Your working directory is:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_commission_1

Authoritative Original Request path:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md

Approved PRD Specification path:
d:/01_WORK/_Active/IAM/TM/development/tm-web/voucher-scheme-v2-prd.md

Project root:
d:/01_WORK/_Active/IAM/TM/development/tm-web

## Mission & Objective
Investigate the existing Commission and Voucher codebase on `tm-web` to identify the exact implementation touchpoints for:
1. `Voucher` model (`app/Models/Voucher.php`), `VoucherRedemption` model, and existing voucher database migrations and tables.
2. Commission actions: `app/Domain/Commission/Actions/InitializeReferralCommissionAction.php`, `InitializeFeedbackSessionCommissionAction.php`, `ResolveCommissionRuleValueAction.php`, and `app/Domain/Commission/Models/CommissionRule.php`.
3. Voucher controllers, services, routes, and admin UI views (`resources/views/pages/voucher/voucher.blade.php`, `resources/views/pages/referral/voucher/referral-voucher.blade.php`, `resources/views/pages/commission-rule/commission-rule.blade.php`).
4. Current commission deduction waterfall logic vs the new pool-based cascade logic.
5. Legacy voucher detection and isolation strategy.
6. Existing tests for Vouchers and Commissions in `tests/`, and verify safe test execution methods (without migrate:fresh or db:wipe).

## Scope Boundaries
- You are read-only.
- Do NOT write or modify application source code or tests.
- NEVER run `migrate:fresh`, `db:wipe`, or commands that reset the database.
- Only write metadata and reports to your working directory: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_commission_1/`.

## Tasks & Deliverables
1. Maintain `progress.md` with `Last visited: [timestamp]`.
2. Write a comprehensive report `commission_report.md` in your working directory with concrete file paths, method signatures, line numbers, data structures, and recommended touchpoints for Voucher Scheme V.2.
3. Write `handoff.md` with hard handoff structure.
4. Send a completion message to your parent (`send_message`) with your report summary and file path.
