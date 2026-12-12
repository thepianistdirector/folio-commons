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

it.each(["B4", "'Other site'!B4"])("traces the interior of a spaced range ending at %s on the correct sheet", end => {
  const doc = createEmptyDocument("d", "Range");
  doc.sheets.s = { id: "s", name: "Local", cells: {
    A1: { coord: "A1", kind: "formula", raw: "=SUM('Other site'!B2 : " + end + ")", value: 7 },
    B3: { coord: "B3", kind: "literal", raw: "1", value: 1 },
  } };
  doc.sheets["Other site"] = { id: "Other site", name: "Other site", cells: {
    B3: { coord: "B3", kind: "literal", raw: "7", value: 7 },
  } };
  const source = { sheetId: "Other site", coord: "B3" };
  const result = { sheetId: "s", coord: "A1" };
  expect(traceForward(doc, source).dependentCells).toEqual([result]);
  expect(traceForward(doc, { ...source, sheetId: "s" }).dependentCells).toEqual([]);
  expect(traceBackward(doc, { kind: "cell", ref: result }).rootCells).toEqual([source]);
});

it("never binds a qualified name to an unrelated global or guesses names in errors", () => {
  const names = { Revenue: { sheetId: "rounds", start: "B2", end: "B2" } };
  const parsed = parseFormulaReferences("=Missing!Revenue+'Other site'!Revenue", "s", names);
  expect(parsed.references).toEqual([]);
  expect(parsed.unresolvedNames).toEqual(["Missing!Revenue", "'Other site'!Revenue"]);
  expect(parseFormulaReferences("=IFERROR(A1,#N/A)+#REF!+#DIV/0!", "s").unresolvedNames).toEqual([]);
});

it("refuses ambiguous addresses instead of tracing the first matching link", () => {
  const doc = createEmptyDocument("d", "Duplicates");
  const link = (coord: string) => ({ kind: "cell_ref" as const, id: "x", target: { sheetId: "s", coord } });
  doc.memos.m = { id: "m", title: "M", paragraphs: [{id: "p", segments: [link("A1"), link("B2")]}] };
  const target = { kind: "memo_ref" as const, memoId: "m", paragraphId: "p", segmentId: "x" };
  expect(traceBackward(doc, target).hops).toEqual([]);
  doc.memos.m.paragraphs = [link("A1"), link("B2")].map(l => ({ id: "p", segments: [l] }));
  expect(traceBackward(doc, target).hops).toEqual([]);
  const series = ["A1", "B2"].map(coord => ({ id: "x", label: "x", sourceCells: [link(coord).target] }));
  doc.slides.s = { id: "s", title: "T", charts: [{ id: "c", title: "C", chartType: "bar", series }],
    textBlocks: doc.memos.m.paragraphs };
  expect(traceBackward(doc, {kind: "slide_chart_series", slideId: "s", chartId: "c", seriesId: "x"}).hops).toEqual([]);
  expect(traceBackward(doc, {kind: "slide_text_ref", slideId: "s", blockId: "p", segmentId: "x"}).hops).toEqual([]);
});

it("does not redirect a cross-sheet range to its first sheet", () => {
  const result = parseFormulaReferences("=SUM(s!B2:other!B4)", "s");
  expect(result.references).toEqual([]);
  expect(result.invalid).toEqual(["s!B2:other!B4"]);
});

it.each(["B02", "$B$02"])("traces %s through the canonical cell in both directions", address => {
  const doc = createEmptyDocument("doc", "Rent");
  doc.sheets.s = { id: "s", name: "Sheet", cells: {
    B2: { coord: "B2", kind: "literal", raw: "14", value: 14 },
    C2: { coord: "C2", kind: "formula", raw: "=" + address + "+1", value: 15 },
  } };
  const ref = (coord: string) => ({ sheetId: "s", coord });
  expect(traceForward(doc, ref("B2")).dependentCells).toEqual([ref("C2")]);
  expect(traceBackward(doc, { kind: "cell", ref: ref("C2") }).rootCells).toEqual([ref("B2")]);
  expect(parseFormulaReferences("=B2+B02+$B$02", "s").references).toHaveLength(1);
});

it.each([
  ["S!B:S!D", "S", "C3", "R2"],
  ["'Q 1'!$2 : 'Q 1'!$4", "Q 1", "B3", "C5"],
])("traces both qualified endpoints of %s as one range", (range, sheetId, inside, outside) => {
  const doc = createEmptyDocument("d", "Range");
  doc.sheets.local = { id: "local", name: "Local", cells: {
    A1: { coord: "A1", kind: "formula", raw: "=SUM(" + range + ")", value: 7 },
  } };
  doc.sheets[sheetId] = { id: sheetId, name: sheetId, cells: {
    [inside]: { coord: inside, kind: "literal", raw: "7", value: 7 },
    [outside]: { coord: outside, kind: "literal", raw: "2", value: 2 },
  } };
  const source = { sheetId, coord: inside };
  const result = { sheetId: "local", coord: "A1" };
  expect(traceBackward(doc, { kind: "cell", ref: result }).rootCells).toEqual([source]);
  expect(traceForward(doc, source).dependentCells).toEqual([result]);
  expect(traceForward(doc, { sheetId, coord: outside }).dependentCells).toEqual([]);
});

it.each(["S!B:T!D", "S!2:'Other site'!4"])("reports the entire ambiguous range %s", range => {
  expect(parseFormulaReferences("=SUM(" + range + ")", "s")).toEqual({
    references: [], invalid: [range], unresolvedNames: [],
  });
});
