# Context for Worker R3 QA Specialist Alex

Target: Automated Test Verification & Non-Destructive Integrity
Scope:
- Run PHPUnit/Pest test suites:
  1. tests/Feature/Admin/VoucherDetailAndMonitoringTest.php
  2. tests/Feature/Admin/VoucherPoolSimulationTest.php
  3. tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php
  4. tests/Feature/Commerce/VoucherAffiliatePractitionerBindingTest.php
  5. tests/Feature/VoucherSchemeV2/*
  6. tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php
  7. tests/Unit/Infrastructure/Payment/XenditPaymentGatewayTest.php
- STRICT SAFETY CONSTRAINT: Absolutely NEVER run migrate:fresh, db:wipe, or any destructive/truncating commands.
- Record command outputs, test counts, assertions, passing status, and execution timings.
Parent Directory: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_5
