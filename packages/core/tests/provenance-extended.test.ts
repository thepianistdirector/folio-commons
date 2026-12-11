import { it, expect } from "vitest";
import { createEmptyDocument, parseFormulaReferences, traceForward, traceBackward } from "../src/index.js";

it("represents entire axes by their grid boundaries", () => {
  expect(parseFormulaReferences("=SUM(B:B,2:2,Sheet2!B:D,'Q 1'!$3:$4)", "s").references).toEqual([
    { sheetId: "s", start: "B1", end: "B1048576" },
    { sheetId: "s", start: "A2", end: "XFD2" },
    { sheetId: "Sheet2", start: "B1", end: "D1048576" },
    { sheetId: "Q 1", start: "A3", end: "XFD4" },
  ]);
  expect(parseFormulaReferences("=SUM(XFE:XFE,0:3)", "s").invalid).toEqual(["XFE:XFE", "0:3"]);
});

it.each(["B:B", "2:2", "Revenue"])("traces %s in both directions over sparse cells", value => {
  const doc = createEmptyDocument("doc", "Report");
  doc.names = { Revenue: { sheetId: "s", start: "B1", end: "B1048576" } };
  doc.sheets.s = { id: "s", name: "Sheet", cells: {
    B2: { coord: "B2", kind: "literal", raw: "14", value: 14 },
    A1: { coord: "A1", kind: "formula", raw: "=SUM(" + value + ")", value: 14 },
    C3: { coord: "C3", kind: "formula", raw: "=A1+Unknown", value: null },
  } };
  const ref = (coord: string) => ({ sheetId: "s", coord });
  expect(traceForward(doc, ref("B2")).dependentCells).toEqual([ref("A1"), ref("C3")]);
  const target = { kind: "cell" as const, ref: ref("C3") };
  const back = traceBackward(doc, target);
  expect(back.rootCells).toEqual([ref("B2")]);
  expect(back.hops).toEqual([
    { from: target, to: ref("C3") }, { from: ref("C3"), to: ref("A1") },
    { from: ref("A1"), to: ref("B2") },
  ]);
  expect(back.unresolvedReferences).toEqual([{ owner: ref("C3"), text: "Unknown", reason: "missing_name" }]);
});

it("distinguishes unbound names from functions, exponents, flags and strings", () => {
  const parsed = parseFormulaReferences('=IF(TRUE,1E3,LOG10(B1))&"name"&constructor', "s");
  expect(parsed.unresolvedNames).toEqual(["constructor"]);
});
