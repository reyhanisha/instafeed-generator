## 2026-10-17T08:49:30Z
You are an Adversarial Challenger (teamwork_preview_challenger).
Your role: Calculation Edge Case Challenger.
Your working directory is: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/challenger_edge_c1`.

MANDATORY FIRST STEP:
Read the authoritative user request and acceptance criteria in:
`d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically under `## 2026-10-17T07:48:04Z`).
Also read:
- Scope document: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_6/SCOPE.md`
- Backend Worker handoff: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_backend_m1/handoff.md`
- QA Worker handoff: `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_qa_m3/handoff.md`

CHALLENGER OBJECTIVES:
Empirically stress-test the percentage voucher calculation logic with adversarial edge cases:
1. **Adversarial Scenarios to Test**:
   - Zero base_price (`base_price = 0`): does it gracefully yield 0 without division by zero or negative balances?
   - Zero percent (`0%`): does it calculate 0 deduction?
   - Boundary 100% discount on Rp 200.000: does it calculate Rp 200.000 nominal discount and cap each pool at its capacity?
   - Extreme > 100% discount (e.g. 150%): does simulation raise blocker warning, and does checkout cap each pool at capacity without negative balances?
   - Fractional percentages (e.g. 12.5%, 33.3333%): is half-up rounding consistent between backend simulation and checkout deduction?
   - Odd / micro base prices (e.g. Rp 1.999, Rp 175.500): no floating point drift or irrational fractions.
   - Locked pools: if a pool is locked or has capacity = 0, does the waterfall bypass it?
2. Write and run a standalone or scoped adversarial PHP test script/test case using `DatabaseTransactions` (or execute via `php artisan test` or `php -r` harness).
3. Report your findings in `handoff.md`:
   - State `VERDICT: APPROVE` (all edge cases handled correctly and robustly) or `VERDICT: FAIL` (defect discovered).

SAFETY RULE:
NEVER execute migrate:fresh, db:wipe, or any command that drops or resets the active database.

When done, write `handoff.md` in your working directory and notify caller via `send_message`.
