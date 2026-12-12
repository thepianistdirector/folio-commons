# Folio Commons roadmap

Folio Commons is a free, open-source workspace, in early development, that will connect a team's spreadsheet, written report and slides. When it is built, changing a number once will update every sentence and chart that uses it, and anyone will be able to click a figure to see where it came from. AI assistants will only be able to suggest edits: a person will see exactly what each one would change and accept or reject it, one by one. It will run on your own computer or server and read and write Excel, Word and PowerPoint files. Today it is a core library without a screen; the roadmap says what arrives when.

The goal: every number a team publishes can be traced to its source and to the people and AI assistants who approved it. Today a monthly report is three disconnected files: the numbers in a spreadsheet, the explanation in a document, the charts in a slide deck, kept in step by copy and paste. An AI assistant that helps usually rewrites a whole file, and nobody can tell which figures it touched. Folio Commons will make the spreadsheet, the report and the slides one connected, open workspace that a team runs on its own machines. Change a cell and every sentence and chart that uses it will update. Click any figure and see where it came from. AI assistants from any vendor will work inside it, but only by proposing typed edits that a person previews and accepts or rejects one by one, and undo will only ever reverse your own work. Excel, Word and PowerPoint files will come in and go out, with an honest list of anything that does not survive the trip. Today it is a core library without a screen; the quarters below say what arrives when.

