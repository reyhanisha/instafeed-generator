---
name: flow-auditor
description: End-to-end business logic and user flow audit tool. Evaluates checkout lifecycles, voucher deduction cascades, affiliate attribution, practitioner assignment, payment webhooks, and entitlement fulfillment to ensure zero business leakage or orphan states.
---

# Flow Auditor Skill

## Purpose & Scope
The **Flow Auditor** skill traces and verifies complete end-to-end workflows across the platform, ensuring business logic invariants hold from initial trigger to terminal fulfillment.

## Key Audit Workflows

### 1. Checkout & Financial Pool Cascades
- **Price Calculation Flow**: Trace pricing engine from catalog base price -> bundle discounts -> promo overrides -> voucher pool deductions -> admin fees -> payment gateway fees -> total.
- **Voucher Pool Cascade**: Verify pool deductions (`marketing_pool`, `license_pool`, `campaign_pool`, `margin`, `transaction_fee_pool`) match configured limits and never produce negative margins or unbacked discounts.
- **Affiliate & Referral Attribution Flow**: Ensure referral cookies/sessions are attributed accurately to the correct affiliator wallet without cross-contamination.
- **Practitioner Lock & Assignment Flow**: Ensure practitioner-restricted vouchers strictly lock practitioner selection and propagate properly to `transaction_practitioner_assignments`.

### 2. Payment Lifecycle & Webhook Flow
- **Payment Request Flow**: Verify payment session creation sends exact positive net totals, correct line items, and proper return/callback URLs.
- **Webhook Handlers**: Check webhook signature validation, idempotency (avoid double-crediting on duplicate webhook retries), and transactional fulfillment.
- **Failure & Expiration Handlers**: Verify expired or canceled payments update transaction status predictably without granting unearned entitlements.

### 3. Entitlement & Post-Purchase Fulfillment Flow
- **Assessment Entitlement**: Confirm assessment tokens/access are issued immediately upon paid status.
- **Feedback Session Entitlement**: Verify consultation feedback session slots are created with correct practitioner linkage.
- **Wallet & Commission Payout Flow**: Confirm commission records transition from `pending`/`inactive` to `active`/`paid` only after the required milestones (e.g. session completion or assessment submission).
- **Audit Logs**: Verify ActivityLog records are generated for all state changes.
