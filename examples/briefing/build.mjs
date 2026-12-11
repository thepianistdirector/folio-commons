import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const { outputFiles } = await build({
  entryPoints: ["examples/briefing/app.js"], bundle: true, write: false, target: "es2022",
});
const page = readFileSync("examples/briefing/index.html", "utf8");
mkdirSync("dist", { recursive: true });
writeFileSync("dist/briefing.html", page.replace("/* application */", () => outputFiles[0].text));
console.log("Open dist/briefing.html in a modern browser.");
