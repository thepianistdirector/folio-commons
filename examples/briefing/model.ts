import {
  applyHumanOperation, createEmptyDocument, submitProposal, traceForward, cellKey,
  type Actor, type FolioDocument, type OperationPayload, type SetCellOpPayload,
} from "../../packages/core/src/index.js";
import { renderMemo } from "../../packages/core/src/views/memo.js";

const source = { sheetId: "rounds", coord: "B2" };
const editor: Actor = { id: "Nora", role: "human" };
const reviewer: Actor = { id: "Sam", role: "human" };

type Change = { actor: Actor; revision: number; operation: OperationPayload };
type Decision = {
  proposalId: string; opId: string; reviewedBy: string;
  status: "accepted" | "rejected"; revision: number; timestamp: string;
};
type Brief = FolioDocument & { history: Change[]; decisions: Decision[] };

function count(n: number, opId: string): SetCellOpPayload {
  if (!Number.isInteger(n) || n < 0 || n > 9999) throw new Error("Enter 0 to 9999 whole visits.");
  return { kind: "set_cell", opId, target: { ...source }, nextKind: "literal", nextRaw: String(n), nextValue: n };
}

export function start(): Brief {
  const doc = createEmptyDocument("harbor", "Harbor clinic");
  doc.sheets.rounds = { id: "rounds", name: "Rounds", cells: {
    B2: { coord: "B2", kind: "literal", raw: "12", value: 12 },
  } };
  doc.memos.note = { id: "note", title: "Field note", paragraphs: [
    { id: "summary", segments: [
      { kind: "text", text: "The team made " },
      { kind: "cell_ref", id: "visits", target: { ...source }, format: '0 "visits"' },
      { kind: "text", text: " visits at East pier." },
    ] },
    { id: "method", segments: [{ kind: "text", text: "The route stayed the same." }] },
  ] };
  doc.slides.board = { id: "board", title: "Harbor clinic", textBlocks: [], charts: [
    { id: "count", title: "Visits", chartType: "bar",
      series: [{ id: "east", label: "East pier", sourceCells: [{ ...source }] }] },
  ] };
  const queued = submitProposal(doc, {
    proposalId: "draft", actor: { id: "Finch", role: "agent" }, baseRevision: 0,
    summary: "Clarify the chart and revise the count", operations: [
      { kind: "update_slide_presentation", opId: "rename", slideId: "board", chartId: "count",
        nextTitle: "East pier visits" },
      count(18, "estimate"),
    ],
  });
  return { ...queued, history: [], decisions: [] };
}

export function inspect(doc: Brief) {
  const memo = renderMemo(doc, "note");
  const chart = doc.slides.board!.charts[0]!;
  const ref = chart.series[0]!.sourceCells[0]!;
  const proposal = doc.proposals[0]!;
  return {
    visits: doc.sheets.rounds!.cells.B2!.value as number,
    chart: doc.sheets[ref.sheetId]!.cells[ref.coord]!.value as number,
    title: chart.title, text: memo.text, html: memo.html, format: memo.warnings[0]!.format,
    source: cellKey(source), trace: traceForward(doc, source),
    conflict: proposal.items[1]!.status === "pending" &&
      doc.history.some(h => h.revision > proposal.baseRevision && h.operation.kind === "set_cell"),
  };
}

function apply(doc: Brief, actor: Actor, operation: OperationPayload): Brief {
  if (doc.history.length >= 100) throw new Error("This sample supports 100 changes. Save this copy.");
  const next = applyHumanOperation(doc, { ...operation, actor, baseRevision: doc.revision }) as Brief;
  next.history.push(structuredClone({ actor, operation, revision: next.revision }));
  return next;
}

export function correct(doc: Brief, n: number) {
  return apply(doc, editor, count(n, "edit-" + (doc.revision + 1)));
}

// A two-item local example. Actor labels are fixed, not authenticated identities.
export function decide(doc: Brief, index: number, accept: boolean, seen?: number,
                       timestamp = new Date().toISOString()): Brief {
  const proposal = doc.proposals[0]!;
  const item = proposal.items[index];
  if (item?.status !== "pending") throw new Error("No pending suggestion here.");
  const view = inspect(doc);
  if (index === 1 && accept && view.conflict && seen !== view.visits) {
    throw new Error("Conflict. Compare both counts before replacing yours.");
  }
  const next = accept ? apply(doc, reviewer, item.operation) : structuredClone(doc);
  const updated = next.proposals[0]!.items[index]!;
  updated.status = accept ? "accepted" : "rejected";
  updated.reviewedBy = reviewer.id;
  next.decisions.push({
    proposalId: proposal.proposalId, opId: item.operation.opId, reviewedBy: reviewer.id,
    status: updated.status, revision: next.revision, timestamp,
  });
  return next;
}

export function save(doc: Brief) {
  return JSON.stringify(doc, null, 2) + "\n";
}

// Rebuild from known operations only. Require exact output so even unknown fields,
// duplicate JSON keys or unrecognized formatting cannot silently disappear.
export function reopen(bytes: string): Brief {
  const data = JSON.parse(bytes);
  if (data?.schemaVersion !== "1.0" || data.id !== "harbor" ||
      !Array.isArray(data.history) || !Array.isArray(data.decisions) ||
      data.history.length > 100 || data.decisions.length > 2) throw new Error("Unsupported briefing.");
  let doc = start();
  let cursor = 0;
  function replay(accept: boolean) {
    const d = data.decisions[cursor++];
    if (typeof d.timestamp !== "string" || new Date(d.timestamp).toISOString() !== d.timestamp) {
      throw new Error("Invalid decision date.");
    }
    doc = decide(doc, d.opId === "rename" ? 0 : 1, accept, inspect(doc).visits, d.timestamp);
  }
  for (let i = 0; i <= data.history.length; i++) {
    while (data.decisions[cursor]?.revision === i && data.decisions[cursor].status === "rejected") replay(false);
    if (i === data.history.length) break;
    const h = data.history[i];
    if (h.actor.id === editor.id) doc = correct(doc, h.operation.nextValue);
    else replay(true);
  }
  if (save(doc) !== bytes) throw new Error("This file differs from its recorded changes or format.");
  return doc;
}
