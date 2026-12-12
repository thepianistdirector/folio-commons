import type {
  BackwardTarget,
  BackwardTrace,
  CellRef,
  FolioDocument,
  FormulaReference,
  ForwardMemoRef,
  ForwardSlideChartRef,
  ForwardSlideTextRef,
  ForwardTrace,
  UnresolvedReference,
} from "./types.js";

/** Spreadsheet grid limits (same as OOXML): columns A..XFD, rows 1..1048576. */
const MAX_COLUMN = 16_384;
const MAX_ROW = 1_048_576;

/**
 * Reads an own property of an id-keyed record. Document records are plain objects, so a bare
 * `record[id]` would return inherited members for ids such as "constructor" or "__proto__".
 */
export function getOwn<T>(record: Record<string, T>, id: string): T | undefined {
  return Object.hasOwn(record, id) ? record[id] : undefined;
}

export function cellKey(ref: CellRef): string {
  return `${ref.sheetId}!${ref.coord.toUpperCase()}`;
}

export function normalizeRef(ref: CellRef): CellRef {
  return { sheetId: ref.sheetId, coord: ref.coord.toUpperCase() };
}

function colToIndex(col: string): number {
  let idx = 0;
  for (const ch of col.toUpperCase()) {
    idx = idx * 26 + (ch.charCodeAt(0) - 64);
  }
  return idx;
}

function canonical(coord: string): string {
  return coord.replace(/\$/g, "").toUpperCase().replace(/^([A-Z]+)0+/, "$1");
}

/** Parses an A1 coordinate inside the grid limits; anything else returns null. */
function parseCoord(coord: string): { col: number; row: number } | null {
  const m = /^\$?([A-Za-z]{1,3})\$?([0-9]{1,7})$/.exec(coord);
  if (!m) return null;
  const col = colToIndex(m[1]!);
  const row = Number(m[2]!);
  if (col < 1 || col > MAX_COLUMN || row < 1 || row > MAX_ROW) return null;
  return { col, row };
}

interface Bounds {
  sheetId: string;
  minCol: number;
  maxCol: number;
  minRow: number;
  maxRow: number;
}

// Sheet prefix: 'quoted name'! (with '' as an escaped quote) or a bare identifier!.
const SHEET = String.raw`(?:'((?:[^']|'')+)'|([A-Za-z_][A-Za-z0-9_.]*))!`;
const CELL = String.raw`(\$?[A-Za-z]+\$?[0-9]+)`;
const COLUMN = String.raw`(\$?[A-Za-z]+)`;
const ROW = String.raw`(\$?[0-9]+)`;
const NAME = String.raw`([A-Za-z_][A-Za-z0-9_.]*)`;
const range = (endpoint: string) => String.raw`${endpoint}\s*:\s*(?:${SHEET})?${endpoint}`;
const REFERENCE_TOKEN = new RegExp(
  String.raw`(?<![A-Za-z0-9_.'$!])(?:${SHEET})?(?:${CELL}(?:\s*:\s*(?:${SHEET})?${CELL})?|${range(COLUMN)}|${range(ROW)}|${NAME})(?![A-Za-z0-9_.!]|\s*\()`,
  "g",
);

/**
 * Replaces double-quoted string literals with spaces in one left-to-right pass that also skips
 * single-quoted sheet names, so quotes inside one never confuse the other ('Q4 "Actual"'!B2, "It's").
 */
function blankStringLiterals(body: string): string {
  let out = "";
  let i = 0;
  while (i < body.length) {
    const quote = body[i];
    if (quote === "#") {
      const literal = /^#(?:N\/A|DIV\/0!|REF!|VALUE!|NAME\?|NUM!|NULL!|CYCLE!|PARSE!|UNSUPPORTED!)/i.exec(body.slice(i));
      if (literal) {
        out += " ".repeat(literal[0].length);
        i += literal[0].length;
        continue;
      }
    }
    if (quote !== "'" && quote !== '"') {
      out += quote;
      i++;
      continue;
    }
    let j = i + 1;
    while (j < body.length) {
      if (body[j] === quote) {
        if (body[j + 1] === quote) {
          j += 2;
          continue;
        }
        break;
      }
      j++;
    }
    const end = Math.min(j + 1, body.length);
    out += quote === "'" ? body.slice(i, end) : " ".repeat(end - i);
    i = end;
  }
  return out;
}

export interface ParsedFormulaReferences {
  references: FormulaReference[];
  /** Reference-shaped tokens outside the grid (e.g. `A0`, `A9999999`), kept so callers can report them. */
  invalid: string[];
  unresolvedNames: string[];
}

