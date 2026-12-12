import { readFileSync } from "node:fs";
import { officePack } from "../../dist/briefing/src/office.js";
import { readCopy } from "../../dist/briefing/src/reader.js";

try {
  const [file, ...extra] = process.argv.slice(2);
  if (!file || extra.length || process.stdout.isTTY) throw new Error();
  process.stdout.write(officePack(readCopy(readFileSync(file, "utf8"))));
} catch {
  console.error("Pass one reader file and redirect the ZIP output to a new file.");
  process.exitCode = 1;
}
