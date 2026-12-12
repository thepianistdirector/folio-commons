# East pier visits · original synthetic inputs

Each file starts from a fresh sheet. Coordinates map to raw cell strings. Apply the single edit, compare the listed results as numbers or typed error codes, then inspect the linked summary. Keep the separate method paragraph and B4 unchanged. These are expected results for FC-Q16. The deliverable check only verifies the fixture inventory.

| File | Check |
|---|---|
| arithmetic.json | Double B2 before adding B3. 32 becomes 36. |
| sum.json | Two shifts total 20 visits before the correction and 22 after. |
| average.json | AVG is the AVERAGE alias. The mean rises from 10 to 11. |
| minimum.json | The smallest shift stays at 8. Do not mark its text as changed. |
| maximum.json | The largest shift changes from 12 to 14. |
| cycle.json | B2 now reads its own dependent C2. Both report a cycle. |
| stale.json | The new formula points at B2 on the missing sheet Gone. Show a reference error. |
| unsupported.json | HARBOR is deliberately unknown. Do not reuse the old total. |