/**
 * Parses the cell and range references of a formula without expanding ranges.
 * Supports `B2`, `$B$2`, `Sheet2!B2`, `'Q4 Plan'!B2`, and ranges `B2:B4`.
 * Ignores string literals and function names such as `LOG10(...)`.
 * Sheet names containing characters other than letters, digits, `_` and `.` must be quoted.
 */
export function parseFormulaReferences(
  formula: string, defaultSheetId: string, names: Record<string, FormulaReference> = {},
): ParsedFormulaReferences {
  const unresolvedNames: string[] = [];
  if (!formula.startsWith("=")) return { references: [], invalid: [], unresolvedNames };
  const body = blankStringLiterals(formula.slice(1));
  const references: FormulaReference[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();

  for (const match of body.matchAll(REFERENCE_TOKEN)) {
    const [, quoted, bare, cell, cellSheet, cellBare, endCell, column, colSheet, colBare, endColumn,
      row, rowSheet, rowBare, endRow, name] = match;
    let sheetId = quoted?.replace(/''/g, "'") ?? bare ?? defaultSheetId;
    const endSheet = (cellSheet ?? colSheet ?? rowSheet)?.replace(/''/g, "'") ?? cellBare ?? colBare ?? rowBare;
    if (endSheet !== undefined && endSheet !== sheetId) {
      invalid.push(match[0]);
      continue;
    }
    let first = cell!;
    let last = endCell ?? first;
    if (column) {
      first = column + "1";
      last = endColumn + String(MAX_ROW);
    } else if (row) {
      first = "A" + row;
      last = "XFD" + endRow;
    } else if (name) {
      // Names have document scope only. Never drop an explicit sheet qualifier.
      if (quoted !== undefined || bare !== undefined) {
        unresolvedNames.push(match[0]);
        continue;
      }
      if (/^(TRUE|FALSE)$/i.test(name)) continue;
      const binding = getOwn(names, name);
      if (!binding) {
        unresolvedNames.push(match[0]);
        continue;
      }
      sheetId = binding.sheetId;
      first = binding.start;
      last = binding.end;
    }
    if (!parseCoord(first) || !parseCoord(last)) {
      invalid.push(match[0]);
      continue;
    }
    const startCoord = canonical(first);
    const endCoord = canonical(last);
    const key = `${sheetId}!${startCoord}:${endCoord}`;
    if (seen.has(key)) continue;
    seen.add(key);
    references.push({ sheetId, start: startCoord, end: endCoord });
  }

  return { references, invalid, unresolvedNames };
}

function toBounds(ref: FormulaReference): Bounds {
  const a = parseCoord(ref.start)!;
  const b = parseCoord(ref.end)!;
  return {
    sheetId: ref.sheetId,
    minCol: Math.min(a.col, b.col),
    maxCol: Math.max(a.col, b.col),
    minRow: Math.min(a.row, b.row),
    maxRow: Math.max(a.row, b.row),
  };
}

function contains(bounds: Bounds, ref: CellRef): boolean {
  if (bounds.sheetId !== ref.sheetId) return false;
  const p = parseCoord(ref.coord);
  return !!p && p.col >= bounds.minCol && p.col <= bounds.maxCol && p.row >= bounds.minRow && p.row <= bounds.maxRow;
}

function compareColumnMajor(a: CellRef, b: CellRef): number {
  const pa = parseCoord(a.coord)!;
  const pb = parseCoord(b.coord)!;
  return pa.col - pb.col || pa.row - pb.row;
}

/** Index of which formula cells read which cells: exact map for single refs, per-sheet list for ranges. */
interface DependentIndex {
  singles: Map<string, CellRef[]>;
  ranges: Map<string, { owner: CellRef; bounds: Bounds }[]>;
}

function buildDependentIndex(doc: FolioDocument): DependentIndex {
  const singles = new Map<string, CellRef[]>();
  const ranges = new Map<string, { owner: CellRef; bounds: Bounds }[]>();
  for (const sheet of Object.values(doc.sheets)) {
    for (const cell of Object.values(sheet.cells)) {
      if (cell.kind !== "formula") continue;
      const owner: CellRef = { sheetId: sheet.id, coord: cell.coord.toUpperCase() };
      for (const ref of parseFormulaReferences(cell.raw, sheet.id, doc.names).references) {
        if (ref.start === ref.end) {
          const k = cellKey({ sheetId: ref.sheetId, coord: ref.start });
          const list = singles.get(k) ?? [];
          list.push(owner);
          singles.set(k, list);
        } else {
          const list = ranges.get(ref.sheetId) ?? [];
          list.push({ owner, bounds: toBounds(ref) });
          ranges.set(ref.sheetId, list);
        }
      }
    }
  }
  return { singles, ranges };
}

function dependentsOf(index: DependentIndex, ref: CellRef): CellRef[] {
  const out: CellRef[] = [];
  const seen = new Set<string>();
  const add = (owner: CellRef): void => {
    const k = cellKey(owner);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(owner);
    }
  };
  for (const owner of index.singles.get(cellKey(ref)) ?? []) add(owner);
  for (const { owner, bounds } of index.ranges.get(ref.sheetId) ?? []) {
    if (contains(bounds, ref)) add(owner);
  }
  return out;
}

