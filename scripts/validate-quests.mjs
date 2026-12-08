#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const questsPath = path.join(root, "tanduna", "quests.json");

if (!fs.existsSync(questsPath)) {
  console.error("Quest validation FAILED: missing tanduna/quests.json");
  process.exit(1);
}

let data;
try {
  data = JSON.parse(fs.readFileSync(questsPath, "utf8"));
} catch (err) {
  console.error(`Quest validation FAILED: invalid JSON: ${err.message}`);
  process.exit(1);
}

const errors = [];
if (data.project !== "folio-commons") {
  errors.push('Top-level "project" must be "folio-commons"');
}
if (data.license !== "AGPL-3.0") {
  errors.push('Top-level "license" must be "AGPL-3.0"');
}
if (!Array.isArray(data.quests) || data.quests.length < 6 || data.quests.length > 12) {
  errors.push('Top-level "quests" must be an array of 6 to 12 quests');
}

const validDifficulties = new Set(["beginner", "intermediate", "advanced"]);
const validReadiness = new Set(["ready", "blocked_on_dependencies"]);
const requiredStringFields = [
  "id",
  "title",
  "milestone",
  "readiness",
  "objective",
  "test_command",
  "expected_deliverable",
  "difficulty",
];
const requiredArrayFields = ["acceptance_criteria", "scope_paths", "depends_on", "labels"];

const seenIds = new Set();
const questMap = new Map();

for (const q of data.quests ?? []) {
  const prefix = q?.id ? `Quest ${q.id}` : "Unnamed quest";
  for (const field of requiredStringFields) {
    if (typeof q?.[field] !== "string" || q[field].trim().length === 0) {
      errors.push(`${prefix}: missing non-empty string field "${field}"`);
    }
  }
  for (const field of requiredArrayFields) {
    if (!Array.isArray(q?.[field])) {
      errors.push(`${prefix}: field "${field}" must be an array`);
    }
  }
  if (Array.isArray(q?.acceptance_criteria) && q.acceptance_criteria.length < 2) {
    errors.push(`${prefix}: must have at least 2 acceptance_criteria`);
  }
  if (Array.isArray(q?.scope_paths) && q.scope_paths.length < 1) {
    errors.push(`${prefix}: must specify at least 1 scope_paths entry`);
  }
  if (q?.difficulty && !validDifficulties.has(q.difficulty)) {
    errors.push(`${prefix}: invalid difficulty "${q.difficulty}"`);
  }
  if (q?.readiness && !validReadiness.has(q.readiness)) {
    errors.push(`${prefix}: invalid readiness "${q.readiness}"`);
  }
  if (Array.isArray(q?.labels) && !q.labels.includes("quest")) {
    errors.push(`${prefix}: labels must include "quest"`);
  }
  if (q?.id) {
    if (seenIds.has(q.id)) {
      errors.push(`Duplicate quest id: ${q.id}`);
    }
    seenIds.add(q.id);
    questMap.set(q.id, q);
  }
}

for (const q of data.quests ?? []) {
  for (const dep of q?.depends_on ?? []) {
    if (!questMap.has(dep)) {
      errors.push(`Quest ${q.id}: unknown dependency "${dep}"`);
    }
  }
}

const visiting = new Set();
const visited = new Set();
function hasCycle(id) {
  if (visiting.has(id)) return true;
  if (visited.has(id)) return false;
  visiting.add(id);
  const q = questMap.get(id);
  for (const dep of q?.depends_on ?? []) {
    if (questMap.has(dep) && hasCycle(dep)) return true;
  }
  visiting.delete(id);
  visited.add(id);
  return false;
}

for (const id of questMap.keys()) {
  if (hasCycle(id)) {
    errors.push(`Dependency cycle detected involving quest ${id}`);
  }
}

if (errors.length > 0) {
  console.error("Quest validation FAILED:");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`Quest validation PASSED (${data.quests.length} quests verified, DAG acyclic).`);
