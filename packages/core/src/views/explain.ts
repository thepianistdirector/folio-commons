import type { BackwardTarget, FolioDocument } from "../types.js";
import { cellKey, getOwn, traceBackward } from "../provenance.js";

export interface ExplanationStep {
  kind: "claim" | "formula" | "source" | "missing" | "unresolved" | "cycle";
  text: string;
}

function label(target: BackwardTarget): string {
  switch (target.kind) {
    case "cell": return cellKey(target.ref);
    case "memo_ref": return `Memo ${target.memoId}, paragraph ${target.paragraphId}, link ${target.segmentId}`;
    case "slide_chart_series": return `Slide ${target.slideId}, chart ${target.chartId}, series ${target.seriesId}`;
    case "slide_text_ref": return `Slide ${target.slideId}, block ${target.blockId}, link ${target.segmentId}`;
  }
}

/** Plain text for display, never HTML. Stored results may be out of date. */
export function explainValue(doc: FolioDocument, target: BackwardTarget): ExplanationStep[] {
  const trace = traceBackward(doc, target);
  const steps: ExplanationStep[] = [{ kind: "claim", text: `Checking ${label(target)}.` }];
  if (!trace.hops.length) steps.push({ kind: "missing", text: "No linked source was found." });
  for (const { from, to } of trace.hops) {
    const sheet = getOwn(doc.sheets, to.sheetId);
    const cell = sheet && getOwn(sheet.cells, to.coord);
    const address = cellKey(to);
    const via = "kind" in from ? "This figure" : cellKey(from);
    if (!cell) {
      steps.push({ kind: "missing", text: `${via} needs ${address}, which is missing.` });
      continue;
    }
    const value = cell.error ?? cell.value ?? "blank";
    if (cell.kind === "formula") {
      steps.push({ kind: "formula", text: `${via} uses ${address}. Its formula is ${cell.raw} and its stored result is ${value}.` });
    } else {
      steps.push({ kind: "source", text: `${via} uses the entry ${value} in ${address}.` });
    }
  }
  for (const { owner, text, reason } of trace.unresolvedReferences) {
    const problem = { missing_sheet: "missing sheet", invalid_coordinate: "invalid address", missing_name: "unknown name" }[reason];
    steps.push({ kind: "unresolved", text: `${cellKey(owner)} cannot resolve ${text} (${problem}).` });
  }
  for (const loop of trace.cycles) {
    steps.push({ kind: "cycle", text: `The calculation loops back through ${loop.map(cellKey).join(" → ")}.` });
  }
  return steps;
}
