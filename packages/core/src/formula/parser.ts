import { parseFormulaReferences } from "../provenance.js";
import type { Address, FormulaError, FormulaNode } from "./ast.js";
import { InvalidFormula, tokenize, type Token } from "./tokenizer.js";

const precedence = new Map([
  ["=", 1], ["<>", 1], ["<", 1], [">", 1], ["<=", 1], [">=", 1],
  ["&", 2], ["+", 3], ["-", 3], ["*", 4], ["/", 4], ["^", 5],
]);

function address(token: Token, sheet: string): Address {
  const ref = parseFormulaReferences("=" + token.text, sheet).references[0];
  if (token.kind !== "address" || !ref) throw new InvalidFormula(token.offset);
  const coord = token.text.slice(token.text.lastIndexOf("!") + 1);
  return {
    sheetId: ref.sheetId, coord: ref.start.replace(/^([A-Z]+)0+/, "$1"), fixedColumn: coord.startsWith("$"),
    fixedRow: /\$\d+$/.test(coord),
  };
}

export function parseFormula(raw: string, defaultSheetId = ""): FormulaNode | FormulaError {
  try {
    const tokens = tokenize(raw);
    let cursor = 0;
    const peek = () => tokens[cursor]!;
    function take(text: string) {
      if (peek().text !== text) return false;
      cursor++;
      return true;
    }
    function requireClose() {
      if (!take(")")) throw new InvalidFormula(peek().offset);
    }
    function primary(depth: number): FormulaNode {
      const token = tokens[cursor++]!;
      const { text, kind, offset } = token;
      if (kind === "number" && Number.isFinite(Number(text))) return { kind, value: Number(text) };
      if (kind === "string") return { kind, value: text.slice(1, -1).replaceAll('""', '"') };
      if (kind === "address") {
        const start = address(token, defaultSheetId);
        if (!take(":")) return { kind: "reference", ref: start };
        const last = tokens[cursor++]!;
        const end = address(last, start.sheetId);
        if (start.sheetId !== end.sheetId) throw new InvalidFormula(last.offset);
        return { kind: "range", start, end };
      }
      if (text === "+" || text === "-") return { kind: "unary", op: text, operand: expression(6, depth + 1) };
      if (text === "(") {
        const node = expression(1, depth + 1);
        requireClose();
        return node;
      }
      if (kind === "word") {
        const name = text.toUpperCase();
        if (take("(")) {
          const args: FormulaNode[] = [];
          if (!take(")")) {
            do { args.push(expression(1, depth + 1)); } while (take(","));
            requireClose();
          }
          return { kind: "call", name, args };
        }
        if (name === "TRUE" || name === "FALSE") return { kind: "boolean", value: name === "TRUE" };
      }
      throw new InvalidFormula(offset);
    }
    function expression(min: number, depth: number): FormulaNode {
      if (depth > 128) throw new InvalidFormula(peek().offset);
      let left = primary(depth);
      while (true) {
        const op = peek().text;
        const rank = precedence.get(op);
        if (!rank || rank < min) return left;
        cursor++;
        left = { kind: "binary", op, left, right: expression(rank + 1, depth + 1) };
      }
    }
    const root = expression(1, 0);
    if (peek().kind !== "end") throw new InvalidFormula(peek().offset);
    return root;
  } catch (error) {
    if (!(error instanceof InvalidFormula)) throw error;
    return { kind: "error", code: "#PARSE!", offset: error.offset };
  }
}
