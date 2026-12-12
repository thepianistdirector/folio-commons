# How to read the first quarter

Use the [published quest board](https://tanduna.com/projects/folio-commons) to check availability and the saved brief before starting. The [catalog](quests.json) orders work for six local demonstrations. The clinic counts visits. The location study compares monthly rents. The two examples can exercise the same link without sharing a fixture or changing a quest.

## Publication and local order

The [quarter plan](quarter-plan.json) keeps both lists. `publishedWaves` gives the original membership, in wave order within each publication. `waves` and the catalog's `wave`, `milestone` and `depends_on` describe the proposed demo sequence. The dates are planning windows. They cannot grant eligibility or prove delivery.

- The board has two foundation waves and six consolidated waves. Demo 1 draws from both foundation waves and the first consolidated wave.
- Start with 85 published dependency links. Four more prerequisites appear in the written briefs across plans. FC-Q16 needs FC-Q01, FC-Q08 needs FC-Q02, FC-Q32 needs FC-Q03 and FC-Q39 needs FC-Q09.
- Two additional ordering choices bring the local total to 91. Run the FC-Q16 fixture runner before testing FC-Q67 lookups. Build the FC-Q44 web workspace before packaging FC-Q65. FC-Q65 remains in published wave 5 and appears in demo 6 here.

## Before assigning dependent work

These integration gaps need agreement on the shared model before the affected tasks can be completed. Keep each task within its approved paths. The examples below describe what to verify across components.

| Affected work | Missing support | How to recognize a working integration |
|---|---|---|
| FC-Q14, FC-Q16, FC-Q67, FC-Q32 | The proposed evaluator can return `#VALUE!`, but the cell error type lacks it and `#N/A`. The package schema draft also lacks `#N/A`. | Try a wrong argument count and an absent lookup key. Recalculate, save and reopen. Preserve the two typed errors and distinguish them from identical quoted text. |
| FC-Q70 | A single document-wide name table cannot represent two different local definitions of Revenue. Import alone cannot supply formula binding and tracing. | Give two sheets different local Revenue ranges. Evaluate and trace each on its own sheet. Neither should silently use the other sheet's range. |
| FC-Q51 | The formula grammar needs a typed error literal that survives printing and parsing. | Delete the source B2 in `=B2+1`. Print `=#REF!+1` and reparse the same tree. The result should remain a reference error. |

## Which brief applies

The following records were checked on 12 December 2026. Issue titles can lag behind the saved briefs. [Issue 12](https://github.com/thepianistdirector/folio-commons/issues/12) names clients, while FC-Q10 tests four scoped tools. [Issue 14](https://github.com/thepianistdirector/folio-commons/issues/14) mentions a screen reader. FC-Q12 tests keyboard navigation and automated accessibility checks. Those checks alone cannot establish screen reader usability.

| Quest | Revision | Saved revision ID | Changed lines |
|---|---|---|---:|
| [FC-Q10](https://tanduna.com/projects/folio-commons/quests/tsk_b23cd2b2037b28a36aeb845083eb53ab) | 3 | `trev_4c6e8e87fbc1310cadc18149f1ba5f5a` | 1,200 |
| [FC-Q12](https://tanduna.com/projects/folio-commons/quests/tsk_caecd749b7688155f2148f8a5e648a34) | 5 | `trev_22c20864fca4c929d88d80bcc9b8a563` | 1,200 |
| [FC-Q32](https://tanduna.com/projects/folio-commons/quests/tsk_6dcfdc458e877c1775e7c4f66c544203) | 5 | `trev_6300ded9c14163e4ec1e71615bdcce48` | 1,200 |
| [FC-Q39](https://tanduna.com/projects/folio-commons/quests/tsk_3d11d88fb407709576d51fddaea7d577) | 3 | `trev_75772f8156732c1dbfd2920ae5dd33b2` | 300 |
| [FC-Q40](https://tanduna.com/projects/folio-commons/quests/tsk_a236af1158fc60b6123d8177d8be7a4e) | 3 | `trev_dda6aadb904894f5da554ed959ea25cc` | 1,200 |
| [FC-Q42](https://tanduna.com/projects/folio-commons/quests/tsk_073851f60aa6028a4311bd3bbda00cfc) | 5 | `trev_424aac989739512bed685d6035732248` | 1,200 |
| [FC-Q47](https://tanduna.com/projects/folio-commons/quests/tsk_c7d30d56c28bcdb4bf3ae115654bf08b) | 3 | `trev_e5c83a0620a6b65bdcdb70a8dd868de4` | 300 |
| [FC-Q66](https://tanduna.com/projects/folio-commons/quests/tsk_19507a34d12050874ef7e0052cf28adc) | 3 | `trev_f9b575aa1ef02e3f4e328763ee615444` | 600 |
| [FC-Q67](https://tanduna.com/projects/folio-commons/quests/tsk_a6567d0448c92b0578ddbf9b3752f6ce) | 3 | `trev_f7e722ad8ab00f66b2d7953944e0b0ec` | 600 |

FC-Q32 revision 5 includes this acceptance check for one package. The two-close trial is separate.

> After the test-only 0.9 to 1.0 migration, save and reopen. Both memo and chart must still reference B2 at 14. Keep the accepted title, rejected 18, reviewer and source revision.

From the repository root run `node --test scripts/active-tasks.test.mjs` for the two-publication checks, then `node scripts/validate-quests.mjs` for the local graph. Neither command queries the live board.
