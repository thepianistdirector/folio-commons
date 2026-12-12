import type { CellErrorCode, CellRef, CellValue } from "../types.js";
import type { FormulaError, FormulaNode } from "../formula/ast.js";

export type Evaluation = CellValue | { error: CellErrorCode | "#VALUE!" };
type Lookup = (ref: CellRef) => Evaluation;
const failure = (error: CellErrorCode | "#VALUE!") => ({ error });
const numeric = (n: number) => Number.isFinite(n) ? n : failure("#UNSUPPORTED!");
const text = (v: CellValue) => typeof v === "boolean" ? String(v).toUpperCase()
  : typeof v === "number" ? String(Number(v.toPrecision(15))) : String(v ?? "");

// Blank cells use null. Empty labels, hex strings and whitespace are not decimal inputs.
function decimal(v: CellValue) {
  if (typeof v === "string" && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim())) return NaN;
  return Number(v);
}

function compare(a: CellValue, b: CellValue) {
  const normalized = (v: CellValue, other: CellValue) =>
    typeof v === "string" ? v.toUpperCase() : v ?? (typeof other === "string" ? "" : typeof other === "boolean" ? false : 0);
  const x = normalized(a, b);
  const y = normalized(b, a);
  const rank = (v: typeof x) => typeof v === "number" ? 0 : typeof v === "string" ? 1 : 2;
  if (rank(x) !== rank(y)) return rank(x) - rank(y);
  return x === y ? 0 : x < y ? -1 : 1;
}

export function evaluate(node: FormulaNode | FormulaError, lookup: Lookup): Evaluation {
  switch (node.kind) {
    case "error": return failure(node.code);
    case "boolean": case "number": case "string": return node.value;
    case "reference": return lookup(node.ref);
    case "call": case "range": return failure("#UNSUPPORTED!");
    case "unary": {
      const v = evaluate(node.operand, lookup);
      if (v !== null && typeof v === "object") return v;
      if (node.op === "+") return v ?? 0;
      const number = decimal(v);
      if (!Number.isFinite(number)) return failure("#VALUE!");
      return -number;
    }
    case "binary": {
      const a = evaluate(node.left, lookup);
      if (a !== null && typeof a === "object") return a;
      const b = evaluate(node.right, lookup);
      if (b !== null && typeof b === "object") return b;
      switch (node.op) {
        case "&": return text(a) + text(b);
        case "+": case "-": case "*": case "/": case "^": {
          const x = decimal(a);
          const y = decimal(b);
          if (!Number.isFinite(x) || !Number.isFinite(y)) return failure("#VALUE!");
          if (node.op === "/") return y === 0 ? failure("#DIV/0!") : numeric(x / y);
          if (node.op === "^") return numeric(x ** y);
          if (node.op === "*") return numeric(x * y);
          return numeric(node.op === "+" ? x + y : x - y);
        }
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
