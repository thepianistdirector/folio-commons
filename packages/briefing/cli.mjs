import { readFileSync } from "node:fs";
import { execute } from "../../dist/briefing/src/operations.js";
import { readCopy } from "../../dist/briefing/src/reader.js";

try {
  const [file, operation, raw = "{}", extra] = process.argv.slice(2);
  if (!file || !operation || extra) throw new Error();
  const copy = readCopy(new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(file)));
  const args = JSON.parse(raw);
  if (!args || typeof args !== "object" || Array.isArray(args) || "operation" in args) throw new Error();
  const result = execute(copy, { operation, ...args }, operation === "propose" ? "propose" : "read");
  console.log(JSON.stringify(result, null, 2));
} catch {
  console.error("Check the reader file, operation and arguments. No changes made.");
  process.exitCode = 1;
}
