import { expect, it } from "vitest";
import { evaluate, parseFormula } from "../src/index.js";

const examples: [string, unknown][] = [
  ["1+2*3",7], ["(1+2)*3",9], ["-2^2",4], ["2^3^2",64], ["2^-2",0.25],
  ["1/0","#DIV/0!"], ["4-1",3], ["3/2",1.5], ["1.2E2 + .5",120.5],
  ["1=1",true], ["2<>1",true], ["1<2",true], ["3>4",false], ["2>=2",true], ["2<=1",false],
  ['"A"="a"',true], ['"a""b"&2','a"b2'], ["TRUE+2",3], ["FALSE&TRUE","FALSETRUE"],
  ['"3"*4',12], ["B2+1",1], ['B2&"visits"',"visits"], ["B2=0",true],
  ["A1*2",28], ["'Other sheet'!$A$1",12], ["A2+1","#REF!"], ["1&A2","#REF!"],
  ["A1:A2","#UNSUPPORTED!"], ["SUM(A1:A2)","#UNSUPPORTED!"], ["1+","#PARSE!"],
];
it.each(examples)("evaluates =%s", (body, expected) => {
  const node = parseFormula("=" + body, "rounds");
  expect(evaluate(node, ref => ref.sheetId === "Other sheet" ? 12 :
    ref.coord === "A1" ? 14 : ref.coord === "A2" ? "#REF!" : null)).toBe(expected);
});

it("keeps quoted error labels as text", () => {
  expect(evaluate(parseFormula('="#REF!"&" example"'), () => null)).toBe("#REF! example");
});
