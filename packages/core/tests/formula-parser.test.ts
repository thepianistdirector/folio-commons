import { it, expect } from "vitest";
import { parseFormula } from "../src/index.js";

it("binds products before sums and spreadsheet negation before powers", () => {
  expect(parseFormula("=1+2*3")).toMatchObject({ kind: "binary", op: "+", right: { op: "*" } });
  expect(parseFormula("=-A1^2")).toMatchObject({ op: "^", left: { kind: "unary", op: "-" } });
});
it("normalizes coordinates without losing absolute markers or quoted sheets", () => {
  expect(parseFormula("=SUM('Q1''s visits'!$b2:C$5, $a$1)", "here")).toMatchObject({
    kind: "call", name: "SUM", args: [
      { kind: "range", start: { sheetId: "Q1's visits", coord: "B2", fixedColumn: true },
        end: { sheetId: "Q1's visits", coord: "C5", fixedRow: true } },
      { kind: "reference", ref: { sheetId: "here", coord: "A1", fixedColumn: true, fixedRow: true } },
    ],
  });
});
it.each([["",0], ["=1+",3], ["=(1",3], ["=A0",1], ["=XFE1",1], ["=1 2",3],
  ['="open',1], ["=SUM(,)",5], ["=A1:",4], ["=1@2",2], ["=1)",2]])("locates the error in %s", (raw, offset) => {
  expect(parseFormula(String(raw))).toMatchObject({ code: "#PARSE!", offset });
});
it("rejects excessive nesting without throwing", () => {
  expect(parseFormula("=" + "(".repeat(10000))).toMatchObject({ code: "#PARSE!" });
});
