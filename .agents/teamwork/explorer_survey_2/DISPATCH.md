## 2026-10-17T07:51:00Z
You are a Read-Only Exploration Agent (teamwork_preview_explorer).
Your role: Frontend UI Explorer.
Your working directory is: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_2`.

MANDATORY FIRST STEP:
Read the authoritative user request and acceptance criteria in:
`d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically under `## 2026-10-17T07:48:04Z`).

YOUR OBJECTIVES:
Investigate the frontend admin UI for voucher creation and pool allocation:
1. Search and inspect the voucher form views and scripts:
   - `resources/views/pages/voucher/_form-scripts.blade.php`
   - `resources/views/pages/voucher/_form-fields.blade.php`
   - Any modal or template related to pool allocation, simulation, waterfall, or manual distribution.
2. Analyze how percentage mode is currently selected and calculated on the client side:
   - How is the discount amount computed when user inputs a percentage? Is it multiplying by capacity or base_price?
   - Where does the frontend get `base_price` of the product / variant?
   - How does the waterfall distribution work or where is it implemented?
   - How does manual pool distribution work and validate?
   - What payload structure is prepared and sent to backend (`/admin/vouchers/simulate-pools` or form submit)?
3. Identify UI controls, event listeners, DOM IDs/classes, and calculation functions.
4. Propose concrete, surgical fix specifications for R1 (waterfall sequential absorption: campaign_pool -> margin -> marketing_pool -> license_pool, manual validation, sync on submit).

RULES:
- Read-only exploration. DO NOT edit or modify source code files.
- NEVER run migrate:fresh, db:wipe, or any command that drops/resets the database.
- Write your detailed findings in `analysis.md` and `handoff.md` in your working directory (`d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_2`).
- When done, call `send_message` to report completion and summarize findings to caller.
