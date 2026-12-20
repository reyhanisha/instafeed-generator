# Implementation Plan: Percentage Voucher Calculation Fix

## Overview
Perbaikan perhitungan diskon mode persentase voucher pada platform Talents Mapping (tm-web), sehingga diskon persentase dihitung dari harga produk asli (`base_price`), bukan dari kapasitas pool secara parsial, lalu total nominal diskon tersebut didistribusikan ke budget pools terkait.

## Requirements Breakdown
- **R1: Form UI & Client-Side Waterfall/Manual Distribution**
  - Files: `resources/views/pages/voucher/_form-scripts.blade.php`, `resources/views/pages/voucher/_form-fields.blade.php`, etc.
  - Calculate `total_nominal_discount = round(base_price * (percentage / 100))`.
  - In waterfall mode: absorb sequentially into `campaign_pool` -> `margin` -> `marketing_pool` -> `license_pool`.
  - In manual mode: validate sum of pool absorptions == total nominal discount.
  - Form sync on submit.
- **R2: Backend Simulation Action**
  - Files: `app/Actions/Commerce/VoucherPoolSimulationAction.php`
  - In `'percent'` mode: compute deduction against `base_price` of product, not `$capacity`.
  - Consistent remaining pool balances and warning generation.
- **R3: Checkout Engine Deduction**
  - Files: `app/Actions/Commerce/ApplyPoolBasedVoucherDeductionAction.php`, `app/Actions/Commerce/PrepareCheckoutAction.php`
  - When snapshot has `'percent'`, deduction is `round(base_price * (value / 100))` capped at `min(deduction, capacity)`.
  - Ensure payout and tracking consistency.
- **R4: Automated Verification & Regression Safety**
  - Files: `tests/Feature/Admin/VoucherPoolSimulationTest.php`, `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php`, etc.
  - 100% green tests without database reset (`migrate:fresh`/`db:wipe` strictly prohibited).

## Milestone Roadmap
- **M0: Survey & Technical Reconnaissance**
  - Spawn Explorers to inspect frontend scripts, backend simulation, checkout deduction action, and test suites.
- **M1: Backend Simulation Action Fix (R2)**
  - Implement percentage of base_price in `VoucherPoolSimulationAction.php` and verify simulation tests.
- **M2: Checkout Engine Deduction Fix (R3)**
  - Implement percentage of base_price in `ApplyPoolBasedVoucherDeductionAction.php` and verify checkout tests.
- **M3: Frontend UI Waterfall & Manual Calculation Fix (R1)**
  - Implement waterfall & manual pool distribution in `_form-scripts.blade.php`.
- **M4: Automated Test Suite & Regression Verification (R4)**
  - Expand test suites for percentage mode scenarios, run full voucher test suite.
- **M5: Gate Verification & Forensic Audit**
  - Reviewers, Challengers, and Forensic Auditor verification.
