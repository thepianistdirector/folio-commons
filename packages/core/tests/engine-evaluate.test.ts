import { expect, it } from "vitest";
import { evaluate, parseFormula } from "../src/index.js";

const examples: [string, unknown][] = [
  ["1+2*3",7], ["(1+2)*3",9], ["-2^2",4], ["2^3^2",64], ["2^-2",0.25],
  ["1/0",{ error: "#DIV/0!" }], ["4-1",3], ["3/2",1.5], ["1.2E2 + .5",120.5],
  ["1=1",true], ["2<>1",true], ["1<2",true], ["3>4",false], ["2>=2",true], ["2<=1",false],
  ['"A"="a"',true], ['"a""b"&2','a"b2'], ["TRUE+2",3], ["FALSE&TRUE","FALSETRUE"],
  ['"3"*4',12], ["B2+1",1], ['B2&"visits"',"visits"], ["B2=0",true],
  ["A1*2",28], ["'Other sheet'!$A$1",12], ["A2+1",{ error: "#REF!" }], ["1&A2",{ error: "#REF!" }],
  ["A1:A2",{ error: "#UNSUPPORTED!" }], ["SUM(A1:A2)",{ error: "#UNSUPPORTED!" }], ["1+",{ error: "#PARSE!" }],
];
it.each(examples)("evaluates =%s", (body, expected) => {
  const node = parseFormula("=" + body, "rounds");
  expect(evaluate(node, ref => ref.sheetId === "Other sheet" ? 12 :
    ref.coord === "A1" ? 14 : ref.coord === "A2" ? { error: "#REF!" } : null)).toEqual(expected);
});

it("keeps quoted error labels as text", () => {
  expect(evaluate(parseFormula('="#REF!"&" example"'), () => null)).toBe("#REF! example");
});

it.each(['"0x10"*1', '""+1', '"  "*2', '-"junk"', '"1"/""'])("refuses numeric coercion in %s", body => {
  expect(evaluate(parseFormula("=" + body), () => null)).toEqual({ error: "#VALUE!" });
});

it("keeps lookup labels distinct from calculation errors through references", () => {
  const expr = parseFormula('=A1&" example"');
  expect(evaluate(expr, () => "#REF!")).toBe("#REF! example");
  expect(evaluate(expr, () => ({ error: "#REF!" }))).toEqual({ error: "#REF!" });
  expect(evaluate(parseFormula("=A1"), () => "#REF!")).toBe("#REF!");
  expect(evaluate(parseFormula('=0.1+0.2&""'), () => null)).toBe("0.3");
  expect(evaluate(parseFormula('=" -1.25e2 "*2'), () => null)).toBe(-250);
});

it("keeps both endpoints on the qualified sheet across whitespace", () => {
  const expr = parseFormula("=SUM('Other site'!B2 : B4)", "local");
  expect(expr).toMatchObject({ args: [{ kind: "range", start: { sheetId: "Other site", coord: "B2" },
    end: { sheetId: "Other site", coord: "B4" } }] });
});

it.each(["B02", "$B$02"])("looks up the canonical row of %s", address => {
  expect(evaluate(parseFormula("=" + address + "+1"), ref => ref.coord === "B2" ? 14 : null)).toBe(15);
});

it("keeps text intact under unary plus", () => {
  expect(evaluate(parseFormula('=+"abc"'), () => null)).toBe("abc");
});
