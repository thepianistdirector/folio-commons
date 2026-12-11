import type { CellRef } from "../types.js";

export interface Address extends CellRef {
  fixedColumn: boolean;
  fixedRow: boolean;
}

export type FormulaNode =
  | { kind: "number"; value: number }
  | { kind: "string"; value: string }
  | { kind: "boolean"; value: boolean }
  | { kind: "reference"; ref: Address }
  | { kind: "range"; start: Address; end: Address }
  | { kind: "call"; name: string; args: FormulaNode[] }
  | { kind: "unary"; op: "-" | "+"; operand: FormulaNode }
  | { kind: "binary"; op: string; left: FormulaNode; right: FormulaNode };

export interface FormulaError {
  kind: "error";
  code: "#PARSE!";
  offset: number;
}
