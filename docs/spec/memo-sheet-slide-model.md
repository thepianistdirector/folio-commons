# Memo-Sheet-Slide Unified Document Graph Specification (v1)

This specification defines the minimal typed data model, bidirectional provenance rules, and proposal-vs-accepted state boundaries for Folio Commons (`M1 / W1-T1`).

## 1. Document Entities

A `FolioDocument` is an immutable versioned snapshot containing:

- **Metadata:** `id`, `title`, `revision` (monotonic integer), `license` (default `AGPL-3.0`).
- **Sheets (`Record<SheetId, Sheet>`):** Each sheet contains keyed `Cell` records (`A1` uppercase coordinates). A cell has `kind: "literal" | "formula"`, `raw` source text, evaluated `value` (`number | string | boolean | null`), and optional typed `error` (`#CYCLE!`, `#REF!`, `#UNSUPPORTED!`, `#DIV/0!`, `#PARSE!`).
- **Memos (`Record<MemoId, Memo>`):** Ordered `MemoParagraph` blocks composed of typed `MemoSegment` items: either plain `text` or a live `cell_ref` pointing to `{ sheetId, coord }`.
- **Slides (`Record<SlideId, Slide>`):** Each slide contains `SlideChart` items (whose `series` list explicit `sourceCells: CellRef[]`) and `SlideTextBlock` items (using the same `MemoSegment` text/`cell_ref` union).
- **Pending Proposals (`ChangeProposal[]`):** Queued batches of typed operations proposed by actors (especially AI agents). Proposals live strictly outside accepted sheets, memos, and slides until a human explicitly accepts individual operations.

## 2. Typed Operations & Permission Boundary

Every mutation is expressed as a `TypedOperation`:

- `set_cell`: update a cell's `kind`, `raw`, and `value` on a declared `{ sheetId, coord }`.
- `update_slide_presentation`: change a slide chart's title or type without mutating any sheet cell.

Planned, not yet implemented: `update_memo_text` (replace a memo text segment without altering sibling `cell_ref` bindings) lands with the proposal review work in T5.

**Invariants (Accepted vs. Proposed Isolation):**
1. Actors with `role: "agent"` **cannot** call direct mutation functions (`applyHumanOperation`). Attempting to do so throws `PermissionError` (`AGENT_DIRECT_MUTATION_FORBIDDEN`) and leaves accepted state unchanged.
2. `submitProposal` appends a `ChangeProposal` whose items start in `status: "pending"`. Submitting a proposal never alters `doc.sheets`, `doc.memos`, `doc.slides`, or `doc.revision`. Proposal ids are unique per document; reusing one throws.
3. A direct operation whose `baseRevision` differs from `doc.revision` throws `StaleRevisionError` (`STALE_BASE_REVISION`) instead of silently overwriting newer accepted state. Rebasing and conflict surfacing arrive in T6.
4. All functions return a new document; the input document is never mutated.

## 3. Bidirectional Provenance

- **Forward (`traceForward(doc, sourceCell)`):** Expands formula references (single cells `B2`, cross-sheet `Sheet1!B2`, and rectangular ranges `B2:B4`), traverses transitive formula dependents while detecting cycles, and collects every linked memo `cell_ref`, slide chart series, and slide text `cell_ref`.
- **Backward (`traceBackward(doc, target)`):** Resolves a formula cell, memo `cell_ref`, slide chart series, or slide text `cell_ref` back to its root literal source cells, reporting missing/stale cells (`missingTargets`) and formula cycles (`cycles`) explicitly without inventing fallback values.
