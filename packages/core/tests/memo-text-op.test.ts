import { expect, it } from "vitest";
import {
  applyHumanOperation, createEmptyDocument, PermissionError, StaleRevisionError,
  submitProposal, traceForward, type UpdateMemoTextOpPayload,
} from "../src/index.js";
import { MemoTextTargetError } from "../src/proposals.js";

function sample() {
  const doc = createEmptyDocument("harbor", "Harbor clinic");
  const target = { sheetId: "rounds", coord: "B2" };
  doc.sheets.rounds = { id: "rounds", name: "Rounds", cells: {
    B2: { coord: "B2", kind: "literal", raw: "14", value: 14 },
  } };
  doc.memos.note = { id: "note", title: "Visits", paragraphs: [
    { id: "lead", segments: [
      { kind: "text", id: "a", text: "Visits" },
      { kind: "cell_ref", id: "count", target, format: "#,##0" },
      { kind: "text", id: "b", text: "Visits" },
      { kind: "text", text: "." },
    ] },
  ] };
  const operation: UpdateMemoTextOpPayload = {
    opId: "clarify", kind: "update_memo_text", memoId: "note", paragraphId: "lead",
    segmentId: "b", nextText: " at East pier",
  };
  const actor = { id: "Nora", role: "human" } as const;
  return { doc, target, op: { ...operation, actor, baseRevision: 0 }, operation };
}

it("changes only the second matching phrase and retains the source link", () => {
  const { doc, target, op } = sample();
  const expected = structuredClone(doc);
  expected.memos.note!.paragraphs[0]!.segments[2] = { kind: "text", id: "b", text: op.nextText };
  expected.revision++;
  const result = applyHumanOperation(doc, op);
  expect(result).toEqual(expected);
  expect(doc).toEqual(sample().doc);
  expect(traceForward(result, target)).toEqual(traceForward(doc, target));
  expect(() => applyHumanOperation(result, op)).toThrow(StaleRevisionError);
});

it("keeps the agent suggestion separate and denies a direct edit", () => {
  const { doc, operation, op } = sample();
  const actor = { id: "Finch", role: "agent" } as const;
  const queued = submitProposal(doc, {
    actor, operations: [operation], baseRevision: 0, summary: "Clarify", proposalId: "suggest",
  });
  expect(queued.memos).toEqual(doc.memos);
  expect(queued.proposals[0]?.items[0]?.operation).toEqual(operation);
  expect(() => applyHumanOperation(doc, { ...op, actor })).toThrow(PermissionError);
});

it.each([{ segmentId: "count" }, { segmentId: "missing" }, { segmentId: "" },
  { memoId: "constructor" }, { paragraphId: "other" }])("refuses invalid target %o", patch => {
  const { doc, op } = sample();
  expect(() => applyHumanOperation(doc, { ...op, ...patch })).toThrow(MemoTextTargetError);
  expect(doc).toEqual(sample().doc);
});

it("refuses ambiguous paragraph or segment ids", () => {
  const { doc, op } = sample();
  const paragraphs = doc.memos.note!.paragraphs;
  paragraphs.push(structuredClone(paragraphs[0]!));
  expect(() => applyHumanOperation(doc, op)).toThrow(MemoTextTargetError);
  paragraphs.pop();
  paragraphs[0]!.segments.push({ kind: "text", id: "b", text: "another" });
  expect(() => applyHumanOperation(doc, op)).toThrow(MemoTextTargetError);
});

it("isolates an aliased segment and rejects a non-text replacement at runtime", () => {
  const { doc, op } = sample();
  const paragraphs = doc.memos.note!.paragraphs;
  paragraphs.push({ id: "other", segments: paragraphs[0]!.segments });
  const after = applyHumanOperation(doc, op);
  expect(after.memos.note!.paragraphs[1]).toEqual(paragraphs[1]);
  expect(() => applyHumanOperation(doc, { ...op, nextText: 7 as never })).toThrow(MemoTextTargetError);
});

it("isolates a paragraph and its array shared by two memos", () => {
  const { doc, op } = sample();
  doc.memos.other = { ...doc.memos.note!, id: "other" };
  const after = applyHumanOperation(doc, op);
  expect(after.memos.other).toEqual(doc.memos.other);
  expect(after.memos.note!.paragraphs[0]!.segments[2]).toMatchObject({ text: op.nextText });
});
