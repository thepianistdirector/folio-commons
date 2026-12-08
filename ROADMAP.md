# Folio Commons Roadmap

> **Current status:** Launch-ready repository with agreed product direction, contributor workflow, and execution roadmap. Core TypeScript implementation is starting from Milestone M1 (see [PROGRESS.md](PROGRESS.md) for verified merged work).

## 12-Month North Star

Build a **self-hosted collaborative web application with multi-user real-time editing for teams**, where spreadsheets, memos, and slides share a single structured document graph and both humans and AI agents edit through typed, inspectable, permission-checked operations (`owner: 2026-12-08-folio-commons-folio-commons-north-star-110f06`).

- **Primary users & contributors:** Technical teams and analysts producing recurring AI-assisted reports, and developers building document-editing agents (`owner: 2026-12-08-folio-commons-folio-commons-first-users-2e99d9`).
- **First release (`v0.1`) proof target:** One real vertical slice combining one source spreadsheet, one linked memo, and one linked slide — where an agent submits typed change proposals that a human can selectively accept or reject, edits can be undone safely, and the workspace exports and reopens without losing links (`owner: 2026-12-08-folio-commons-folio-commons-first-release-4305e1`).
- **Explicitly out of scope:** Hosted multi-tenant cloud real-time collaboration operated by us. **In scope from the start:** complex Office file import/export (`.xlsx`, `.docx`, `.pptx`) backed by compatibility fixtures and explicit diagnostics, plus self-hosted real-time collaboration (`owner: 2026-12-08-folio-commons-folio-commons-out-of-scope-5bbe02`).

Milestones advance only when their observable outcomes are proven with reproducible tests and merged PRs.

---

## M1 — Shared Document Graph & Compatibility Fixtures (W1)

**Observable outcomes:**
- Formal specification and TypeScript model (`packages/core`) representing source cells, formulas, memo paragraphs, reference spans, slide charts, typed edit operations, and separate proposed vs. accepted state.
- Any single source cell value can be traced programmatically to every dependent cell, memo span, and slide series.
- Versioned fixture suite (`fixtures/`) covering valid formulas, cycles, stale links, concurrent human/agent conflicts, and initial Office compatibility cases with expected diagnostics.

## M2 — Connected Sheet, Memo & Slide Engine (W2)

**Observable outcomes:**
- Bounded deterministic formula evaluator (`SUM`, `AVG`, `MIN`, `MAX`, arithmetic, cell/range references) that updates declared memo dependents without touching unrelated blocks.
- Cycles, stale references, and unsupported formulas surface as explicit typed errors rather than invented values.
- Linked slide view model traces rendered chart series back to source cells, and presentation edits never mutate underlying source values.

## M3 — Reviewable Agent Proposals, Permissions & Multi-Actor Recovery (W3)

**Observable outcomes:**
- Typed proposal API enabling agents to propose structured batches without bypassing document permissions or writing directly to accepted state.
- Humans can accept one proposed edit and reject another independently while preserving unaffected content.
- Multi-actor operation history supports selective undo without erasing unrelated collaborator edits, and reconnect surfaces incompatible edits explicitly.

## M4 — Open Package Format & Complex Office OOXML Bridge (W4)

**Observable outcomes:**
- Versioned open package format (`.folio.json`) exports structure, links, provenance, and revision metadata and reopens cleanly in a fresh workspace with intact links.
- Real `.xlsx`, `.docx`, and `.pptx` OOXML bridge (`packages/office-bridge`) progressively expands complex Office import/export support, backed by round-trip fixtures and explicit pre-conversion diagnostics for any unsupported feature.

## M5 — Self-Hosted Collaborative Web Workspace & Accessibility (W5)

**Observable outcomes:**
- Self-hosted web workspace (`packages/web` + `packages/server`) delivering real-time multi-user editing, live Sheet → Memo → Slide updates, an agent proposal review drawer, team access control, and backup/restore.
- Full keyboard navigation, screen-reader semantics, zoom support, and non-color change indicators verified on the edit-review-export flow.

## M6 — Open Office Ecosystem & Real-World Team Pilots (W6)

**Observable outcomes:**
- Documented extension contracts for templates, renderers, and scoped MCP/agent clients where faulty extensions can be disabled without data loss.
- Pilot reports from real technical/analyst teams published with anonymized compatibility, trust, and effort measurements.

---

See [TASKS.md](TASKS.md) and [project-plan.json](project-plan.json) for the founding wave contracts, and [PROGRESS.md](PROGRESS.md) for current merged progress.
