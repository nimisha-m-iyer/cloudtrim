# Code0 usage log

Entries go here: task, prompt used, what it gave me, what I checked, outcome.
## Entry 1: Schema review
- **Prompt:** Explain server/src/models/Resource.js line by line... then suggest missing validations or indexes.
- **What it gave me:** A line-by-line explanation of the schema, plus 4 validation suggestions and 4 index suggestions.
- **What I accepted:** Max cost limit; adding `environment` to the unique index (dev and prod can share a name); an index on `monthlyCost` because the list is sorted by it.
- **What I rejected and why:** CPU-only-for-compute (my analyzer also judges databases by CPU); whitespace owner validation (empty owner is what my NO_OWNER rule detects); status rules (my ORPHANED rule needs cost on unattached resources); extra indexes (no query uses them).
- **What I verified myself:** Checked each suggestion against wasteAnalyzer rules; server still starts.
- **Setup issue:** Copilot CLI was not installed, so I had to (explain what you did: switched provider / installed it).
- **Outcome:** 3 small changes to Resource.js.