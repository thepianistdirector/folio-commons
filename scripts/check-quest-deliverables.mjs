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

function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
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
        const doc = readJson(f);
        if (!isPlainObject(doc) || Object.keys(doc).length === 0) {
          errors.push(`${path.relative(root, f)} must be a non-empty JSON object`);
        }
        combined += JSON.stringify(doc);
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
    const rel = path.relative(root, f);
    try {
      const scenario = readJson(f);
      if (!isPlainObject(scenario)) {
        errors.push(`${rel} must be a JSON object`);
        continue;
      }
      if (scenario.baseRevision === undefined && scenario.base_revision === undefined) {
        errors.push(`${rel} must specify baseRevision (or base_revision)`);
      }
      if (!Array.isArray(scenario.operations) || scenario.operations.length === 0) {
        errors.push(`${rel} must specify a non-empty "operations" array`);
      }
      const outcome = scenario.expected ?? scenario.expectedOutcome ?? scenario.expected_outcome;
      if (!isPlainObject(outcome) || Object.keys(outcome).length === 0) {
        errors.push(`${rel} must specify a non-empty "expected" (or "expected_outcome") object`);
      }
    } catch (err) {
      errors.push(`Invalid JSON in ${rel}: ${err.message}`);
    }
  }
  const readmePath = path.join(root, "fixtures", "README.md");
  if (!fs.existsSync(readmePath)) {
    errors.push("Missing fixtures/README.md documenting conflict fixtures");
  } else {
    const text = fs.readFileSync(readmePath, "utf8").trim();
    if (text.length === 0 || !text.toLowerCase().includes("conflict")) {
      errors.push("fixtures/README.md must be non-empty and document conflict fixtures");
    }
  }
} else if (questId === "FC-Q03") {
  const schemaFile = path.join(root, "schemas", "folio-package.v1.schema.json");
  if (!fs.existsSync(schemaFile)) {
    errors.push("Missing schemas/folio-package.v1.schema.json");
  } else {
    try {
      const schema = readJson(schemaFile);
      if (!isPlainObject(schema) || typeof schema.$schema !== "string" || !isPlainObject(schema.properties)) {
        errors.push("schemas/folio-package.v1.schema.json must define $schema and properties");
      }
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
      const sample = readJson(f);
      if (!isPlainObject(sample) || Object.keys(sample).length === 0) {
        errors.push(`${path.relative(root, f)} must be a non-empty JSON object`);
      }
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
      const matrix = readJson(matrixFile);
      if (!isPlainObject(matrix)) {
        errors.push("fixtures/office/compatibility-matrix.json must be a JSON object");
      } else {
        const raw = JSON.stringify(matrix);
        for (const fmt of [".xlsx", ".docx", ".pptx"]) {
          if (!raw.includes(fmt)) {
            errors.push(`compatibility-matrix.json must cover ${fmt}`);
          }
        }
        const unsupported = matrix.unsupported ?? matrix.unsupported_features ?? matrix.unsupportedFeatures;
        if (!Array.isArray(unsupported) || unsupported.length === 0) {
          errors.push("compatibility-matrix.json must list non-empty unsupported_features with diagnostic codes");
        } else {
          for (const [idx, item] of unsupported.entries()) {
            const code = item?.diagnostic_code ?? item?.diagnosticCode;
            if (!isPlainObject(item) || typeof code !== "string" || code.trim().length === 0) {
              errors.push(`compatibility-matrix.json unsupported entry [${idx}] must define a non-empty diagnostic_code`);
            }
          }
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
