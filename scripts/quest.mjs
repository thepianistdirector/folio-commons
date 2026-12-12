import { activeTasks } from "./active-tasks.mjs";
import { readFileSync } from "node:fs";

const read = name => JSON.parse(readFileSync(new URL(`../tanduna/${name}.json`, import.meta.url), "utf8"));
const plan = read("quarter-plan");
const q = read("quests").quests.find(item => item.id === process.argv[2]);
if (!q) {
  console.error("Supply a current quest ID, for example FC-Q01.");
  process.exit(1);
}
let task;
try {
  task = activeTasks(plan)[q.id];
  if (!task) throw new Error("Missing published task for " + q.id);
} catch (error) {
  console.error("Quest lookup failed: " + error.message);
  process.exit(1);
}
console.log([
  `${q.id} · ${q.title}`,
  `https://tanduna.com/projects/folio-commons/quests/${task}`,
  `https://github.com/thepianistdirector/folio-commons/issues/${q.issue}`,
  q.objective,
  `Prerequisites · ${q.depends_on.join(", ") || "None. Check the live claim."}`,
  `First check · ${q.first_check}`,
  `Change only · ${q.scope_paths.join(", ")}`,
  `Outside scope · ${q.excludes}`,
  `Budget · ${q.max_changed_lines} changed lines`,
  ...q.instructions.map((s, i) => `${i + 1}. ${s}`),
  ...q.acceptance_criteria.map(s => `[ ] ${s}`),
  q.expected_deliverable,
  q.test_command,
].join("\n"));
