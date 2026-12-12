# One briefing, from correction to sign-off

An editor corrects a count from 12 visits to 14. A reviewer sees which sentence and chart depend on it, who suggested a different number and who refused it. After reopening the briefing, both people can still explain the published figure. We aim to make that routine for teams running Folio Commons on their own server.

**Targets, not results.** The [quickstart](README.md) exercises the current library. See [progress](PROGRESS.md) for measured results. The [structured plan](tanduna/roadmap.json) carries the same outcomes.

## The next twelve months

### Q1 · Dec 2026–Feb 2027 · Edit and review one briefing · v0.1

An analyst and a reviewer take turns on one machine. They save an editable source and check what survives in the files they send.

- Trace 12 to 14 from sheet to paragraph and chart. Accept a title, refuse a number, then try undo after another edit.
- Reopen .folio.json in a fresh process. Compare links, formulas, decisions and history and refuse a broken reference.
- Exercise Excel, Word and PowerPoint imports and exports on named samples. Warn before conversion about a pivot table or SmartArt.
- Run the journey by keyboard and test a scoped MCP agent. Exercise two browser sessions and local roles before expanding team use.

### Q2 · Mar–May 2027 · Recover a shared edit · v0.3

A self-hosted team of 5–20 works on the same pack, loses a connection and returns to one agreed version.

- Disconnect an editor, change the same value elsewhere and reconnect. Show both values, resolve explicitly and verify convergence.
- Enforce roles and agent scopes on every write. Export an append-only trail with the decision maker and revision.
- Restore a Postgres backup into an empty instance, apply migrations and compare every accepted operation. Extend Word and slide imports to more tables and charts.

### Q3 · Jun–Aug 2027 · Repeat the close · v0.6

Roll last month’s board pack forward. An assistant proposes commentary and a second person verifies each signed approval.

- Reject a changed approval record and trace each new figure to this month’s data.
- Target 300 functions backed by examples and 50 permission-cleared Office files. Record correctness and recalculation time separately for a 100,000-cell model.
- Test the review path against WCAG 2.2 AA with automated checks and screen reader users. Document remaining barriers.

### Q4 · Sep–Nov 2027 · Upgrade without losing the trail · v1.0

An administrator upgrades a live installation. A reviewer checks a scheduled refresh against the pre-upgrade archive.

- Install with one command, map OIDC roles and rehearse upgrade and restore. Reopen all v1 archives after migration.
- Track CSV, Postgres and REST values back to source rows. Flag drift before release and keep proposed changes pending.
- Freeze the .folio.json v1 specification with conformance fixtures. Add a connector through the documented extension API.

### 12 months

By November 2027, five teams can repeat a monthly close on their own servers and hand an independently verifiable pack to a reviewer.

- Target 25 outside contributors with merged work and five teams completing two consecutive reporting cycles.
- Run the briefing with a team of 5–50. Trace every published claim to inputs, approvals and a stable file revision.
- Publish the compatibility corpus, including failures. Keep the keyboard review path and the scoped agent API under test.

### 3 years

By 2029, a reviewer can take the file to a different tool and check the same approvals offline.

- Require three independent readers and writers to pass a shared conformance suite.
- Test offline edits and a reconnect collision. Block release of a figure whose source changed after approval.
- Target over 95% retention on a named Office feature corpus. Report unsupported cases and denominators by format.

### 5 years

By 2031, a public institution can publish a report whose readers can inspect the evidence without installing the editor.

- Offer an independent, versioned specification and community-maintained examples for public and regulated reporting.
- Verify a published claim without an account while keeping private rows out of the public file.
- Test whether adopting teams can cut manual copying and cross-checking time by 80% against their own baseline.

## How to judge a release

For each format, count matching fields after a fresh reopen over all expected fields in a named fixture. Compare raw cells, displayed values, links, chart sources, revision, decisions and actors separately. Report warned losses, silent differences and untested fields alongside the fraction. A Word snapshot can preserve a sentence while losing its live binding.

For recovery, count scenarios that preserve both candidates, require an explicit choice, protect untouched content and reopen with the chosen value. Divide by all attempted scenarios. A stale-write error alone proves detection. Test recovery separately. A silent loss blocks release.

## Six demos in the first quarter

