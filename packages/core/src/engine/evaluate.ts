import type { CellRef, CellValue } from "../types.js";
import type { FormulaError, FormulaNode } from "../formula/ast.js";

const errors = new Set<CellValue>(["#CYCLE!", "#REF!", "#UNSUPPORTED!", "#DIV/0!", "#PARSE!"]);
const failure = (code: string) => ({ code });
const numeric = (n: number) => Number.isFinite(n) ? n : failure("#UNSUPPORTED!");
const text = (v: CellValue) => typeof v === "boolean" ? String(v).toUpperCase() : String(v ?? "");

function compare(a: CellValue, b: CellValue) {
  const normalized = (v: CellValue, other: CellValue) =>
    typeof v === "string" ? v.toUpperCase() : v ?? (typeof other === "string" ? "" : typeof other === "boolean" ? false : 0);
  const x = normalized(a, b);
  const y = normalized(b, a);
  const rank = (v: typeof x) => typeof v === "number" ? 0 : typeof v === "string" ? 1 : 2;
  if (rank(x) !== rank(y)) return rank(x) - rank(y);
  return x === y ? 0 : x < y ? -1 : 1;
}

export function evaluate(node: FormulaNode | FormulaError, lookup: (ref: CellRef) => CellValue): CellValue {
  const result = visit(node, lookup);
  return result !== null && typeof result === "object" ? result.code : result;
}

function visit(node: FormulaNode | FormulaError, lookup: (ref: CellRef) => CellValue): CellValue | { code: string } {
  switch (node.kind) {
    case "error": return failure(node.code);
    case "boolean": case "number": case "string": return node.value;
    case "reference": {
      const value = lookup(node.ref);
      return typeof value === "string" && errors.has(value) ? failure(value) : value;
    }
    case "call": case "range": return failure("#UNSUPPORTED!");
    case "unary": {
      const v = visit(node.operand, lookup);
      return v !== null && typeof v === "object" ? v : numeric(node.op === "-" ? -Number(v) : Number(v));
    }
    case "binary": {
      const a = visit(node.left, lookup);
      if (a !== null && typeof a === "object") return a;
      const b = visit(node.right, lookup);
      if (b !== null && typeof b === "object") return b;
      switch (node.op) {
        case "&": return text(a) + text(b);
        case "+": return numeric(Number(a) + Number(b));
        case "-": return numeric(Number(a) - Number(b));
        case "*": return numeric(Number(a) * Number(b));
        case "/": return Number(b) === 0 ? failure("#DIV/0!") : numeric(Number(a) / Number(b));
        case "^": return numeric(Number(a) ** Number(b));
        case "=": return compare(a, b) === 0;
        case "<>": return compare(a, b) !== 0;
        case "<": return compare(a, b) < 0;
        case ">": return compare(a, b) > 0;
        case "<=": return compare(a, b) <= 0;
        case ">=": return compare(a, b) >= 0;
        default: return failure("#UNSUPPORTED!");
      }
    }
  }
}
