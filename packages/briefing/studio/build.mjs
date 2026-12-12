import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const { outputFiles } = await build({
  entryPoints: ["packages/briefing/studio/app.js"], bundle: true, write: false, target: "es2022",
});
const page = read("index.html").replace("/* styles */", () => read("style.css"))
  .replace("/* editor */", () => outputFiles[0].text);
mkdirSync("dist", { recursive: true });
writeFileSync("dist/studio.html", page);
console.log("Open dist/studio.html in a modern browser.");