The [public board](https://tanduna.com/projects/folio-commons) shows eight active waves. The original fixtures and schema wave (01–03) and its Office follow-up (09 after 03) feed the first demo alongside four newer quests. The other five demos use the remaining consolidated waves. The 55 replaced entries stay in [publication history](tanduna/quarter-plan.json).

Use the prerequisites below even if a task page omits a link across plans. Specifically, 16 needs 01, 08 needs 02, 32 needs 03 and 39 needs 09. These dependencies appear in the written briefs. Numbers in the last column are quest IDs without the FC-Q prefix.

The local sequence adds the FC-Q16 fixture runner before FC-Q67 and the FC-Q44 web build before FC-Q65. Package the container in demo six. The board still lists FC-Q65 in wave five. These ordering corrections do not alter either publication. The wave headings below label local demos. See the [publication notes](tanduna/README.md) for the original membership, saved revisions and missing formula support.

On 12 December 2026, all 44 catalog budgets matched the corresponding [Tanduna](https://tanduna.com/projects/folio-commons) quest details. Seven allow 300 lines, four allow 400 (01, 02, 03 and 09), sixteen allow 600, fifteen allow 1,200 and two allow 2,000 (08 and 16). Check the saved budget for the task ID before starting. Explain any overage in the PR.

Read the [catalog](tanduna/quests.json) for the first check, exclusions, line budget and proof command. Check the [contribution rules](CONTRIBUTING.md) and the current published brief before starting.

### Wave 1 · Dec 8–21: Formulas calculate

Read 12 visits in a memo, trace them to a cell and edit the wording. Show a format warning and a formula error separately.

| Issue | Outcome | Needs |
|---|---|---|
| [FC-Q01](https://github.com/thepianistdirector/folio-commons/issues/3) | Author canonical formula and error-case compatibility fixtures | — |
| [FC-Q02](https://github.com/thepianistdirector/folio-commons/issues/4) | Author concurrent human-and-agent conflict resolution fixtures | — |
| [FC-Q03](https://github.com/thepianistdirector/folio-commons/issues/5) | Define JSON Schema for the .folio.json open package format | — |
| [FC-Q09](https://github.com/thepianistdirector/folio-commons/issues/11) | Create the Office (.xlsx, .docx, .pptx) compatibility matrix and minimal sample fixtures | 03 |
| [FC-Q05](https://github.com/thepianistdirector/folio-commons/issues/7) | Type a formula and get the right answer, or an error that says what went wrong | — |
| [FC-Q20](https://github.com/thepianistdirector/folio-commons/issues/26) | Read a memo whose numbers are live and formatted like a finished report | — |
| [FC-Q22](https://github.com/thepianistdirector/folio-commons/issues/28) | Trace any number back to its sources and explain it in plain words | — |
| [FC-Q23](https://github.com/thepianistdirector/folio-commons/issues/29) | Let edits change memo text without breaking linked numbers | — |

### Wave 2 · Dec 22–Jan 4: Memos and slides follow the numbers

Correct 12 visits to 14. Compare the dependent total, memo and chart with an unchanged paragraph and a second series.

| Issue | Outcome | Needs |
|---|---|---|
| [FC-Q06](https://github.com/thepianistdirector/folio-commons/issues/8) | Project slide charts from live sheet data | 16, 20 |
| [FC-Q14](https://github.com/thepianistdirector/folio-commons/issues/20) | Use the everyday spreadsheet functions: SUM, AVERAGE, IF, ROUND, IFERROR and text | 05 |
| [FC-Q16](https://github.com/thepianistdirector/folio-commons/issues/22) | Change a cell and every formula that depends on it updates at once, and only those | 05, 14, 01 |
| [FC-Q21](https://github.com/thepianistdirector/folio-commons/issues/27) | Show what changed after an edit, across memos and slides | 16, 20, 06 |
| [FC-Q51](https://github.com/thepianistdirector/folio-commons/issues/58) | Keep formulas and memo links pointing at the right cells when rows or columns move | 16 |
| [FC-Q67](https://github.com/thepianistdirector/folio-commons/issues/74) | Look up values and work with dates: XLOOKUP, VLOOKUP, SUMIF and date functions | 14, 16 |

### Wave 3 · Jan 5–18: Agents propose, people decide

Preview two suggestions, accept a title and refuse a count. Read who decided each item and surface a stale suggestion.

| Issue | Outcome | Needs |
|---|---|---|
| [FC-Q07](https://github.com/thepianistdirector/folio-commons/issues/9) | Accept or reject each agent edit on its own, with a permanent record of who decided | 16, 27 |
| [FC-Q25](https://github.com/thepianistdirector/folio-commons/issues/31) | See what an agent's proposal would change, in plain words, before you accept anything | 21, 27 |
| [FC-Q26](https://github.com/thepianistdirector/folio-commons/issues/32) | Detect stale agent proposals and bring them up to date | 07 |
| [FC-Q27](https://github.com/thepianistdirector/folio-commons/issues/33) | Agents can only propose well-formed edits inside the part of the workspace you allowed | 05, 23 |

### Wave 4 · Jan 19–Feb 1: Undo and save are safe

Reopen the briefing with its decision trail. Try undo after a competing correction and inspect import warnings before conversion.

| Issue | Outcome | Needs |
|---|---|---|
| [FC-Q08](https://github.com/thepianistdirector/folio-commons/issues/10) | Undo your own change without ever erasing a teammate's work | 23, 07, 02, 26 |
| [FC-Q32](https://github.com/thepianistdirector/folio-commons/issues/38) | Save a workspace to one open .folio.json file and reopen it exactly as it was | 03, 07, 08 |
| [FC-Q37](https://github.com/thepianistdirector/folio-commons/issues/43) | Open an Excel workbook in Folio Commons with its values and formulas | 16 |
| [FC-Q39](https://github.com/thepianistdirector/folio-commons/issues/45) | List unsupported Office features before converting a file | 09, 37 |
| [FC-Q54](https://github.com/thepianistdirector/folio-commons/issues/61) | Import a Word memo's text and say what was left behind | 32, 37, 39 |

### Wave 5 · Feb 2–15: Office files and agents plug in

Give a compatible agent only a selected copy. Reopen an editable workbook, document and deck and compare losses.

| Issue | Outcome | Needs |
|---|---|---|
| [FC-Q10](https://github.com/thepianistdirector/folio-commons/issues/12) | Let an MCP agent inspect a scoped workspace and propose edits for human review | 22, 27, 07 |
| [FC-Q40](https://github.com/thepianistdirector/folio-commons/issues/46) | Send your sheets back to Excel, with a public scoreboard of what survives the trip | 37, 39 |
| [FC-Q42](https://github.com/thepianistdirector/folio-commons/issues/48) | Run Folio Commons on your own machine and review agent proposals through its API | 32, 27, 25, 26, 08 |
| [FC-Q49](https://github.com/thepianistdirector/folio-commons/issues/55) | Ship a sample quarterly report people can try in five minutes | 32, 42 |
| [FC-Q55](https://github.com/thepianistdirector/folio-commons/issues/62) | Export a memo to Word with its numbers as they stand | 20, 54 |
| [FC-Q56](https://github.com/thepianistdirector/folio-commons/issues/63) | Export a slide to PowerPoint with a chart people can still edit | 06, 37, 40 |
| [FC-Q63](https://github.com/thepianistdirector/folio-commons/issues/70) | Import a PowerPoint deck and keep its charts connected to their data | 37, 39, 06 |
| [FC-Q66](https://github.com/thepianistdirector/folio-commons/issues/73) | Watch a reference agent draft the quarterly commentary as proposals you review | 10, 49 |
| [FC-Q70](https://github.com/thepianistdirector/folio-commons/issues/77) | Bring in a real Excel workbook with every sheet, its number formats and named ranges | 37, 20, 22 |

### Wave 6 · Feb 16–Mar 1: Open it in the browser

Let a reader challenge a conclusion by keyboard. Recover a shared edit, package the web build and restore the local backup.

| Issue | Outcome | Needs |
|---|---|---|
| [FC-Q11](https://github.com/thepianistdirector/folio-commons/issues/13) | Edit the same workspace with a teammate at the same time and see each other live | 44, 08 |
| [FC-Q12](https://github.com/thepianistdirector/folio-commons/issues/14) | Test the browser review journey by keyboard and check accessibility in CI | 44, 46, 47, 49 |
| [FC-Q44](https://github.com/thepianistdirector/folio-commons/issues/50) | Open the sheet, memo and slide side by side in a browser and watch them update as you edit | 42, 20, 06, 21 |
| [FC-Q46](https://github.com/thepianistdirector/folio-commons/issues/52) | Review agent edits and undo from the browser without overwriting a teammate | 44, 42 |
| [FC-Q47](https://github.com/thepianistdirector/folio-commons/issues/53) | Click a number in a memo to see where it came from | 44, 22 |
| [FC-Q59](https://github.com/thepianistdirector/folio-commons/issues/66) | Open, import, save and download files from the browser | 44, 32, 37, 39 |
| [FC-Q61](https://github.com/thepianistdirector/folio-commons/issues/68) | Write and edit the memo in the browser while its numbers stay live | 23, 44 |
| [FC-Q62](https://github.com/thepianistdirector/folio-commons/issues/69) | Lay out slides in the browser: move text and charts, pick the chart type and data | 06, 44 |
| [FC-Q64](https://github.com/thepianistdirector/folio-commons/issues/71) | Sign in and give teammates and agents their own roles on your server | 42, 27 |
| [FC-Q65](https://github.com/thepianistdirector/folio-commons/issues/72) | Run Folio Commons on your own server with one container command, with backup and restore | 42, 32, 44 |
| [FC-Q68](https://github.com/thepianistdirector/folio-commons/issues/75) | Export the finished report, memo and slides, as one PDF to send around | 20, 06, 42 |
| [FC-Q69](https://github.com/thepianistdirector/folio-commons/issues/76) | Browse earlier versions of the report and restore one safely | 08, 32, 44 |

## Decisions behind this roadmap

Owner decisions recorded on 2026-12-08: the 12-month north star (`2026-12-08-folio-commons-folio-commons-north-star-110f06`), first users (`2026-12-08-folio-commons-folio-commons-first-users-2e99d9`), the `v0.1` proof target (`2026-12-08-folio-commons-folio-commons-first-release-4305e1`), scope (`2026-12-08-folio-commons-folio-commons-out-of-scope-5bbe02`), ambition (`2026-12-08-folio-commons-folio-commons-ambition-directi-5cbe83`) and roadmap depth (`2026-12-08-tanduna-tanduna-oss-roadmap-depth-1ce3a8`, `2026-12-08-tanduna-tanduna-oss-publish-quarter-3dc6f5`).
