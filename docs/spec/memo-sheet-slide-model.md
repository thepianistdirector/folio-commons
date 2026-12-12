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

- **References (`parseFormulaReferences(formula, sheetId)`):** Reads single cells (`B2`, `$B$2`), cross-sheet cells (`Sheet2!B2`, `'Q4 Plan'!B2` with `''` for a quote inside the name), and rectangular ranges (`B2:B4`) without expanding ranges. Sheet names with characters other than letters, digits, `_` and `.` must be quoted. Double-quoted string literals and function names are ignored, in one lexical pass that also respects quoted sheet names. Tokens outside the grid (columns past `XFD`, rows past 1048576, row 0) are returned as `invalid`.
- **Forward (`traceForward(doc, sourceCell)`):** Finds every formula that reads the source (exact references, or ranges that contain it), traverses transitive dependents while detecting cycles, and collects every linked memo `cell_ref`, slide chart series, and slide text `cell_ref`.
- **Backward (`traceBackward(doc, target)`):** Resolves a formula cell, memo `cell_ref`, slide chart series, or slide text `cell_ref` back to its root literal source cells. A single-cell reference to an absent cell on an existing sheet is reported in `missingTargets`; a range reads only the cells that exist. Out-of-grid tokens and any reference to a missing sheet are reported in `unresolvedReferences`, and cycles in `cycles`, without inventing fallback values.
- Both traversals are iterative, so long dependency chains cannot overflow the call stack.

## 4. Single expressions

`parseFormula(raw, defaultSheetId)` reads an initial equals sign, numbers (including scientific notation), double-quoted text (double a quote to escape it), TRUE/FALSE, cell addresses, rectangular ranges, calls with comma-separated arguments and parentheses. Unqualified cells use the supplied sheet ID, which defaults to an empty string. The second range endpoint inherits the first sheet. Addresses keep absolute row and column flags.

From tightest to loosest, prefix signs bind before powers, then multiplication and division, addition and subtraction, text joining with `&`, then comparisons. Binary operators group left. Thus `=-A1^2` squares the negated value. Malformed or excessively complex input yields `#PARSE!` with a zero-based UTF-16 offset including the initial equals sign. Limits are 1,024 tokens and 128 nested expression levels.

`evaluate(tree, lookup)` reads scalar values. With B2 equal to 14, `=B2*2+8` gives 36. A blank is zero in arithmetic or empty in joins. Text comparison ignores case. Both lookup and evaluation use `{ error: code }` for failures. A literal string such as `"#REF!"` stays text through references. Only decimal text converts to a number. Empty text and hexadecimal strings yield `#VALUE!`. Joining numbers uses 15 significant digits. Division by zero returns `#DIV/0!`. Calls, standalone ranges and non-finite results return `#UNSUPPORTED!`. Recalculating a whole sheet and implementing functions are separate steps.
