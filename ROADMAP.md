# Folio Commons — 12-Month Vision & Roadmap

> **Current status:** Launch-ready repository with agreed product vision, quarterly roadmap, contributor quests, and CI checks. Core TypeScript implementation starts with Q1 / M1 (planned; see [PROGRESS.md](PROGRESS.md) for verified merged state).

## Why Folio Commons Exists — What Changes for Users

Every team today runs critical decisions on a broken three-way split: numbers live in Excel/Sheets, narrative lives in Word/Docs, and executive visuals live in PowerPoint/Slides. Analysts burn hours every week copy-pasting numbers across files, screenshotting charts, and praying nothing drifted. When an AI assistant tries to help, it rewrites an entire document as an opaque blob—hallucinating figures, breaking formulas, and erasing auditability.

**Folio Commons ends the copy-paste office suite.**

In 12 months (by December 2027), any technical, finance, product, or operations team will be able to self-host Folio Commons on their own infrastructure (`docker compose up`) and replace disconnected spreadsheets, docs, and decks with **one live, real-time collaborative workspace where every number, paragraph, and chart is wired into a single verifiable graph—and AI agents work inside the suite like audited junior analysts, never black-box file overwriters**:

1. **Drop in real, messy `.xlsx`, `.docx`, and `.pptx` files**—multi-sheet models, formulas, styled memos, and board decks—and convert them into a live connected Folio workspace with explicit pre-conversion diagnostics and zero silent data loss.
2. **Edit live together in the browser (real-time multi-user collaboration)** across spreadsheet grids, rich memos, and slide canvases. Change one assumption cell in a sheet, and every dependent sentence in every memo and every series on every slide updates instantaneously—with one-click provenance tracing back to the exact formula chain.
3. **Collaborate safely with AI agents over MCP and typed operations.** Ask an agent to update a variance memo and board deck with fresh actuals; every agent edit arrives as an inspectable, permission-checked **change proposal** showing exact cell deltas, impacted claims, and moved charts. Humans accept or reject each edit independently, and multi-actor undo never erases a teammate's parallel work.
4. **Export cleanly back to `.xlsx`, `.docx`, `.pptx`, PDF, or open `.folio` packages** for boards, customers, and regulators who still live in Microsoft Office—while keeping full AGPL-3.0 ownership and zero confidential data on third-party clouds.

## What Must Be True to Hit This in 12 Months

This vision is deliberately aggressive. Reaching it requires solving four genuinely hard engineering problems in the open:

1. **Unified live cross-artifact calculation at scale:** One deterministic formula and provenance graph scaling to 100k+ cells with sub-50ms incremental recalculation across linked sheets, memos, and slides.
2. **Composable CRDT + typed agent proposal semantics:** Concurrent human keystrokes, multi-actor selective undo, and multi-operation agent proposals must compose cleanly without silent overwrites or stale-reference corruption.
3. **Industrial-grade OOXML (`.xlsx`/`.docx`/`.pptx`) fidelity:** Not toy CSV export—real multi-sheet workbooks, formula translation, styles, tables, and editable native charts measured by an automated public compatibility benchmark (targeting >90% coverage of real-world business reporting features by Q4) with explicit diagnostics for every unsupported feature.
4. **Zero-friction self-hosting with real governance:** Single-command deployment (`docker compose`), RBAC, per-agent capability scopes, immutable approval audit logs, and verified backup/restore—with hosted multi-tenant SaaS explicitly out of scope.

Recorded owner decisions: `2026-12-08-folio-commons-folio-commons-north-star-110f06`, `2026-12-08-folio-commons-folio-commons-first-users-2e99d9`, `2026-12-08-folio-commons-folio-commons-first-release-4305e1`, `2026-12-08-folio-commons-folio-commons-out-of-scope-5bbe02`, `2026-12-08-folio-commons-folio-commons-ambition-directi-5cbe83`.

---

## Full 12-Month Quarterly Arc (Dec 2026 – Dec 2027)

Each milestone advances only when its observable outcomes are proven with reproducible tests and merged PRs.

### Q1 (Dec 2026 – Mar 2027) — `v0.1` "The Living Report Core" (M1–M2 + M3/M4 Foundations)

**What ships:**
- **M1 — Shared Document Graph & Fixtures:** Formal memo-sheet-slide graph specification, TypeScript core (`packages/core`), canonical formula/conflict/open-package JSON fixtures (`fixtures/`), and versioned `.folio.json` JSON Schema (`schemas/`).
- **M2 — Deterministic Formula, Memo & Slide Engine:** Bounded deterministic formula parser and evaluator (`SUM`, `AVG`, `MIN`, `MAX`, arithmetic, cell/range refs), explicit typed errors (`#CYCLE!`, `#REF!`, `#UNSUPPORTED!`), bidirectional cell ↔ memo ↔ slide provenance tracer, and linked slide chart projection isolated from source data mutations.
- **M3 Core — Agent Proposals & Multi-Actor Undo:** Typed change proposal queue with per-operation accept/reject, strict agent permission boundaries (agents cannot mutate accepted state directly), selective multi-actor undo, and concurrent conflict surfacing.
- **M4 Core — Open Package & Initial OOXML Bridge:** Reopenable `.folio.json` package round-trip, complex Office (`.xlsx`/`.docx`/`.pptx`) compatibility matrix, initial `.xlsx` round-trip bridge with unsupported-feature diagnostics, and the first runnable self-hosted web vertical slice (`packages/server` + `packages/web`).

