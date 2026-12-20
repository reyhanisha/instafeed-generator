# Integrating `/grill-me` into PRD Creation

The `/grill-me` protocol transforms ambiguous, raw ideas into crystal-clear product specifications through a structured, iterative interview.

---

## 1. When to Trigger `/grill-me`
- The user requests a PRD with a brief summary (e.g. "Build a customer feedback module").
- Requirements lack clarity on edge cases, user roles, or integration boundaries.
- The user explicitly mentions `/grill-me`.

---

## 2. Interview Guidelines

1. **Explore the Codebase First:**
   - Before asking questions about existing models, tables, routes, or framework conventions, run structural reconnaissance (`list_dir`, `grep_search`, `view_file`).
   - Never ask the user questions that the codebase can answer.

2. **One Branch at a Time:**
   - Walk down the design tree methodically:
     - **Branch 1: Problem & Outcome** (Who is it for? What is the single measurable win?)
     - **Branch 2: Core User Journeys** (What are the 2–3 main flows?)
     - **Branch 3: Scope Boundaries** (What is strictly MVP vs. future version?)
     - **Branch 4: Edge Cases & Business Invariants** (What happens when data is missing, concurrent, or offline?)
     - **Branch 5: UI/UX & Interaction** (Tone, layout archetype, device priority)

3. **Use `ask_question` with Recommendations:**
   - Always frame questions with structured options.
   - Always prefix your recommended answer with `(Recommended)` and explain the rationale based on existing project conventions.

---

## 3. Question Template Example

When using `ask_question`:

```json
{
  "questions": [
    {
      "question": "How should concurrent record updates be handled in the new evaluation module?",
      "options": [
        "(Recommended) Optimistic locking using an updated_at timestamp or version column with a conflict notification toast.",
        "Pessimistic database row locking during active edits.",
        "Last-write-wins (overwrite without conflict notification)."
      ]
    }
  ]
}
```

---

## 4. Closing the Interview Gate
Once all major branches of the design tree are resolved:
1. Synthesize the decisions into the PRD Draft.
2. Present a 1-sentence confirmation before generating the complete PRD.