This roadmap is written for people, not for the code. Each period says what someone can do at its end that they cannot do today. The quests that make the next three months happen are listed at the bottom, with their full instructions in [tanduna/quests.json](tanduna/quests.json). All 44 quests are published on [Tanduna](https://tanduna.com/projects/folio-commons): FC-Q01, FC-Q02, FC-Q03 and FC-Q09 in an earlier two-wave plan, the other 40 in the consolidated plan that replaced the six-wave plan of 55 smaller quests on 2026-12-09. The vision, horizons and quarters below are also kept in machine-readable form in [tanduna/roadmap.json](tanduna/roadmap.json), checked by `scripts/validate-roadmap.mjs`.

![A small team works on connected documents on their own server, with an AI assistant suggesting a change (illustration)](docs/assets/tanduna/selfhosted.png)

## Next 3 months

**December 2026.** We agree the shared examples everyone builds against, then make formulas calculate: a sheet recalculates only what an edit touches and shows a clear error when it cannot compute. By the turn of the year, memo sentences and slide charts follow the numbers, rows can be inserted without breaking links, and any figure explains where it came from.

- **Wave 1 · Dec 8–21: Formulas calculate** (12 quests): Everyone builds against the same agreed examples, a sheet's formulas calculate and explain their errors, memos show live formatted numbers, and any number can be traced back to its sources.
- **Wave 2 · Dec 22–Jan 4: Memos and slides follow the numbers** (10 quests): Change one cell and every linked sentence and chart updates, with each number traceable to its source in plain words.

**January 2027.** AI suggestions become reviewable: each arrives as a proposal with a preview and a plain-words summary, inside limits the team sets, and every decision is recorded. Then undo arrives, built so it never erases a colleague's work, a workspace saves to one open file that reopens exactly, and Excel formulas and Word memos come in.

- **Wave 3 · Jan 5–18: Agents propose, people decide** (10 quests): An agent's edits arrive as a proposal a person can preview, read in plain words and accept or reject item by item, within the limits the team set.
- **Wave 4 · Jan 19–Feb 1: Undo and save are safe** (9 quests): Undo never erases a teammate's work, a workspace saves to one open file that reopens exactly, and Excel formulas and Word memos come in.

**February 2027.** Office files go back out: workbooks to Excel, memos to Word, slides to PowerPoint with editable charts, with a public compatibility scoreboard. A team serves its workspace from its own machine, agents connect through MCP, and everything comes together in the browser, keyboard and screen reader included. A sample quarterly report lets newcomers try it in five minutes. This is the first release, v0.1.

- **Wave 5 · Feb 2–15: Office files and agents plug in** (9 quests): Workbooks, memos and slides go back out to Excel, Word and PowerPoint, a team serves its workspace locally, and agents connect through MCP.
- **Wave 6 · Feb 16–Mar 1: Open it in the browser** (9 quests): A small team runs Folio Commons on its own machine and does the whole edit, review, undo, import and save loop in a browser, keyboard included.

## The next 12 months

By November 2027, a team of five to fifty people runs Folio Commons on its own server and produces its monthly board pack or finance close in it end to end. Data flows in from a database or CSV feed with its trail intact, formulas recalculate a hundred-thousand-cell model in under a twentieth of a second, people and AI assistants edit the same report at the same time, and every approval is recorded and verifiable. Excel, Word and PowerPoint files come in and go out with a public compatibility score, and the .folio format is stable enough that later versions promise to keep reading it.

- v0.1 in February 2027: one person edits a cell in the browser and the linked memo and slide update, with AI proposals reviewed item by item, safe undo and Excel in and out.
- v0.3 in May 2027: five to twenty people edit the same workspace at the same time on a self-hosted server, with roles, presence and an audit log.
- v0.6 in August 2027: a real monthly board pack or finance close moves into Folio Commons, with 300+ Excel functions and signed approval trails.
- v1.0 in November 2027: one-command install, company sign-in, live data connectors with provenance and a stable .folio v1 format.
- Any MCP-capable AI assistant reads, traces and proposes edits within the limits a team sets, and never applies a change on its own.
- A public Office compatibility scoreboard, generated from tests, shows which Excel, Word and PowerPoint features survive the round trip.
- Everything works with a keyboard alone and with a screen reader, checked automatically on every change.
- At least 25 outside contributors have merged quests, and at least five teams run Folio Commons for a real recurring report.

### Q1 · Dec 2026–Feb 2027: The living report works for one person, in the browser, on their own machine

In six two-week waves, Folio Commons goes from a core library to a first release you can run. Formulas calculate and recalculate only what an edit touches. Memo sentences and slide charts follow the numbers, and any figure explains where it came from. AI assistants propose edits that a person previews, reads in plain words and accepts or rejects one by one, within limits the team sets. Undo never erases a colleague's work. A workspace saves to one open .folio.json file that reopens exactly. Excel workbooks come in and go out, Word memos and PowerPoint slides export, agents connect through MCP, and the whole loop runs in the browser, keyboard included.

- Change one cell in the browser and every linked memo sentence and slide chart updates, with the change highlighted.
- Click any number in a memo or chart and see its source cells and formula chain in plain words.
- Review an AI assistant's proposal item by item with a preview and a plain-words summary; nothing changes until a person accepts.
- Undo only your own changes; when a teammate edited the same cell since, both values are shown instead of one being lost.
- Save to one open .folio.json file that reopens exactly, and bring an Excel workbook in and back out with a list of anything unsupported.
- Export memos to Word and slides to PowerPoint with editable charts, and publish a test-backed compatibility scoreboard.
- Connect any MCP-capable agent to read, trace and propose within its scope, and run the whole journey with a keyboard alone.

### Q2 · Mar–May 2027: A team edits the same report at the same time on its own server

Folio Commons becomes a team workspace. A self-hosted server keeps workspaces in Postgres with versioned migrations and syncs edits between browsers in real time, so five to twenty people and their AI assistants work on one report at once and see each other's cursors. People sign in, get a role (owner, editor, reviewer, viewer) and each AI assistant gets its own capabilities. Every edit, proposal and decision lands in an audit log. Someone who drops offline reconnects without losing work, with conflicts shown side by side. Teams back up and restore a workspace with one command, and Word memos and PowerPoint decks also come in, not only go out.

- Five to twenty people edit the same workspace at once in the browser and see each other's presence and edits within a second.
- A person who goes offline and reconnects keeps their work, and any collision is shown side by side for a person to resolve.
- Owners give people roles and give each AI assistant a capability set, enforced by the server on every operation.
- Every edit, proposal and decision is written to an append-only audit log that a reviewer can filter and export.
- Workspaces live in Postgres with versioned migrations, and back up and restore with one command, proved by a restore drill in CI.
- Word memos and PowerPoint decks import with their text, tables and charts, with diagnostics for anything left behind.

### Q3 · Jun–Aug 2027: A real monthly board pack or finance close runs end to end

Folio Commons becomes ready for real recurring reporting. The formula engine covers the 300+ Excel functions that reports actually use, including lookups, dates and financial functions, and recalculates a hundred-thousand-cell model in under a twentieth of a second. Report templates turn last month's pack into this month's draft, and an AI assistant fills it as proposals for the team to review. Approvals become signed and verifiable, so anyone can check who approved each published number. The public compatibility score covers the features found in real board packs, and accessibility is checked against WCAG 2.2 AA on every change.

- The engine supports the 300+ Excel functions found in a public corpus of real report workbooks, each checked against shared fixtures.
- A hundred-thousand-cell model recalculates after a one-cell edit in under 50 ms on a mid-range laptop, measured in CI.
- A report template rolls last month's pack forward, and an AI assistant drafts the new period's numbers and sentences as proposals.
- Each approval is signed, and anyone with the file can verify who approved every published number and when.
- The compatibility scoreboard covers the features of at least 50 real anonymised board-pack workbooks, decks and memos.
- Every view meets WCAG 2.2 AA, checked automatically, and is tested with screen-reader users before the release.

### Q4 · Sep–Nov 2027: Version 1.0: install in one command, connect live data, trust the format

Folio Commons reaches 1.0, the self-hosted platform. Teams install it with one command or a Helm chart, sign in with their company account through OIDC, and connect live data from Postgres, CSV feeds or a REST API without losing the trail from published sentence back to source row. Scheduled report runs refresh the data, let an AI assistant draft the update and flag any published number that drifted from its source. The .folio v1 format is frozen with a public specification, a conformance suite and a promise that later versions keep reading it. A plugin API lets the community add functions, connectors and views.

- Install with one command (container image or Helm chart) and upgrade between versions with automatic, tested migrations.
- Sign in with a company account through OIDC, with roles mapped from the identity provider.
- Connect Postgres, CSV feeds and REST sources with provenance kept from each published sentence back to the source row.
- Scheduled runs refresh data, draft the update as proposals and flag every published number that no longer matches its source.
- The .folio v1 format is frozen, with a public specification, a conformance suite and a compatibility promise for later versions.
- A documented plugin API lets contributors add functions, data connectors and views without forking the project.

## In 3 years

By the end of 2029, Folio Commons is the open standard for living reports. Other tools read and write the open .folio format, so a report is no longer trapped in one product. AI assistants from any vendor work on the same documents through one permission-checked interface, and every edit they make is visible and reversible. Teams that publish recurring reports, from finance packs to grant reports and public statistics, generate them from source data and check them before anyone reads them: a published number that no longer matches its source is flagged, not printed. Auditors verify a report by following its trail instead of re-checking samples. It works offline and syncs when people reconnect.

- At least three independent tools read and write .folio packages, verified by a public conformance test suite.
- A published number that no longer matches its source is flagged before release, with the exact cells and sentences involved.
- Auditors and reviewers verify a report by following its signed approval trail instead of re-checking samples by hand.
- Teams work offline on a laptop or plane and reconnect without losing anyone's work, with conflicts shown side by side.
- Excel, Word and PowerPoint files used in real reporting round-trip with a published compatibility score above 95% of report features.
- Hundreds of organisations run Folio Commons self-hosted, supported by a contributor community across several countries and sectors.

## In 5 years

By 2031, copying numbers between files by hand is over for every team that adopts Folio Commons. Every figure in a published report links back to the data it came from and to the people and AI assistants who approved it, so readers, from a board member to a citizen reading public statistics, can check a claim themselves. A community-maintained commons of report templates, data connectors and Office compatibility tests improves in the open. Public institutions, non-profits and companies that must keep data at home run it on their own infrastructure, and no organisation has to choose between AI help and knowing exactly what changed.

- Readers of a published report can click any figure and see its source data, its formula chain and who approved it, without an account or special software.
- The open .folio format is an independent, versioned specification that other spreadsheet, document and BI tools read and write.
- Statistics offices, auditors, non-profits and regulated companies run Folio Commons on their own infrastructure for reports they are legally accountable for.
- A public commons of report templates, data connectors and Office compatibility tests is maintained by its users, not by one company.
- AI assistants from any vendor draft whole recurring reports as reviewable proposals, and every accepted change remains reversible and attributable.
- Teams that move a recurring report into Folio Commons spend at least 80% less time on manual copy, paste and cross-checking than before.

## The quarter's waves and quests

Each wave lasts two weeks. These six waves are the repository's plan ([tanduna/quarter-plan.json](tanduna/quarter-plan.json)). All 44 quests are published on [Tanduna](https://tanduna.com/projects/folio-commons): FC-Q01, FC-Q02, FC-Q03 and FC-Q09 in an earlier two-wave plan, the other 40 in the consolidated plan that replaced the six-wave plan of 55 smaller quests on 2026-12-09. A quest can start once the quests in its After column are merged. Size is the changed-line budget: S 400, M 800, L 1600 (FC-Q08 and FC-Q16 carry 2000); a pull request over its budget explains why in a Size justification section.

### Wave 1 · Dec 8–21: Formulas calculate (2026-12-08 to 2026-12-21)

Everyone builds against the same agreed examples, a sheet's formulas calculate and explain their errors, memos show live formatted numbers, and any number can be traced back to its sources.

| Quest | Size | After |
|---|---|---|
| FC-Q01 Author canonical formula and error-case compatibility fixtures | S | ready |
| FC-Q02 Author concurrent human-and-agent conflict resolution fixtures | S | ready |
| FC-Q03 Define JSON Schema for the .folio.json open package format | S | ready |
| FC-Q09 Create the Office (.xlsx, .docx, .pptx) compatibility matrix and minimal sample fixtures | S | FC-Q03 |
| FC-Q05 Type a formula and get the right answer, or an error that says what went wrong | L | ready |
| FC-Q20 Read a memo whose numbers are live and formatted like a finished report | M | ready |
| FC-Q22 Trace any number back to its sources and explain it in plain words | M | ready |
| FC-Q23 Let edits change memo text without breaking linked numbers | S | ready |

### Wave 2 · Dec 22–Jan 4: Memos and slides follow the numbers (2026-12-22 to 2027-01-04)

Change one cell and every linked sentence and chart updates, with each number traceable to its source in plain words.

| Quest | Size | After |
|---|---|---|
| FC-Q06 Project slide charts from live sheet data | S | FC-Q16, FC-Q20 |
| FC-Q14 Use the everyday spreadsheet functions: SUM, AVERAGE, IF, ROUND, IFERROR and text | M | FC-Q05 |
| FC-Q16 Change a cell and every formula that depends on it updates at once, and only those | L | FC-Q05, FC-Q14, FC-Q01 |
| FC-Q21 Show what changed after an edit, across memos and slides | S | FC-Q16, FC-Q20, FC-Q06 |
| FC-Q51 Keep formulas and memo links pointing at the right cells when rows or columns move | M | FC-Q16 |
| FC-Q67 Look up values and work with dates: XLOOKUP, VLOOKUP, SUMIF and date functions | M | FC-Q14 |

### Wave 3 · Jan 5–18: Agents propose, people decide (2027-01-05 to 2027-01-18)

An agent's edits arrive as a proposal a person can preview, read in plain words and accept or reject item by item, within the limits the team set.

| Quest | Size | After |
|---|---|---|
| FC-Q07 Accept or reject each agent edit on its own, with a permanent record of who decided | M | FC-Q16, FC-Q27 |
| FC-Q25 See what an agent's proposal would change, in plain words, before you accept anything | L | FC-Q21, FC-Q27 |
| FC-Q26 Detect stale agent proposals and bring them up to date | S | FC-Q07 |
| FC-Q27 Agents can only propose well-formed edits inside the part of the workspace you allowed | M | FC-Q05, FC-Q23 |

### Wave 4 · Jan 19–Feb 1: Undo and save are safe (2027-01-19 to 2027-02-01)

Undo never erases a teammate's work, a workspace saves to one open file that reopens exactly, and Excel formulas and Word memos come in.

| Quest | Size | After |
|---|---|---|
| FC-Q08 Undo your own change without ever erasing a teammate's work | L | FC-Q23, FC-Q07, FC-Q02, FC-Q26 |
| FC-Q32 Save a workspace to one open .folio.json file and reopen it exactly as it was | L | FC-Q03, FC-Q07, FC-Q08 |
| FC-Q37 Open an Excel workbook in Folio Commons with its values and formulas | L | FC-Q16 |
| FC-Q39 List unsupported Office features before converting a file | S | FC-Q09, FC-Q37 |
| FC-Q54 Import a Word memo's text and say what was left behind | M | FC-Q32, FC-Q37, FC-Q39 |

### Wave 5 · Feb 2–15: Office files and agents plug in (2027-02-02 to 2027-02-15)

Workbooks, memos and slides go back out to Excel, Word and PowerPoint, a team serves its workspace locally, and agents connect through MCP.

| Quest | Size | After |
|---|---|---|
| FC-Q10 Connect Claude, Codex or any MCP agent to your workspace with read and propose tools | L | FC-Q22, FC-Q27, FC-Q07 |
| FC-Q40 Send your sheets back to Excel, with a public scoreboard of what survives the trip | L | FC-Q37, FC-Q39 |
| FC-Q42 Run Folio Commons on your own machine and review agent proposals through its API | L | FC-Q32, FC-Q27, FC-Q25, FC-Q26, FC-Q08 |
| FC-Q49 Ship a sample quarterly report people can try in five minutes | S | FC-Q32, FC-Q42 |
| FC-Q55 Export a memo to Word with its numbers as they stand | M | FC-Q20, FC-Q54 |
| FC-Q56 Export a slide to PowerPoint with a chart people can still edit | M | FC-Q06, FC-Q37, FC-Q40 |
| FC-Q63 Import a PowerPoint deck and keep its charts connected to their data | L | FC-Q37, FC-Q39, FC-Q06 |
| FC-Q65 Run Folio Commons on your own server with one container command, with backup and restore | M | FC-Q42, FC-Q32 |
| FC-Q66 Watch a reference agent draft the quarterly commentary as proposals you review | M | FC-Q10, FC-Q49 |
| FC-Q70 Bring in a real Excel workbook with every sheet, its number formats and named ranges | M | FC-Q37, FC-Q20, FC-Q22 |

### Wave 6 · Feb 16–Mar 1: Open it in the browser (2027-02-16 to 2027-03-01)

A small team runs Folio Commons on its own machine and does the whole edit, review, undo, import and save loop in a browser, keyboard included.

| Quest | Size | After |
|---|---|---|
| FC-Q11 Edit the same workspace with a teammate at the same time and see each other live | L | FC-Q44, FC-Q08 |
| FC-Q12 Prove the whole journey works in a real browser, keyboard and screen reader included | L | FC-Q44, FC-Q46, FC-Q47, FC-Q49 |
| FC-Q44 Open the sheet, memo and slide side by side in a browser and watch them update as you edit | L | FC-Q42, FC-Q20, FC-Q06, FC-Q21 |
| FC-Q46 Review agent edits and undo from the browser without overwriting a teammate | L | FC-Q44, FC-Q42 |
| FC-Q47 Click a number in a memo to see where it came from | S | FC-Q44, FC-Q22 |
| FC-Q59 Open, import, save and download files from the browser | L | FC-Q44, FC-Q32, FC-Q37, FC-Q39 |
| FC-Q61 Write and edit the memo in the browser while its numbers stay live | M | FC-Q23, FC-Q44 |
| FC-Q62 Lay out slides in the browser: move text and charts, pick the chart type and data | M | FC-Q06, FC-Q44 |
| FC-Q64 Sign in and give teammates and agents their own roles on your server | L | FC-Q42, FC-Q27 |
| FC-Q68 Export the finished report, memo and slides, as one PDF to send around | M | FC-Q20, FC-Q06, FC-Q42 |
| FC-Q69 Browse earlier versions of the report and restore one safely | L | FC-Q08, FC-Q32, FC-Q44 |

## Decisions behind this roadmap

Owner decisions recorded on 2026-12-08: the 12-month north star (`2026-12-08-folio-commons-folio-commons-north-star-110f06`), first users (`2026-12-08-folio-commons-folio-commons-first-users-2e99d9`), the `v0.1` proof target (`2026-12-08-folio-commons-folio-commons-first-release-4305e1`), scope (`2026-12-08-folio-commons-folio-commons-out-of-scope-5bbe02`), ambition (`2026-12-08-folio-commons-folio-commons-ambition-directi-5cbe83`) and roadmap depth (`2026-12-08-tanduna-tanduna-oss-roadmap-depth-1ce3a8`, `2026-12-08-tanduna-tanduna-oss-publish-quarter-3dc6f5`).
