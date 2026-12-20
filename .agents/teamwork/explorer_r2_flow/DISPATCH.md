## 2026-10-16T01:46:21Z
You are Explorer R2: Domain Flow Auditor.
Your working directory is: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_r2_flow

You MUST read:
1. d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md (specifically timestamp ## 2026-10-16T01:41:52Z)
2. d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/skills/flow-auditor/SKILL.md
3. d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_5/SCOPE.md

Your mission is to perform a comprehensive End-to-End Business Flow Audit (per flow-auditor skill) covering the 5 core workflows:
1. Pool Deduction Flow:
   - Trace ApplyPoolBasedVoucherDeductionAction and related actions.
   - Verify pool deduction formulas (marketing_pool, license_pool, campaign_pool, margin, transaction_fee_pool) across:
     - Single product checkout
     - Bundle checkout
     - Upgrade fee checkout
   - Verify that margin is strictly non-negative under all valid discount configurations.
2. Affiliate & Practitioner Commission Isolation Flow:
   - Verify Attribution Guard: marketing_pool deduction applies strictly to the voucher owner's commission wallet and does not bleed into other affiliates.
   - Verify license_pool deduction is strictly isolated to the assigned practitioner.
3. Practitioner Restriction Flow:
   - Verify auto-lock behavior: when a practitioner-restricted voucher is applied, the assigned practitioner is locked in checkout-v2 and select-practitioner-v2.
   - Verify backend safeguard: PrepareCheckoutAction and VoucherService reject mismatches between cart practitioner and voucher practitioner with user-friendly error message.
4. Line Items Payment Gateway Flow:
   - Verify XenditPaymentGateway session creation payload.
   - Verify voucher discounts are passed as negative fee line items (type: FEE, net_unit_amount: -xxx) with normal positive catalog items.
   - Verify total net amount matches the checkout grand total exactly, avoiding 400 INVALID_URL or amount mismatch errors.
5. Transaction Detail Transparency Flow:
   - Verify retail-transaction-detail.blade.php displays transparent commission accounting:
     - Initial standard commission
     - Pool deduction amount
     - Final net received commission
     - Explanatory badge ("Terpotong penuh oleh voucher" when commission is reduced to zero).

Document all flow traces, formula proofs, code references, and findings with severity (Critical, High, Medium, Low, Informational).
Write your complete report to:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_r2_flow/handoff.md
Update your progress.md periodically.
When finished, send a message to the orchestrator with a summary of findings.
