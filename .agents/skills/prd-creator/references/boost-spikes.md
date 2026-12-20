# Integrating `/boost` into PRD Creation

When a PRD touches critical system components (e.g. database schema migrations, caching invalidation, authentication, financial transactions, or heavy batch jobs), guessing the technical design introduces severe bugs.

The `/boost` integration resolves high-risk architectural decisions during the PRD authoring stage.

---

## 1. When to Conduct a PRD Technical Spike
Trigger a Boost spike if the feature involves:
- Concurrent data writes or multi-user state synchronization.
- Complex database migrations or schema alterations.
- High-throughput API rate-limiting or caching strategies.
- Cryptographic or permission security boundaries.
- Potential N+1 queries or database locking risks.

---

## 2. Dual-Track Investigation Protocol

The PRD author (using Gemini Pro) initiates dual-track analysis:

```mermaid
flowchart LR
    Risk["Architectural Risk in PRD"] --> TrackA["Track A: Hypothesis Generator\n(Optimal theoretical design)"]
    Risk --> TrackB["Track B: Adversarial Falsifier\n(Edge cases, deadlocks, race conditions)"]
    TrackA --> Synthesis["Synthesis in PRD § 5.2\n(Unified causal proof & invariant)"]
    TrackB --> Synthesis
```

### Track A: Hypothesis Generator (`Model: 'pro'`)
- Constructs the proposed solution: schema design, indexes, transactional boundaries, and algorithmic flow.

### Track B: Adversarial Falsifier (`Model: 'pro'`)
- Actively attempts to break Track A's proposal:
  - What happens under concurrent requests?
  - Does this introduce deadlocks?
  - What if the worker process crashes midway?
  - Are foreign keys and cascaded deletions safe?

### Synthesis: Causal Proof
- Document the winning architecture in **Section 5.2 of the PRD**, explaining why the chosen pattern is impervious to the falsified failure modes.
- Example: "Chose optimistic locking with an auto-incrementing `version` column over pessimistic row locking because read volume is 95% higher than write volume, eliminating thread contention while guaranteeing data consistency."
