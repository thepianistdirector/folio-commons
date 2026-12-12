import type { CellValue } from "../types.js";

function numberFormat(digits: number, useGrouping = false, style: "decimal" | "currency" | "percent" = "decimal") {
  return new Intl.NumberFormat("en-US", {
    style, currency: "USD", useGrouping,
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  });
}

const formats = new Map([
  ["0", numberFormat(0)],
  ["0.0", numberFormat(1)],
  ["#,##0", numberFormat(0, true)],
  ["#,##0.00", numberFormat(2, true)],
  ["0%", numberFormat(0, false, "percent")],
  ["0.0%", numberFormat(1, false, "percent")],
  ["$#,##0", numberFormat(0, true, "currency")],
  ["$#,##0.00", numberFormat(2, true, "currency")],
]);

/** Fixed en-US display. Do not coerce blanks, labels or error codes into numbers. */
export function formatValue(value: CellValue, format?: string) {
  const formatter = format ? formats.get(format) : undefined;
  return {
    text: formatter && typeof value === "number" ? formatter.format(value)
      : typeof value === "boolean" ? String(value).toUpperCase() : String(value ?? ""),
    warning: Boolean(format && !formatter),
  };
}
