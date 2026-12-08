#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { checkRoadmap } from "./validate-roadmap.mjs";

const root = process.cwd();
const errors = [];

const requiredFiles = [
  "README.md",
  "ROADMAP.md",
  "AGENTS.md",
  "CONTRIBUTING.md",
  "PROGRESS.md",
  "BLOCKERS.md",
  "LICENSE",
  "project-plan.json",
  "task-contracts.json",
  ".github/review-models.json",
  "tanduna/roadmap.json",
];

for (const rel of requiredFiles) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    errors.push(`Missing required file: ${rel}`);
  }
}

const licensePath = path.join(root, "LICENSE");
if (fs.existsSync(licensePath)) {
  const license = fs.readFileSync(licensePath, "utf8");
  if (!license.includes("GNU AFFERO GENERAL PUBLIC LICENSE") || !license.includes("Version 3, 19 November 2007")) {
    errors.push("LICENSE does not contain the GNU AGPL-3.0 header");
  }
}

const jsonFiles = [
  "project-plan.json",
  "task-contracts.json",
  ".github/review-models.json",
  "tanduna/quests.json",
  "tanduna/roadmap.json",
];

for (const rel of jsonFiles) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) continue;
  try {
    JSON.parse(fs.readFileSync(full, "utf8"));
  } catch (err) {
    errors.push(`Invalid JSON in ${rel}: ${err.message}`);
  }
}

const roadmapPath = path.join(root, "tanduna/roadmap.json");
if (fs.existsSync(roadmapPath)) {
  try {
    for (const e of checkRoadmap(JSON.parse(fs.readFileSync(roadmapPath, "utf8")))) errors.push(`tanduna/roadmap.json: ${e}`);
  } catch {
    // Invalid JSON is already reported above.
  }
}

const mdFiles = [
  "README.md",
  "ROADMAP.md",
  "AGENTS.md",
  "CONTRIBUTING.md",
  "PROGRESS.md",
  "BLOCKERS.md",
];

const linkRegex = /\[[^\]]+\]\(([^)]+)\)/g;
for (const rel of mdFiles) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) continue;
  const content = fs.readFileSync(full, "utf8");
  for (const match of content.matchAll(linkRegex)) {
    const rawTarget = match[1].trim().split(/\s+/)[0];
    if (
      rawTarget.startsWith("http://") ||
      rawTarget.startsWith("https://") ||
      rawTarget.startsWith("mailto:") ||
      rawTarget.startsWith("#")
    ) {
      continue;
    }
    const targetPath = rawTarget.split("#")[0];
    if (!targetPath) continue;
    const resolved = path.resolve(path.dirname(full), targetPath);
    if (!fs.existsSync(resolved)) {
      errors.push(`Broken local link in ${rel}: ${rawTarget}`);
    }
  }
}

if (errors.length > 0) {
  console.error("Repository validation FAILED:");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`Repository validation PASSED (${requiredFiles.length} required files, JSON, roadmap shape, AGPL-3.0 header, local links).`);
