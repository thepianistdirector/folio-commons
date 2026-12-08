# Folio Commons roadmap

Folio Commons is a free, open-source workspace, in early development, where a team's spreadsheets, written reports and slides will be connected to each other. Change a number once and every sentence and chart that uses it will update by itself, and anyone will be able to click a number to see where it came from. AI assistants will help, but only by suggesting changes: a person sees exactly what each suggestion would change and accepts or rejects it, one by one. It is built to run on your own computer or server and to read and write Excel, Word and PowerPoint files. Today it is a core library without a screen; the roadmap says what arrives when.

This roadmap is written for people, not for the code. Each period says what someone can do at its end that they cannot do today. The quests that make the next three months happen are listed at the bottom and published on [Tanduna](https://tanduna.com/projects/folio-commons); their full instructions are in [tanduna/quests.json](tanduna/quests.json).

![A small team works on connected documents on their own server, with an AI assistant suggesting a change (illustration)](docs/assets/selfhosted.png)

## Next 3 months

**December 2026.** We set the ground everyone builds on: agreed examples of formulas, edit conflicts and saved files, a public list of which Office features will be supported, and then a formula engine that calculates real values and shows a clear error when it cannot.

- **Shared fixtures and package schema** (3 quests): Everyone builds against the same agreed examples of formulas, edit conflicts and saved packages.
- **Office compatibility matrix** (1 quest): Anyone can see which Excel, Word and PowerPoint features Folio Commons will support, partly support or refuse, and why.
- **Formulas calculate** (7 quests): A workbook's formulas compute real values, and a broken formula shows a clear typed error instead of a wrong number.

**January 2027.** Numbers start flowing into the report: sentences and slide charts update when a cell changes, and anyone can see where a figure came from. Then AI suggestions become reviewable one by one, with a preview, limits on what each assistant may touch and a permanent record of every decision. Late in the month, undo arrives, built so it never erases a colleague's work.

- **Memos and slides follow the numbers** (6 quests): Changing one number updates every sentence and chart that uses it, and anyone can see where a number came from.
- **Agents propose, people decide** (7 quests): An AI agent can suggest edits that a person previews and accepts or rejects one by one, and nothing changes until they do.
- **Undo never erases a teammate's work** (4 quests): Each person can undo their own changes without wiping out what others did, and real conflicts are shown instead of hidden.

**February 2027.** A workspace saves to a single open file and reopens exactly as it was. Then real Excel workbooks come in with their values and formulas, with a list of anything unsupported shown before conversion, and go back out to Excel.

- **Save and reopen a workspace** (4 quests): A workspace saves to one open file and reopens exactly as it was, on any machine.
- **Excel files come in and go out** (6 quests): A real .xlsx workbook imports with its values and formulas, lists anything unsupported before conversion, and exports back.

**Early March 2027.** Everything comes together in the browser: a team runs Folio Commons on their own machine, edits a cell and watches the report and slide update, reviews an AI's suggestions in a side drawer, clicks any number to see its source, and saves. A sample quarterly report lets newcomers try it in five minutes. This is the first release, v0.1.

- **Open it in the browser** (8 quests): A small team can run Folio Commons on their own machine and do the whole edit, review and save loop in a browser.

## The next 12 months

**By March 2027 (v0.1, the living report).** Run Folio Commons on your own laptop, open a sample report, change one number and see every linked sentence and chart update. Check where any figure came from with one click. Review an AI assistant's suggested edits one by one, undo your own changes without touching anyone else's, save to an open file, and bring an Excel workbook in and back out.

**By June 2027 (v0.3, the team workspace).** A team of five to twenty people edits the same report at the same time in the browser, from their own server. AI assistants such as Claude, Codex or an in-house agent connect through the standard Model Context Protocol and draft the monthly update as suggestions. Word memos and PowerPoint slides come in and go out, not only Excel.

**By September 2027 (v0.6, ready for real reporting).** Move a whole monthly board pack or finance close into Folio Commons. Use every feature with the keyboard alone or a screen reader. Give people roles, keep a permanent and verifiable record of every approval, restore from backups, and see a public score of how well Office files survive the round trip.

**By December 2027 (v1.0, the self-hosted platform).** Models with a hundred thousand cells update in under a twentieth of a second. Connect live data from a database or a CSV feed without losing the trail back to the source. Install with one command, sign in with your company account, and rely on a stable file format that later versions will keep reading.

## In 3 years

By the end of 2029, Folio Commons is the open standard for living reports. The open `.folio` format is read and written by other tools, so a report is no longer trapped in one product. AI assistants from any vendor work on the same documents through one permission-checked interface, and every edit they make is visible and reversible. Teams that publish recurring reports, from finance packs to grant reports and public statistics, generate them from their source data and check them before anyone reads them: a published number that no longer matches its source is flagged, not printed. Auditors and reviewers verify a report by following its trail instead of re-checking samples by hand. It works offline and syncs when people reconnect.

## In 5 years

By 2031, copying numbers between files by hand is a thing of the past for every team that adopts Folio Commons. Every figure in a published report links back to the data it came from and to the people and AI assistants who approved it, so readers, from a board member to a citizen reading public statistics, can check a claim themselves. A community-maintained commons of report templates, data connectors and Office compatibility tests keeps improving in the open. Public institutions, non-profits and companies that must keep their data at home run it on their own infrastructure, and no organisation has to choose between AI help and knowing exactly what changed.

## The quarter's waves and quests

Each wave lasts one or two weeks. A quest can start once the quests in its After column are merged.

### Shared fixtures and package schema (2026-12-08 to 2026-12-21)

Everyone builds against the same agreed examples of formulas, edit conflicts and saved packages.

| Quest | Size | After |
|---|---|---|
| FC-Q01 Author canonical formula and error-case compatibility fixtures | S | ready |
| FC-Q02 Author concurrent human-and-agent conflict resolution fixtures | S | ready |
| FC-Q03 Define JSON Schema for the .folio.json open package format | S | ready |

### Office compatibility matrix (2026-12-15 to 2026-12-28)

Anyone can see which Excel, Word and PowerPoint features Folio Commons will support, partly support or refuse, and why.

| Quest | Size | After |
|---|---|---|
| FC-Q09 Create the Office (.xlsx, .docx, .pptx) compatibility matrix and minimal sample fixtures | S | FC-Q03 |

### Formulas calculate (2026-12-15 to 2026-12-28)

A workbook's formulas compute real values, and a broken formula shows a clear typed error instead of a wrong number.

| Quest | Size | After |
|---|---|---|
| FC-Q05 Turn formula text into a syntax tree the engine can evaluate | M | ready |
| FC-Q13 Evaluate arithmetic and comparisons with clear typed errors | S | FC-Q05 |
| FC-Q14 Add SUM, AVERAGE, MIN, MAX and COUNT over ranges | S | FC-Q13 |
| FC-Q15 Build the workbook dependency graph and detect circular formulas | S | FC-Q05 |
| FC-Q16 Recalculate only the cells affected by an edit | M | FC-Q14, FC-Q15 |
| FC-Q17 Check the engine against the shared formula fixtures | S | FC-Q01, FC-Q16 |
| FC-Q18 Recalculate dependent formulas when a person edits a cell | S | FC-Q16 |

### Memos and slides follow the numbers (2026-12-29 to 2027-01-11)

Changing one number updates every sentence and chart that uses it, and anyone can see where a number came from.

| Quest | Size | After |
|---|---|---|
| FC-Q19 Format linked numbers the way readers expect | S | ready |
| FC-Q20 Render a memo with its live numbers | S | FC-Q19 |
| FC-Q06 Project slide charts from live sheet data | S | FC-Q16, FC-Q19 |
| FC-Q21 Show what changed after an edit, across memos and slides | S | FC-Q16, FC-Q20, FC-Q06 |
| FC-Q04 Trace whole-column references, named ranges and ordered chains | S | ready |
| FC-Q22 Explain where a number came from in plain words | S | FC-Q04 |

### Agents propose, people decide (2027-01-12 to 2027-01-25)

An AI agent can suggest edits that a person previews and accepts or rejects one by one, and nothing changes until they do.

| Quest | Size | After |
|---|---|---|
| FC-Q23 Let edits change memo text without breaking linked numbers | S | ready |
| FC-Q24 Reject malformed agent edits before anyone has to review them | S | FC-Q05, FC-Q23 |
| FC-Q25 Preview what an agent's proposal would change before accepting it | M | FC-Q21, FC-Q24 |
| FC-Q07 Accept or reject each agent edit on its own | S | FC-Q18, FC-Q24 |
| FC-Q26 Detect stale agent proposals and bring them up to date | S | FC-Q07 |
| FC-Q27 Limit what each agent is allowed to propose | S | FC-Q24 |
| FC-Q28 Keep a permanent record of every review decision | S | FC-Q07 |

### Undo never erases a teammate's work (2027-01-26 to 2027-02-08)

Each person can undo their own changes without wiping out what others did, and real conflicts are shown instead of hidden.

| Quest | Size | After |
|---|---|---|
| FC-Q29 Record every change with a way to reverse it | S | FC-Q23, FC-Q07 |
| FC-Q08 Undo your own last change without touching anyone else's | M | FC-Q29 |
| FC-Q30 Show a conflict when undo would overwrite someone else's later edit | S | FC-Q08 |
| FC-Q31 Check proposals and undo against the shared conflict fixtures | S | FC-Q02, FC-Q26, FC-Q30 |

### Save and reopen a workspace (2027-02-09 to 2027-02-15)

A workspace saves to one open file and reopens exactly as it was, on any machine.

| Quest | Size | After |
|---|---|---|
| FC-Q32 Save a workspace as one readable .folio.json file | S | FC-Q03, FC-Q28, FC-Q29 |
| FC-Q33 Open a .folio.json file with errors that name the broken field | S | FC-Q32 |
| FC-Q34 Prove a saved workspace reopens exactly as it was | S | FC-Q33, FC-Q08 |
| FC-Q35 Refuse packages from a newer version with a clear message | S | FC-Q33 |

### Excel files come in and go out (2027-02-16 to 2027-03-01)

A real .xlsx workbook imports with its values and formulas, lists anything unsupported before conversion, and exports back.

| Quest | Size | After |
|---|---|---|
| FC-Q36 Read and write the zip container inside Office files | S | ready |
| FC-Q37 Import cell values and text from an .xlsx workbook | M | FC-Q36 |
| FC-Q38 Import formulas from .xlsx and flag the ones Folio cannot run yet | S | FC-Q37, FC-Q16 |
| FC-Q39 List unsupported Office features before converting a file | S | FC-Q09, FC-Q36 |
| FC-Q40 Export a Folio workspace's sheets to .xlsx | M | FC-Q38 |
| FC-Q41 Prove Excel files survive import and export | S | FC-Q40, FC-Q39 |

### Open it in the browser (2027-03-02 to 2027-03-15)

A small team can run Folio Commons on their own machine and do the whole edit, review and save loop in a browser.

| Quest | Size | After |
|---|---|---|
| FC-Q42 Serve a workspace from your own machine over a local API | M | FC-Q34, FC-Q27 |
| FC-Q43 Review agent proposals through the local API | S | FC-Q42, FC-Q25, FC-Q26, FC-Q30 |
| FC-Q44 Show the sheet, memo and slide side by side in the browser | M | FC-Q42, FC-Q20, FC-Q06 |
| FC-Q45 Edit a cell in the browser and watch the memo and slide update | S | FC-Q44, FC-Q21 |
| FC-Q46 Review agent edits in a side drawer | M | FC-Q44, FC-Q43 |
| FC-Q47 Click a number in a memo to see where it came from | S | FC-Q44, FC-Q22 |
| FC-Q48 Test the whole edit, review and save journey in a real browser | M | FC-Q45, FC-Q46, FC-Q47, FC-Q49 |
| FC-Q49 Ship a sample quarterly report people can try in five minutes | S | FC-Q34, FC-Q42 |

### Later quarters

Kept as drafts and planned in detail when their quarter starts:

- FC-Q10 Build scoped Folio MCP server exposing typed read and propose tools (Q2 / M4)
- FC-Q11 Implement self-hosted real-time multi-user sync room protocol (Q2 / M5)
- FC-Q12 Verify WCAG AA keyboard-only and screen-reader accessibility on edit-review-export (Q3 / M5)

## Decisions behind this roadmap

Owner decisions recorded on 2026-12-08: the 12-month north star (`2026-12-08-folio-commons-folio-commons-north-star-110f06`), first users (`2026-12-08-folio-commons-folio-commons-first-users-2e99d9`), the `v0.1` proof target (`2026-12-08-folio-commons-folio-commons-first-release-4305e1`), scope (`2026-12-08-folio-commons-folio-commons-out-of-scope-5bbe02`), ambition (`2026-12-08-folio-commons-folio-commons-ambition-directi-5cbe83`) and roadmap depth (`2026-12-08-tanduna-tanduna-oss-roadmap-depth-1ce3a8`, `2026-12-08-tanduna-tanduna-oss-publish-quarter-3dc6f5`).