**What a user can do at the end of Q1:**
Launch Folio Commons locally, open one linked Sheet + Memo + Slide workspace, edit a source cell and watch linked memo values and slide charts update with full provenance tracing, review an AI agent's proposed edits and accept/reject each independently, safely undo without wiping a collaborator's unrelated work, export/reopen a `.folio.json` package, and import/export bounded `.xlsx` source sheets with honest diagnostics.

### Q2 (Apr 2027 – Jun 2027) — `v0.3` "Real-Time Team Workspace & MCP Agent Runtime" (M3–M4 Full)

**What ships:**
- **Real-Time Multi-User Sync:** Production CRDT/OT room server over WebSockets with Postgres-backed persistence, live cursors/presence, and explicit reconnect conflict resolution UI.
- **Interactive Web Editors:** Virtualized spreadsheet grid with 50+ functions (`IF`, `ROUND`, `INDEX/MATCH`, `XLOOKUP`, `SUMIFS`, `COUNTIFS`), rich memo editor with live inline value pills and provenance popovers, and interactive slide canvas with live data-bound charts and tables.
- **Folio MCP Server & Agent SDK (`packages/mcp-server`):** Standard MCP tools and TypeScript/Python SDK letting Claude, Codex, and custom in-house agents inspect provenance graphs and submit scoped, reviewable change proposals.
- **Multi-Format OOXML Expansion:** Multi-sheet `.xlsx` formula & style round-trip, styled `.docx` memo import/export with linked field markers, and `.pptx` slide text + chart import/export.

**What a user can do at the end of Q2:**
Self-host Folio Commons for a 5–20 person analyst/engineering team; edit reports together live in the browser; point MCP-capable AI agents at a workspace to draft recurring updates as structured proposal threads; and import/export real `.xlsx`, `.docx`, and `.pptx` reporting packs with clear compatibility reports.

### Q3 (Jul 2027 – Sep 2027) — `v0.6` "Complex Office Fidelity, Accessibility & Governance" (M5)

**What ships:**
- **Complex Office Fidelity & Public Benchmark:** 100+ spreadsheet functions, named ranges, conditional formatting, multi-series charts, `.docx` tables/headers/styles, `.pptx` slide masters & editable native charts, and an automated OOXML benchmark harness publishing exact fidelity scores on every release.
- **WCAG 2.1 AA Accessibility:** Full keyboard-only editing, proposal review, and export flow; screen-reader ARIA semantics; 200% zoom legibility; and non-color diff/error indicators verified by automated Playwright + axe tests.
- **Team Governance & Recovery:** Workspace RBAC (viewer, editor, reviewer, scoped-agent roles), immutable cryptographic approval audit log, encrypted backups with verified point-in-time restoration, and PDF/HTML publication exports carrying embedded provenance manifests.

**What a user can do at the end of Q3:**
Move an entire monthly board pack, finance close, or engineering QBR out of disconnected Office files into self-hosted Folio Commons—accessible without a mouse, protected by strict human-approval audit trails, and interoperable with external Microsoft Office stakeholders.

### Q4 (Oct 2027 – Dec 2027) — `v1.0` "The Self-Hosted AI-Native Office Platform" (M6)

**What ships:**
- **100k-Cell Incremental Engine:** High-throughput dependency scheduler hitting <50ms interactive updates on real corporate models.
- **Sandboxed Extension & Data Connector SDK:** Public contracts for custom chart renderers, read-only SQL/CSV/API data connectors preserving cell provenance, and custom agent workflows—where faulty extensions can be disabled without losing editable content.
- **Real-World Team Pilots & Production Packaging:** Published anonymized pilot studies from working technical/finance teams measuring effort, compatibility, and trust; one-command `docker compose` + Helm + SSO/OIDC deployment; and stable `v1.0` `.folio` open format and OOXML compatibility guarantees.

**What a user can do at the end of Q4:**
Run a complete, open-source, AGPL-3.0 replacement for disconnected office suites—where humans and AI agents collaborate in real time on one verifiable document graph, complex `.xlsx`/`.docx`/`.pptx` files move cleanly in and out, and no executive claim ever drifts from its source data again.

---

## Contributing to the Roadmap

Small, well-scoped contributor quests laddering directly into Q1–Q4 live in [tanduna/quests.json](tanduna/quests.json) and [GitHub issues labeled `quest`](https://github.com/thepianistdirector/folio-commons/issues?q=is%3Aissue+is%3Aopen+label%3Aquest). See [PROGRESS.md](PROGRESS.md) for current verified status and [TASKS.md](TASKS.md) for the archived founding contracts.
