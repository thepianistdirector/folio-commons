import { it, expect } from "vitest";
import { createEmptyDocument } from "../src/index.js";
import { explainValue } from "../src/views/explain.js";

function example() {
  const doc = createEmptyDocument("harbor", "Harbor clinic");
  doc.sheets.s = { id: "s", name: "Rounds", cells: {
    B2: { coord: "B2", kind: "literal", raw: "14", value: 14 },
    B3: { coord: "B3", kind: "formula", raw: "=B2+1", value: 15 },
    B4: { coord: "B4", kind: "formula", raw: "=B3*2", value: 30 },
  } };
  doc.memos.m = { id: "m", title: "Brief", paragraphs: [{ id: "p", segments: [
    { kind: "cell_ref", id: "count", target: { sheetId: "s", coord: "B4" } },
  ] }] };
  return doc;
}
const target = { kind: "memo_ref" as const, memoId: "m", paragraphId: "p", segmentId: "count" };

it("reads back the claim, both calculations and the input", () => {
  const steps = explainValue(example(), target);
  expect(steps.map(s => s.kind)).toEqual(["claim", "formula", "formula", "source"]);
  expect(steps[1]?.text).toContain("=B3*2");
  expect(steps[2]?.text).toContain("15");
  expect(steps[3]?.text).toContain("14");
});
it("spells out missing claims, missing cells, names, absent sheets and loops", () => {
  const doc = example();
  doc.sheets.s!.cells.B3!.raw = "=B4+Z9+Revenue+Lost!B1";
  const steps = explainValue(doc, target);
  expect(steps.map(s => s.kind)).toEqual(expect.arrayContaining(["missing", "unresolved", "cycle"]));
  for (const text of ["Z9", "Revenue", "Lost!B1", "B4"]) expect(steps.some(s => s.text.includes(text))).toBe(true);
  expect(explainValue(doc, { ...target, segmentId: "gone" }).at(-1)?.kind).toBe("missing");
});
