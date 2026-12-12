# Fixture index

[Conflict cases](conflicts/) use invented clinic counts. Each scenario starts at revision zero. Read operations in array order. Equal base revisions mean the actors worked from the same snapshot. Typed cell writes use the core operation shape. The action entries describe future review and undo calls for the FC-Q08 runner.

| Case | Expected result |
|---|---|
| same-cell | Refuse Sam’s stale 15, retain Nora’s 14 and show the two candidates. |
| stale-proposal | Rebase Finch’s proposed 18 after Nora enters 14. Surface both counts without applying the proposal. |
| stale-submission | Submit the old revision after the correction. Queue it without applying it. Rebase and mark the item conflicted with 14 and 18 visible. |
| selective-undo | Reverse only Nora’s B2 correction. Keep Sam’s later B3 edit and append revision 3. |
| undo-collision | Restoring 12 would erase Sam’s 15. Report the conflict and retain revision 2. |

`compare` lists the current count first and the proposed replacement second. A null diagnostic means success. The method paragraph and chart title must never change. The fixture check validates structure only. The future runner must execute the actions and compare the expected state.

The sibling sets in `fixtures/formulas/` and `fixtures/packages/` document their inputs in their own README files. The conflict inputs include the method paragraph and chart whose identities the runner must preserve.
