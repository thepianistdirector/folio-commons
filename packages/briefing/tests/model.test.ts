import { expect, it } from "vitest";
import { traceBackward, traceForward } from "../../core/src/index.js";
import { analyze, blank, edit, parseTable, sample, sheetDocument } from "../src/model.js";

it("starts empty, reads a pasted table in declared units and checks three margins", () => {
  const initial = blank();
  expect(initial.rows.map(row => row.rent)).toEqual([0, 0, 0]);
  const book = parseTable(" Option \t Rent \t Income\r\n East \t12\t25\r\nWest\t10\t22\r\nSouth\t9\t19\n", "thousands/month");
  expect(analyze(book)).toMatchObject({ margins: [13, 12, 10], winners: [0] });
  expect(initial.rows.map(row => row.rent)).toEqual([0, 0, 0]);
});

it.each(["$12", "12%", "1.5", "1e2", "-1", "", "1 000", "100000000", "=6+6"])("refuses ambiguous rent %s before replacing the current book", rent => {
  expect(() => parseTable("East," + rent + ",25\nWest,10,22\nSouth,9,19", "units/month")).toThrow(/Row 1.*rent/);
});

it("requires distinct names and an explicit supported unit", () => {
  expect(() => parseTable("A,1,2\na,2,3\nC,3,4", "units/month")).toThrow(/distinct/);
  expect(() => parseTable("A,1,2\nB,2,3\nC,3,4", "?" as never)).toThrow(/unit/);
  expect(() => parseTable("A,1,2\nB,2,3\nC,3,4\nD,4,5", "units/month")).toThrow(/three/);
});

it("correcting B2 changes the recommendation while keeping editorial choices and old sources", () => {
  const before = edit(sample(), { field: "memo", value: "Check East foot traffic." });
  const after = edit(before, { field: "rent", row: 0, value: 14 });
  expect(analyze(before).winners).toEqual([0]);
  expect(analyze(after)).toMatchObject({ margins: [11, 12, 10], winners: [1] });
  expect(analyze(after).sentence).toContain("West");
  expect(after.memo).toBe(before.memo);
  expect(after.revision).toBe(before.revision + 1);
  const doc = sheetDocument(after);
  expect(doc.sheets.sites?.cells.D2).toMatchObject({ raw: "=C2-B2", value: 11 });
  const trace = traceForward(doc, { sheetId: "sites", coord: "B2" });
  expect(trace.memoRefs[0]?.via.coord).toBe("D2");
  expect(trace.slideChartSeries[0]?.via.coord).toBe("D2");
  expect(traceBackward(doc, { kind: "memo_ref", memoId: "case", paragraphId: "numbers", segmentId: "margin2" })
    .rootCells.map(r => r.coord)).toEqual(["C2", "B2"]);
});

it("reports ties and does not recommend opening a loss-making site", () => {
  const tied = edit(sample(), { field: "rent", row: 0, value: 13 });
  expect(analyze(tied).winners).toEqual([0, 1]);
  expect(analyze(tied).sentence).toMatch(/tie/i);
  expect(analyze(parseTable("E,3,2\nW,5,3\nS,5,4", "units/month")).winners).toEqual([]);
});

it("lets an editor populate a blank comparison without a paste", () => {
  const book = edit(blank(), { field: "name", row: 0, value: "North" });
  expect(analyze(book).margins).toEqual([0, 0, 0]);
  expect(edit(book, { field: "income", row: 0, value: 18 }).rows[0]?.income).toBe(18);
});
it.each(["column", "bar"] as const)("retains the %s orientation beside the chart family", chart => {
  const doc = sheetDocument(edit(sample(), { field: "chart", value: chart }));
  expect(doc.slides.pitch?.charts[0]?.orientation).toBe(chart);
  expect(doc.slides.pitch?.charts[0]).toMatchObject({ chartType: "bar", orientation: chart });
});
