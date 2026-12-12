#!/usr/bin/env node
import assert from "node:assert/strict";
import { activeTasks } from "./active-tasks.mjs";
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
if (!Array.isArray(data.quests) || data.quests.length < 6 || data.quests.length > 80) {
  errors.push('Top-level "quests" must be an array of 6 to 80 quests');
}

// Waves: ordered, each with an id, a human name and a one-sentence outcome.
const waveIndex = new Map();
if (!Array.isArray(data.waves) || data.waves.length === 0) {
  errors.push('Top-level "waves" must be a non-empty array');
} else {
  data.waves.forEach((w, i) => {
    for (const field of ["id", "name", "window", "outcome"]) {
      if (typeof w?.[field] !== "string" || w[field].trim().length === 0) {
        errors.push(`Wave #${i + 1}: missing non-empty string field "${field}"`);
      }
    }
    if (typeof w?.name === "string" && w.name.length > 80) {
      errors.push(`Wave ${w.id}: name must be at most 80 characters`);
    }
    if (w?.id) {
      if (waveIndex.has(w.id)) errors.push(`Duplicate wave id: ${w.id}`);
      waveIndex.set(w.id, i);
    }
  });
}

const validDifficulties = new Set(["beginner", "intermediate", "advanced"]);
const validReadiness = new Set(["ready", "blocked_on_dependencies"]);
const validSizes = new Set(["S", "M", "L"]);
const requiredStringFields = [
  "id",
  "title",
  "milestone",
  "readiness",
  "objective",
  "test_command",
  "expected_deliverable",
  "difficulty",
  "wave",
  "size",
];
const requiredArrayFields = ["acceptance_criteria", "scope_paths", "depends_on", "labels", "instructions"];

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
    } else if (q[field].some((item) => typeof item !== "string" || item.trim().length === 0)) {
      errors.push(`${prefix}: every entry of "${field}" must be a non-empty string`);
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
  if (Array.isArray(q?.depends_on) && q?.readiness) {
    const expected = q.depends_on.length === 0 ? "ready" : "blocked_on_dependencies";
    if (q.readiness !== expected) {
      errors.push(`${prefix}: readiness must be "${expected}" for ${q.depends_on.length} dependencies`);
    }
  }
  if (q?.size && !validSizes.has(q.size)) {
    errors.push(`${prefix}: invalid size "${q.size}"`);
  }
  if (q?.wave && !waveIndex.has(q.wave)) {
    errors.push(`${prefix}: unknown wave "${q.wave}"`);
  }
  if (Array.isArray(q?.instructions) && (q.instructions.length < 1 || q.instructions.some((s) => typeof s !== "string" || s.trim().length === 0))) {
    errors.push(`${prefix}: instructions must be a non-empty array of non-empty strings`);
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
    } else if (waveIndex.has(q.wave) && waveIndex.has(questMap.get(dep).wave) && waveIndex.get(questMap.get(dep).wave) > waveIndex.get(q.wave)) {
      errors.push(`Quest ${q.id}: depends on ${dep}, which is in a later wave`);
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

const plan = JSON.parse(fs.readFileSync("tanduna/quarter-plan.json", "utf8"));
// Regression fixture. Neither publication may silently shadow the other.
assert.throws(() => activeTasks({
  foundationTaskIds: { "FC-Q05": "first" },
  tandunaPublication: { taskIds: { "FC-Q05": "second" } },
}), /Overlapping publication key FC-Q05/);
const published = activeTasks(plan);
const archived = new Set(Object.values(plan.supersededPublication.taskIds));
const ids = new Set();
const issues = new Set();
if (Object.keys(published).length !== seenIds.size || plan.waves.length !== data.waves.length) {
  errors.push("Publication or wave count differs from the active catalog");
}
for (const [i, w] of data.waves.entries()) {
  const group = plan.waves[i];
  const members = data.quests.filter(q => q.wave === w.id).map(q => q.id);
  if (!group || w.id !== group.id || w.name !== group.name || w.outcome !== group.outcome ||
      w.window !== [group.start, group.end].join("/") || members.join() !== group.quests.join()) {
    errors.push(`${w.id}: quarter plan and catalog disagree`);
  }
}
for (const q of data.quests) {
  const task = published[q.id];
  if (!/^tsk_[a-f0-9]{32}$/.test(task) || ids.has(task) || archived.has(task)) {
    errors.push(`${q.id}: missing, duplicate or retired task`);
  }
  ids.add(task);
  if (!Number.isInteger(q.issue) || q.issue <= 0 || issues.has(q.issue)) errors.push(`${q.id}: invalid issue`);
  issues.add(q.issue);
  if (!Number.isInteger(q.max_changed_lines) || q.max_changed_lines <= 0 ||
      !q.first_check?.trim() || !q.excludes?.trim()) errors.push(`${q.id}: incomplete review brief`);
  if (new Set(q.depends_on).size !== q.depends_on.length) errors.push(`${q.id}: duplicate dependency`);
}

if (errors.length > 0) {
  console.error("Quest validation FAILED:");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`Quest validation PASSED (${data.quests.length} quests verified, DAG acyclic).`);
