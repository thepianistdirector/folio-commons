#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const questId = process.argv[2];

function listJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listJsonFiles(full));
    else if (entry.name.endsWith(".json")) out.push(full);
  }
  return out;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

const errors = [];

if (questId === "FC-Q01") {
  const dir = path.join(root, "fixtures", "formulas");
  const files = listJsonFiles(dir);
  if (files.length === 0) {
    errors.push("Missing JSON fixtures under fixtures/formulas/");
  } else {
    let combined = "";
    for (const f of files) {
      try {
        combined += JSON.stringify(readJson(f));
      } catch (err) {
        errors.push(`Invalid JSON in ${path.relative(root, f)}: ${err.message}`);
      }
    }
    for (const token of ["#CYCLE!", "#REF!", "#UNSUPPORTED!", "SUM"]) {
      if (!combined.includes(token)) {
        errors.push(`fixtures/formulas/ must include a case covering "${token}"`);
      }
    }
  }
} else if (questId === "FC-Q02") {
  const dir = path.join(root, "fixtures", "conflicts");
  const files = listJsonFiles(dir);
  if (files.length < 3) {
    errors.push("fixtures/conflicts/ must contain at least 3 JSON conflict scenarios");
  }
  for (const f of files) {
    try {
      readJson(f);
    } catch (err) {
      errors.push(`Invalid JSON in ${path.relative(root, f)}: ${err.message}`);
    }
  }
  if (!fs.existsSync(path.join(root, "fixtures", "README.md"))) {
    errors.push("Missing fixtures/README.md documenting conflict fixtures");
  }
} else if (questId === "FC-Q03") {
  const schemaFile = path.join(root, "schemas", "folio-package.v1.schema.json");
  if (!fs.existsSync(schemaFile)) {
    errors.push("Missing schemas/folio-package.v1.schema.json");
  } else {
    try {
      readJson(schemaFile);
    } catch (err) {
      errors.push(`Invalid JSON in schemas/folio-package.v1.schema.json: ${err.message}`);
    }
  }
  const pkgFiles = listJsonFiles(path.join(root, "fixtures", "packages"));
  if (pkgFiles.length < 3) {
    errors.push("fixtures/packages/ must include at least 3 JSON samples (1 valid + 2 invalid)");
  }
  for (const f of pkgFiles) {
    try {
      readJson(f);
    } catch (err) {
      errors.push(`Invalid JSON in ${path.relative(root, f)}: ${err.message}`);
    }
  }
} else if (questId === "FC-Q09") {
  const matrixFile = path.join(root, "fixtures", "office", "compatibility-matrix.json");
  if (!fs.existsSync(matrixFile)) {
    errors.push("Missing fixtures/office/compatibility-matrix.json");
  } else {
    try {
      const raw = JSON.stringify(readJson(matrixFile));
      for (const fmt of [".xlsx", ".docx", ".pptx"]) {
        if (!raw.includes(fmt)) {
          errors.push(`compatibility-matrix.json must cover ${fmt}`);
        }
      }
    } catch (err) {
      errors.push(`Invalid JSON in fixtures/office/compatibility-matrix.json: ${err.message}`);
    }
  }
} else {
  console.error("Usage: node scripts/check-quest-deliverables.mjs <FC-Q01|FC-Q02|FC-Q03|FC-Q09>");
  process.exit(2);
}

if (errors.length > 0) {
  console.error(`Quest ${questId} deliverable check FAILED:`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`Quest ${questId} deliverable check PASSED.`);
