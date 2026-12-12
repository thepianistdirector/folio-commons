# Can a reader change your mind?

A founder wants to choose a location. The first useful result is a model the founder understands, a memo worth reading and a deck ready for a meeting. A second person should be able to challenge the choice without learning the landlord’s identity, losing their own notes or altering the recorded decision.

These are design targets. The [roadmap](../ROADMAP.md) gives dates and existing issue links. Published task boundaries still govern those tasks. The additions below are proposed work without new public IDs.

## A decision you can reproduce

Use thousands per month. East earns 25 before rent, pays 12 and keeps 13. West earns 22, pays 10 and keeps 12. South earns 19, pays 9 and keeps 10. Raise East rent to 14. Its margin falls to 11 and West wins. A memo that still recommends East now needs review. Show the changed cell, formula and chart, flag the old claim and keep the writer’s own wording available.

An assistant suggests a title and a rent of 18 based on the old edition. Keep 14, accept the title and record both decisions. A reader receives only the numbers the author explicitly chose. They can change the rent in their copy and send back a proposal. Compare the base edition and every affected field before review. A missing or stale base must never silently replace newer work.

### Where to test the first handoff

The [location study draft](https://github.com/thepianistdirector/folio-commons/pull/96) covers the rent correction, independent selection, review and Office snapshots. [Run it locally](../README.md#try-the-location-study-in-a-draft). The built-in analyst computes thresholds. A client can propose changes over stdio. This exercise has no bundled language model, authenticated team room, general Office importer or migration guarantee. It does not close any published quest.

## Work by demonstration

| Wave | Published building blocks | Additional acceptance example |
|---|---|---|
| 1 | FC-Q01, 03, 05, 20, 22, 23 | Paste three rows and reject an ambiguous amount with a row number. Keep the prior sheet. |
| 2 | FC-Q06, 14, 16, 21 | Show East, then West, in the memo and chart. Check a tie and an unrelated paragraph. |
| 3 | FC-Q07, 25, 26, 27 | Compare the two suggestions. A read-only agent cannot decide either one. |
| 4 | FC-Q02, 08, 32, 37, 39 | Reopen after a test schema upgrade. Preserve both links to B2, the accepted title, rejected 18 and attribution. |
| 5 | FC-Q10, 40, 42, 49, 55, 56, 63, 66 | Compare a file-only handoff with a scoped client. Report changed formulas, typography, charts and comments separately. |
| 6 | FC-Q11, 12, 44, 46, 47, 59, 61, 62, 64, 69 | With a keyboard, challenge the recommendation and reconcile two edits without changing the signed-off version. |

## Proposed first contributions

- **Table intake.** Begin with an empty project and one failing paste containing a currency suffix. Limit changes to the scenario input module and tests. Accept a declared unit, require three named rows and keep the old sheet on failure. Exclude arbitrary workbook conversion. Run `npm run check`.
- **Independent review.** Seed a unique private phrase and exclude one row. Build a new projection from allowed fields only. Search every exported file for the phrase and hidden values. Verify derived rankings use the disclosed subset. Exclude remote delivery. Run `npm run check` and inspect the returned diff.
- **Repeat the close.** Retain both source archives. A second reviewer must reconstruct the original recommendation and the correction after migration. Use the FC-Q32 package tests for the single-file contract. The two-period drill and the five-installation trial need separate evidence.

## One product across clients

The editors, callable library, CLI, API and MCP should share domain operations for modeling, composing, laying out slides and previewing dependencies. Track read, propose and decide separately. An agent can offer typed edits. Only authorized people approve them. Test clients such as Codex, Claude Code, Antigravity and T3 Code individually before claiming compatibility.

Default to local analysis. For a network model, disclose the selected fields, provider and estimated charge, and obtain explicit permission. Keep each client’s sign-in local. Embedded or hosted use needs an independently supported provider route. Never relay consumer tokens, infer API entitlement or silently fall back to a remote service.

For a collaborator without MCP, supply versioned JSON, readable Markdown, editable files, a loss report and the minimum source links needed to check the disclosed result. Withholding source rows can still leak data through totals and comments. Preview the exact projection. Keep the full edition local.

## What to measure

Compare the same brief in a familiar suite and Folio. Time the first usable model, memo and deck. Record whether a second person can edit each without assistance, which formulas and layout features survive, conflicting changes lost per attempted reconciliation and wrong conclusions caught per seeded error. Publish denominators, examples and gaps. A clinic run is evidence for one example only.