interface Frame {
  ref: CellRef;
  key: string;
  next: CellRef[];
  i: number;
}

function cycleFrom(stack: Frame[], key: string, closing: CellRef): CellRef[] {
  const idx = stack.findIndex((f) => f.key === key);
  return [...stack.slice(idx).map((f) => f.ref), closing];
}

export function traceForward(doc: FolioDocument, rawSource: CellRef): ForwardTrace {
  const source = normalizeRef(rawSource);
  const index = buildDependentIndex(doc);

  const dependentCells: CellRef[] = [];
  const cycles: CellRef[][] = [];
  const sourceKey = cellKey(source);
  const reachableKeys = new Map<string, CellRef>([[sourceKey, source]]);
  const visited = new Set<string>([sourceKey]);
  const active = new Set<string>([sourceKey]);

  // Iterative depth-first walk so long dependency chains cannot overflow the call stack.
  const stack: Frame[] = [{ ref: source, key: sourceKey, next: dependentsOf(index, source), i: 0 }];
  while (stack.length > 0) {
    const top = stack[stack.length - 1]!;
    if (top.i >= top.next.length) {
      stack.pop();
      active.delete(top.key);
      continue;
    }
    const next = top.next[top.i++]!;
    const nk = cellKey(next);
    if (active.has(nk)) {
      cycles.push(cycleFrom(stack, nk, next));
      continue;
    }
    if (visited.has(nk)) continue;
    visited.add(nk);
    dependentCells.push(next);
    reachableKeys.set(nk, next);
    active.add(nk);
    stack.push({ ref: next, key: nk, next: dependentsOf(index, next), i: 0 });
  }

  const memoRefs: ForwardMemoRef[] = [];
  for (const memo of Object.values(doc.memos)) {
    for (const paragraph of memo.paragraphs) {
      for (const seg of paragraph.segments) {
        if (seg.kind !== "cell_ref") continue;
        const target = normalizeRef(seg.target);
        if (reachableKeys.has(cellKey(target))) {
          memoRefs.push({
            memoId: memo.id,
            paragraphId: paragraph.id,
            segmentId: seg.id,
            via: target,
          });
        }
      }
    }
  }

  const slideChartSeries: ForwardSlideChartRef[] = [];
  const slideTextRefs: ForwardSlideTextRef[] = [];
  for (const slide of Object.values(doc.slides)) {
    for (const chart of slide.charts) {
      for (const series of chart.series) {
        for (const srcCell of series.sourceCells) {
          const target = normalizeRef(srcCell);
          if (reachableKeys.has(cellKey(target))) {
            slideChartSeries.push({
              slideId: slide.id,
              chartId: chart.id,
              seriesId: series.id,
              via: target,
            });
          }
        }
      }
    }
    for (const block of slide.textBlocks) {
      for (const seg of block.segments) {
        if (seg.kind !== "cell_ref") continue;
        const target = normalizeRef(seg.target);
        if (reachableKeys.has(cellKey(target))) {
          slideTextRefs.push({
            slideId: slide.id,
            blockId: block.id,
            segmentId: seg.id,
            via: target,
          });
        }
      }
    }
  }

  return {
    source,
    dependentCells,
    memoRefs,
    slideChartSeries,
    slideTextRefs,
    cycles,
  };
}

function uniqueById<T extends object>(items: T[] | undefined, id: string): T | undefined {
  const matches = items?.filter(item => "id" in item && item.id === id);
  return matches?.length === 1 ? matches[0] : undefined;
}

