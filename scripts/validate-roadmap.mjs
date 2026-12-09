#!/usr/bin/env node
// Checks tanduna/roadmap.json against the shape Tanduna's project roadmap accepts.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const HORIZONS = ["12 months", "3 years", "5 years"];
const STATUSES = ["now", "next", "later"];

function str(errors, where, value, max) {
  if (typeof value !== "string" || value.trim() === "") errors.push(`${where} must be a non-empty string`);
  else if (value.length > max) errors.push(`${where} is ${value.length} chars (max ${max})`);
}

function goals(errors, where, value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 8) {
    errors.push(`${where}.goals must be an array of 1 to 8 entries`);
    return;
  }
  value.forEach((g, i) => str(errors, `${where}.goals[${i}]`, g, 240));
}

function onlyKeys(errors, where, obj, keys) {
  for (const k of Object.keys(obj)) if (!keys.includes(k)) errors.push(`${where} has unexpected key "${k}"`);
}

export function checkRoadmap(doc) {
  const errors = [];
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return ["roadmap must be a JSON object"];
  onlyKeys(errors, "roadmap", doc, ["vision", "horizons", "quarters"]);
  str(errors, "vision", doc.vision, 1200);

  if (!Array.isArray(doc.horizons) || doc.horizons.length !== HORIZONS.length) {
    errors.push(`horizons must have exactly ${HORIZONS.length} entries (${HORIZONS.join(", ")})`);
  } else {
    doc.horizons.forEach((h, i) => {
      const where = `horizons[${i}]`;
      onlyKeys(errors, where, h, ["label", "summary", "goals"]);
      if (h.label !== HORIZONS[i]) errors.push(`${where}.label must be "${HORIZONS[i]}"`);
      str(errors, `${where}.summary`, h.summary, 800);
      goals(errors, where, h.goals);
    });
  }

  if (!Array.isArray(doc.quarters) || doc.quarters.length !== 4) {
    errors.push("quarters must have exactly 4 entries");
  } else {
    let seenNow = 0;
    doc.quarters.forEach((q, i) => {
      const where = `quarters[${i}]`;
      onlyKeys(errors, where, q, ["label", "status", "theme", "summary", "goals"]);
      str(errors, `${where}.label`, q.label, 80);
      if (!STATUSES.includes(q.status)) errors.push(`${where}.status must be one of ${STATUSES.join(", ")}`);
      if (q.status === "now") seenNow += 1;
      str(errors, `${where}.theme`, q.theme, 120);
      str(errors, `${where}.summary`, q.summary, 800);
      goals(errors, where, q.goals);
    });
    if (seenNow !== 1) errors.push(`exactly one quarter must have status "now" (found ${seenNow})`);
  }
  return errors;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const file = path.join(process.cwd(), "tanduna", "roadmap.json");
  let errors;
  try {
    errors = checkRoadmap(JSON.parse(fs.readFileSync(file, "utf8")));
  } catch (err) {
    errors = [`cannot read tanduna/roadmap.json: ${err.message}`];
  }
  if (errors.length) {
    console.error("Roadmap validation FAILED:");
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log("Roadmap validation PASSED (vision, 3 horizons, 4 quarters).");
}
