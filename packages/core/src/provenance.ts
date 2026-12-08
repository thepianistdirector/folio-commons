import type {
  BackwardTarget,
  BackwardTrace,
  CellRef,
  FolioDocument,
  ForwardMemoRef,
  ForwardSlideChartRef,
  ForwardSlideTextRef,
  ForwardTrace,
} from "./types.js";

const MAX_RANGE_CELLS = 10_000;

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

function indexToCol(index: number): string {
  let n = index;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function parseCoord(coord: string): { col: number; row: number } | null {
  const m = /^([A-Za-z]+)([1-9][0-9]*)$/.exec(coord);
  if (!m) return null;
  return { col: colToIndex(m[1]!), row: Number.parseInt(m[2]!, 10) };
}

/**
 * Extracts referenced cells from a spreadsheet formula string.
 * Supports single refs (B2, Sheet1!B2) and rectangular ranges (B2:B4, Sheet1!A1:C3).
 * Ignores string literals and function identifiers such as LOG10(...).
 */
export function extractFormulaReferences(formula: string, defaultSheetId: string): CellRef[] {
  if (!formula.startsWith("=")) return [];
  const stripped = formula.slice(1).replace(/"(?:[^"\\]|\\.)*"/g, " ");
  const refs: CellRef[] = [];
  const seen = new Set<string>();
  const tokenRegex =
    /(?<![A-Za-z0-9_])(?:([A-Za-z0-9_-]+)!)?([A-Za-z]+[1-9][0-9]*)(?::([A-Za-z]+[1-9][0-9]*))?(?!\s*\()(?![A-Za-z0-9_])/g;

  for (const match of stripped.matchAll(tokenRegex)) {
    const sheetId = match[1] ?? defaultSheetId;
    const startCoord = match[2]!.toUpperCase();
    const endCoord = match[3]?.toUpperCase();

    if (!endCoord) {
      const ref: CellRef = { sheetId, coord: startCoord };
      const k = cellKey(ref);
      if (!seen.has(k)) {
        seen.add(k);
        refs.push(ref);
      }
      continue;
    }

    const start = parseCoord(startCoord);
    const end = parseCoord(endCoord);
    if (!start || !end) continue;

    const minCol = Math.min(start.col, end.col);
    const maxCol = Math.max(start.col, end.col);
    const minRow = Math.min(start.row, end.row);
    const maxRow = Math.max(start.row, end.row);
    const cellCount = (maxCol - minCol + 1) * (maxRow - minRow + 1);
    if (cellCount > MAX_RANGE_CELLS) continue;

    for (let c = minCol; c <= maxCol; c++) {
      for (let r = minRow; r <= maxRow; r++) {
        const ref: CellRef = { sheetId, coord: `${indexToCol(c)}${r}` };
        const k = cellKey(ref);
        if (!seen.has(k)) {
          seen.add(k);
          refs.push(ref);
        }
      }
    }
  }

  return refs;
}

function buildReverseDependencyMap(doc: FolioDocument): Map<string, CellRef[]> {
  const dependents = new Map<string, CellRef[]>();
  for (const sheet of Object.values(doc.sheets)) {
    for (const cell of Object.values(sheet.cells)) {
      if (cell.kind !== "formula") continue;
      const ownerRef: CellRef = { sheetId: sheet.id, coord: cell.coord.toUpperCase() };
      const deps = extractFormulaReferences(cell.raw, sheet.id);
      for (const dep of deps) {
        const k = cellKey(dep);
        const list = dependents.get(k) ?? [];
        if (!list.some((existing) => cellKey(existing) === cellKey(ownerRef))) {
          list.push(ownerRef);
        }
        dependents.set(k, list);
      }
    }
  }
  return dependents;
}

export function traceForward(doc: FolioDocument, rawSource: CellRef): ForwardTrace {
  const source = normalizeRef(rawSource);
  const reverseDeps = buildReverseDependencyMap(doc);

  const dependentCells: CellRef[] = [];
  const dependentSet = new Set<string>();
  const cycles: CellRef[][] = [];
  const reachableKeys = new Map<string, CellRef>([[cellKey(source), source]]);

  const activePath: CellRef[] = [source];
  const activeSet = new Set<string>([cellKey(source)]);

  function dfs(current: CellRef): void {
    const nextList = reverseDeps.get(cellKey(current)) ?? [];
    for (const next of nextList) {
      const nk = cellKey(next);
      if (activeSet.has(nk)) {
        const idx = activePath.findIndex((p) => cellKey(p) === nk);
        cycles.push([...activePath.slice(idx), next]);
        continue;
      }
      if (dependentSet.has(nk)) {
        continue;
      }
      dependentSet.add(nk);
      dependentCells.push(next);
      reachableKeys.set(nk, next);
      activePath.push(next);
      activeSet.add(nk);
      dfs(next);
      activePath.pop();
      activeSet.delete(nk);
    }
  }

  dfs(source);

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

function resolveInitialCells(doc: FolioDocument, target: BackwardTarget): CellRef[] {
  if (target.kind === "cell") {
    return [normalizeRef(target.ref)];
  }
  if (target.kind === "memo_ref") {
    const memo = doc.memos[target.memoId];
    const para = memo?.paragraphs.find((p) => p.id === target.paragraphId);
    const seg = para?.segments.find((s) => s.kind === "cell_ref" && s.id === target.segmentId);
    return seg && seg.kind === "cell_ref" ? [normalizeRef(seg.target)] : [];
  }
  if (target.kind === "slide_chart_series") {
    const slide = doc.slides[target.slideId];
    const chart = slide?.charts.find((c) => c.id === target.chartId);
    const series = chart?.series.find((s) => s.id === target.seriesId);
    return series ? series.sourceCells.map(normalizeRef) : [];
  }
  const slide = doc.slides[target.slideId];
  const block = slide?.textBlocks.find((b) => b.id === target.blockId);
  const seg = block?.segments.find((s) => s.kind === "cell_ref" && s.id === target.segmentId);
  return seg && seg.kind === "cell_ref" ? [normalizeRef(seg.target)] : [];
}

export function traceBackward(doc: FolioDocument, target: BackwardTarget): BackwardTrace {
  const initialCells = resolveInitialCells(doc, target);
  const rootCells: CellRef[] = [];
  const rootSeen = new Set<string>();
  const intermediateCells: CellRef[] = [];
  const intermediateSeen = new Set<string>();
  const missingTargets: CellRef[] = [];
  const missingSeen = new Set<string>();
  const cycles: CellRef[][] = [];

  const activePath: CellRef[] = [];
  const activeSet = new Set<string>();

  function walk(ref: CellRef): void {
    const k = cellKey(ref);
    if (activeSet.has(k)) {
      const idx = activePath.findIndex((p) => cellKey(p) === k);
      cycles.push([...activePath.slice(idx), ref]);
      return;
    }

    const sheet = doc.sheets[ref.sheetId];
    const cell = sheet?.cells[ref.coord];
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

    if (intermediateSeen.has(k)) {
      return;
    }
    intermediateSeen.add(k);
    intermediateCells.push(ref);

    activePath.push(ref);
    activeSet.add(k);
    const deps = extractFormulaReferences(cell.raw, ref.sheetId);
    for (const dep of deps) {
      walk(dep);
    }
    activePath.pop();
    activeSet.delete(k);
  }

  for (const ref of initialCells) {
    walk(ref);
  }

  return {
    target,
    rootCells,
    intermediateCells,
    missingTargets,
    cycles,
  };
}
