import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { activeTasks } from "./active-tasks.mjs";

const plan = JSON.parse(readFileSync(new URL("../tanduna/quarter-plan.json", import.meta.url), "utf8"));

test("a second publication cannot shadow a foundation task", () => {
  const overlap = structuredClone(plan);
  overlap.foundationTaskIds["FC-Q05"] = "first";
  assert.throws(() => activeTasks(overlap), /Overlapping publication key FC-Q05/);
});

test("the local demo order accounts for each published task exactly once", () => {
  const tasks = activeTasks(plan);
  const local = plan.waves.flatMap(w => w.quests);
  assert.deepEqual(local.sort(), Object.keys(tasks).sort());
  const { foundation, consolidated } = plan.publishedWaves;
  assert.deepEqual(foundation.flat().sort(), Object.keys(plan.foundationTaskIds).sort());
  assert.deepEqual(consolidated.flat().sort(), Object.keys(plan.tandunaPublication.taskIds).sort());
  assert.ok(consolidated[4].includes("FC-Q65"));
  assert.ok(plan.waves[5].quests.includes("FC-Q65"));
});