function resolveInitialCells(doc: FolioDocument, target: BackwardTarget): CellRef[] {
  if (target.kind === "cell") {
    return [normalizeRef(target.ref)];
  }
  if (target.kind === "memo_ref") {
    const memo = getOwn(doc.memos, target.memoId);
    const para = uniqueById(memo?.paragraphs, target.paragraphId);
    const seg = uniqueById(para?.segments, target.segmentId);
    return seg && seg.kind === "cell_ref" ? [normalizeRef(seg.target)] : [];
  }
  if (target.kind === "slide_chart_series") {
    const slide = getOwn(doc.slides, target.slideId);
    const chart = uniqueById(slide?.charts, target.chartId);
    const series = uniqueById(chart?.series, target.seriesId);
    return series ? series.sourceCells.map(normalizeRef) : [];
  }
  const slide = getOwn(doc.slides, target.slideId);
  const block = uniqueById(slide?.textBlocks, target.blockId);
  const seg = uniqueById(block?.segments, target.segmentId);
  return seg && seg.kind === "cell_ref" ? [normalizeRef(seg.target)] : [];
}

export function traceBackward(doc: FolioDocument, target: BackwardTarget): BackwardTrace {
  const hops: BackwardTrace["hops"] = [];
  const rootCells: CellRef[] = [];
  const intermediateCells: CellRef[] = [];
  const missingTargets: CellRef[] = [];
  const unresolvedReferences: UnresolvedReference[] = [];
  const cycles: CellRef[][] = [];
  const rootSeen = new Set<string>();
  const intermediateSeen = new Set<string>();
  const missingSeen = new Set<string>();
  const active = new Set<string>();
  const stack: Frame[] = [];

  // A reference to an absent sheet is unresolved; a single cell absent from an existing sheet is a missing
  // target; a range only reads the cells that exist.
  function precedentsOf(owner: CellRef, raw: string): CellRef[] {
    const parsed = parseFormulaReferences(raw, owner.sheetId, doc.names);
    for (const text of parsed.unresolvedNames) {
      unresolvedReferences.push({ owner, text, reason: "missing_name" });
    }
    for (const text of parsed.invalid) {
      unresolvedReferences.push({ owner, text, reason: "invalid_coordinate" });
    }
    const out: CellRef[] = [];
    for (const ref of parsed.references) {
      const sheet = getOwn(doc.sheets, ref.sheetId);
      if (!sheet) {
        const text = ref.start === ref.end ? `${ref.sheetId}!${ref.start}` : `${ref.sheetId}!${ref.start}:${ref.end}`;
        unresolvedReferences.push({ owner, text, reason: "missing_sheet" });
        continue;
      }
      if (ref.start === ref.end) {
        out.push({ sheetId: ref.sheetId, coord: ref.start });
        continue;
      }
      const bounds = toBounds(ref);
      const inRange = Object.values(sheet.cells)
        .map((c): CellRef => ({ sheetId: sheet.id, coord: c.coord.toUpperCase() }))
        .filter((c) => contains(bounds, c))
        .sort(compareColumnMajor);
      // Append one by one: spreading a large range into push() exceeds the engine's argument limit.
      for (const c of inRange) out.push(c);
    }
    return out;
  }

  function enter(ref: CellRef): void {
    hops.push({ from: stack.at(-1)?.ref ?? target, to: ref });
    const k = cellKey(ref);
    if (active.has(k)) {
      cycles.push(cycleFrom(stack, k, ref));
      return;
    }
    const sheet = getOwn(doc.sheets, ref.sheetId);
    const cell = sheet ? getOwn(sheet.cells, ref.coord) : undefined;
    if (!cell) {
      if (!missingSeen.has(k)) {
        missingSeen.add(k);
        missingTargets.push(ref);
      }
      return;
    }
    if (cell.kind !== "formula") {
      if (!rootSeen.has(k)) {
        rootSeen.add(k);
        rootCells.push(ref);
      }
      return;
    }
    if (intermediateSeen.has(k)) return;
    intermediateSeen.add(k);
    intermediateCells.push(ref);
    active.add(k);
    stack.push({ ref, key: k, next: precedentsOf(ref, cell.raw), i: 0 });
  }

  // Iterative depth-first walk so long dependency chains cannot overflow the call stack.
  for (const ref of resolveInitialCells(doc, target)) {
    enter(ref);
    while (stack.length > 0) {
      const top = stack[stack.length - 1]!;
      if (top.i >= top.next.length) {
        stack.pop();
        active.delete(top.key);
        continue;
      }
      enter(top.next[top.i++]!);
    }
  }

  return {
    target,
    hops,
    rootCells,
    intermediateCells,
    missingTargets,
    unresolvedReferences,
    cycles,
  };
}
