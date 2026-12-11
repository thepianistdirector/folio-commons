import { expect, it } from "vitest";
import { formatValue } from "../src/views/format.js";

// Each row checks plain, grouped, currency and percentage formats at both precisions.
const cases: [number, string, string, string, string, string][] = [
  [0, "0", "0.0", "0.00", "0%", "0.0%"],
  [1, "1", "1.0", "1.00", "100%", "100.0%"],
  [-1, "-1", "-1.0", "-1.00", "-100%", "-100.0%"],
  [0.5, "1", "0.5", "0.50", "50%", "50.0%"],
  [-0.5, "-1", "-0.5", "-0.50", "-50%", "-50.0%"],
  [1.25, "1", "1.3", "1.25", "125%", "125.0%"],
  [-1.25, "-1", "-1.3", "-1.25", "-125%", "-125.0%"],
  [0.125, "0", "0.1", "0.13", "13%", "12.5%"],
  [1.005, "1", "1.0", "1.01", "101%", "100.5%"],
  [2.345, "2", "2.3", "2.35", "235%", "234.5%"],
  [9.999, "10", "10.0", "10.00", "1000%", "999.9%"],
  [12, "12", "12.0", "12.00", "1200%", "1200.0%"],
  [14, "14", "14.0", "14.00", "1400%", "1400.0%"],
  [1204, "1,204", "1204.0", "1,204.00", "120400%", "120400.0%"],
  [-1204.5, "-1,205", "-1204.5", "-1,204.50", "-120450%", "-120450.0%"],
];

it.each(cases)("renders %s consistently", (n, units, tenths, cents, pct, pct1) => {
  const money = (s: string) => s.replace(/^-?/, sign => sign + "$");
  for (const [format, text] of Object.entries({
    "0": units.replaceAll(",", ""), "0.0": tenths, "#,##0": units, "#,##0.00": cents,
    "$#,##0": money(units), "$#,##0.00": money(cents), "0%": pct, "0.0%": pct1,
  })) expect(formatValue(n, format)).toEqual({ text, warning: false });
});

it("retains unformatted values and flags unsupported formats", () => {
  expect(formatValue(false).text).toBe("false");
  expect(formatValue(null).text).toBe("");
  expect(formatValue("#CYCLE!", "0.0").text).toBe("#CYCLE!");
  expect(formatValue(14, "0 visits")).toEqual({ text: "14", warning: true });
  expect(formatValue(1, "constructor").warning).toBe(true);
});
