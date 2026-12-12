import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { assess, preflight, consume, verifyHistory } from "./review-bound.mjs";

const read = path => readFileSync(path, "utf8");
const workflow = read(".github/workflows/review-bound.yml");
const models = JSON.parse(read(".github/review-models.json")).models;
const astra = "gpt-6.3-astra", opus = "claude-opus-5-5", neon = "gemini-4-neon";
const sha = n => String(n).repeat(40);
const head = sha(4), base = sha(5), target = sha(6), trusted = sha(7);
const owner = { id: 123, type: "User", login: "fixture" };
const author = { author_model: astra, author_effort: "high", head_sha: head, base_sha: base };
const declaration = (id = astra, effort = "high") => "Built-by: " + id + "\nBuilt-by-effort: " + effort;
const approval = (reviewer_model, overrides = {}) => ({
  ...author, reviewer_model, effort: "high", round: 3, verdict: "APPROVE", ...overrides,
});
const pair = [approval(opus), approval(neon)];
const comment = record => ({
  user: owner, created_at: "date", updated_at: "date",
  body: "<!-- review-bound v" + (["BUILDER_FIXED", "AUTHOR"].includes(record.verdict) ? 2 : 1) + " -->\n```json\n" + JSON.stringify(record) + "\n```",
});
const data = (records = pair, overrides = {}) => ({
  head, base, body: declaration(), owner, models, comments: records.map(comment), ...overrides,
});
const check = (...args) => assess(data(...args));
const history = () => ({
  ...author, verdict: "BUILDER_FIXED", round: 3, builder_model: astra, builder_effort: "high",
  evidence_id: "a".repeat(16),
  rounds: [1, 2, 3].map(round => ({
    round, head_sha: sha(round), base_sha: base,
    opus: { reviewer_model: opus, effort: "high", verdict: "CHANGES" },
    astra: { reviewer_model: astra, effort: "high", verdict: "FINDINGS" },
    findings: ["F1"],
  })),
  corrections: [{ finding: "F1", change: "Preserve both input rows",
    before: { sha: sha(3), command: "npm test -- inputs", result: "FAIL", detail: "Row disappeared" },
    after: { sha: head, command: "npm test -- inputs", result: "PASS", detail: "Both rows retained" } }],
});

it("uses a default-branch consumer without PR code, archives, PR caches or pull_request_target", () => {
  expect(workflow).toContain("workflow_run:");
  expect(workflow).toContain("issue_comment:");
  expect(workflow).toContain("ref: ${{ github.sha }}");
  expect(workflow).not.toMatch(/pull_request_target|download-artifact|actions\/cache|npm |\.head\.ref/);
  expect(workflow).toContain("node scripts/review-bound.mjs consume");
});

it("admits exact models and sufficient effort in either role and preserves historical mappings", () => {
  expect(models).toEqual({ [opus]: "anthropic", [astra]: "openai", [neon]: "google",
    "gemini-4-neon-high": "google", "gemini-4-neon-medium": "google" });
  expect(check().state).toBe("success");
  for (const effort of ["high", "xhigh"]) {
    expect(check(pair.map(r => ({ ...r, author_effort: effort })), { body: declaration(astra, effort) }).state).toBe("success");
    const other = [astra, neon].map(id => approval(id, { author_model: opus, effort }));
    expect(check(other, { body: declaration(opus) }).state).toBe("success");
  }
  const old = "gpt-6.2-astra";
  const archived = { ...models, [old]: "openai" };
  delete archived[astra];
  expect(check(pair, { models: archived }).state).toBe("failure");
  const oldPair = pair.map(r => ({ ...r, author_model: old }));
  expect(check(oldPair, { body: declaration(old), models: archived }).state).toBe("success");
  for (const id of [old, "gpt-6", "GPT", "gpt-6.3-astra-high", "constructor", [astra]]) {
    expect(check(pair.map(r => ({ ...r, author_model: id })), { body: declaration(id) }).state).toBe("failure");
    expect(check([approval(id), pair[1]]).state).toBe("failure");
  }
});

it("blocks missing, partial, self, same-family, mixed round and superseded decisions", () => {
  for (const records of [[], [pair[0]], [approval(astra), pair[1]], [approval("gemini-4-neon-high"), pair[1]],
    [approval(opus, { round: 2 }), pair[1]], [...pair, approval(neon, { verdict: "CHANGES" })],
    [...pair, approval(opus, { effort: "low" })], [...pair, approval(opus, { round: 4 })]]) {
    expect(check(records).state).toBe("failure");
  }
});

it("refuses bad effort, stale bindings and body-only authorization", () => {
  for (const effort of [undefined, "low", "medium", "unknown", null, "high\nBuilt-by-effort: high"]) {
    expect(check([approval(opus, { effort }), pair[1]]).state).toBe("failure");
    expect(check([approval(opus, { author_effort: effort }), pair[1]]).state).toBe("failure");
  }
  for (const patch of [{ base_sha: target }, { head_sha: base }, { author_model: opus },
    { author_effort: "xhigh" }, { round: 0 }, { reviewer_model: "gemini-4-neon-medium" }]) {
    expect(check([approval(opus, patch), pair[1]]).state).toBe("failure");
  }
  for (const body of ["", "Built-by: " + astra, declaration() + "\nBuilt-by: " + opus,
    declaration() + "\nBuilt-by-effort: low", declaration(opus)]) expect(check(pair, { body }).state).toBe("failure");
  for (const bad of [{ user: { ...owner, id: 55 } }, { user: { ...owner, login: "other" } },
    { updated_at: "changed" }, { body: comment(pair[0]).body + "\nextra" }]) {
    expect(check(pair, { comments: [{ ...comment(pair[0]), ...bad }, comment(pair[1])] }).state).toBe("failure");
  }
});

it("recognizes three actual prior rounds without counting the builder or supplementary review as approval", () => {
  const fixed = history();
  expect(check([fixed])).toMatchObject({ state: "pending", route: "BUILDER_FIXED" });
  expect(check([fixed, pair[0]]).state).not.toBe("success");
  expect(check([fixed, ...pair])).toMatchObject({ state: "success", route: "BUILDER_FIXED" });
  expect(fixed.rounds[2].opus.verdict).toBe("CHANGES");
});

it("fails closed for missing provenance, changed reviewer identity and incomplete or unrelated fixes", () => {
  for (const breakIt of [
    f => f.rounds.pop(), f => f.rounds[1].round = 1, f => f.rounds[2].head_sha = head,
    f => f.rounds[0].opus.reviewer_model = neon, f => f.rounds[2].astra.effort = "medium",
    f => f.rounds[1].astra.verdict = "APPROVE", f => f.rounds[2].findings.push("F2"),
    f => f.rounds[1].findings = [], f => f.corrections = [], f => f.evidence_id = "",
    f => f.builder_model = opus, f => f.builder_effort = "low", f => f.corrections[0].change = "",
    f => f.corrections[0].before.result = "PASS", f => f.corrections[0].after.sha = base,
    f => f.corrections[0].before.sha = head, f => f.corrections[0].after.command = "other",
  ]) {
    const f = history();
    breakIt(f);
    expect(check([f, ...pair]).state).toBe("failure");
  }
});

it("checks ancestry and historical merge bases separately from attested test results", async () => {
  const fixed = history();
  const compare = async (a, b) => a === target ? base : a;
  await verifyHistory(fixed, target, compare);
  await expect(verifyHistory(fixed, target, async () => target)).rejects.toThrow();
  fixed.rounds[1].base_sha = sha(8);
  await expect(verifyHistory(fixed, target, compare)).rejects.toThrow();
});

const repository = { full_name: "thepianistdirector/folio-commons", default_branch: "main", owner };
const pr = { number: 9, state: "open", body: declaration(), head: { sha: head },
  base: { ref: "stack", repo: repository } };
const ci = { name: "CI", event: "pull_request", path: ".github/workflows/ci.yml",
  status: "completed", head_sha: head, conclusion: "success" };
const event = { repository, workflow_run: ci };
const discussion = { repository, issue: { number: 9, pull_request: {} } };
const url = "https://github.com/" + repository.full_name + "/actions/runs/123";
const reviewers = [opus, "high", neon, "high"];

function fixture(overrides = {}) {
  const calls = [], statuses = [];
  const routes = {
    "": { ...repository, permissions: { push: true } },
    "pulls/9": pr, "pulls?state=open&per_page=100": [pr],
    "branches/main": { commit: { sha: trusted } },
    "branches/stack": { commit: { sha: target } },
    ["compare/" + target + "..." + head]: { merge_base_commit: { sha: base } },
    "issues/9/comments?per_page=100": [{ ...author, verdict: "AUTHOR" }, ...pair].map(comment),
    "actions/workflows/review-bound.yml": { state: "active", path: ".github/workflows/review-bound.yml" },
    ["commits/" + head + "/statuses?per_page=100"]: [
      { context: "review-bound", creator: { login: "github-actions[bot]" }, target_url: url }],
    "actions/runs/123": { path: ".github/workflows/review-bound.yml", event: "workflow_run",
      html_url: url, head_sha: trusted, status: "completed", conclusion: "failure" },
    "actions/runs/123/jobs": { jobs: [{ name: "verify-review-bound", conclusion: "failure" }] },
    ...overrides,
  };
  return { calls, statuses, actor: () => owner, post: (sha, result) => statuses.push([sha, result]),
    get: path => {
      calls.push(path);
      if (Object.hasOwn(routes, path)) return typeof routes[path] === "function" ? routes[path]() : routes[path];
      if (path.startsWith("contents/") && path.endsWith("?ref=" + trusted)) {
        return { content: Buffer.from(read(path.slice(9).split("?")[0])).toString("base64") };
      }
      throw new Error("Unexpected request " + path);
    } };
}

it.each([event, discussion])("checks the live comparison and publishes only on its head", async payload => {
  const io = fixture();
  await consume(io, payload);
  expect(io.statuses).toEqual([[head, expect.objectContaining({ state: "success" })]]);
  expect(io.calls.some(x => x.startsWith("contents/"))).toBe(false);
  expect(io.calls).toContain("compare/" + target + "..." + head);
});

it("does not authorize a candidate model or post on a replaced head", async () => {
  const wrong = fixture({ "issues/9/comments?per_page=100": pair.map(r =>
    comment({ ...r, author_model: "fixture-model" })), "pulls/9": { ...pr, body: declaration("fixture-model") } });
  await consume(wrong, discussion);
  expect(wrong.statuses[0][1].state).toBe("failure");
  let reads = 0;
  const moved = fixture({ "pulls/9": () => ++reads === 1 ? pr : { ...pr, head: { sha: sha(9) } } });
  await expect(consume(moved, discussion)).rejects.toThrow();
  expect(moved.statuses.some(([, r]) => r.state === "success")).toBe(false);
  for (const patch of [{ event: "push" }, { path: "other" }, { head_sha: sha(8) }]) {
    const io = fixture();
    await consume(io, { repository, workflow_run: { ...ci, ...patch } });
    expect(io.statuses).toEqual([]);
  }
});

it("rejects changed comments, shared heads, lookup failures and unverifiable correction history", async () => {
  let reads = 0;
  for (const override of [
    { "issues/9/comments?per_page=100": () => ++reads === 1 ? pair.map(comment) : [] },
    { "pulls?state=open&per_page=100": [pr, { ...pr, number: 12 }] },
    { ["compare/" + target + "..." + head]: {} },
    { "issues/9/comments?per_page=100": [history(), ...pair].map(comment) },
  ]) {
    const io = fixture(override);
    await consume(io, discussion);
    expect(io.statuses.at(-1)[1].state).toBe("failure");
  }
});

it("preflight needs an installed working consumer, owner path and independent supported identities", async () => {
  const ready = overrides => fixture({
    "issues/9/comments?per_page=100": [comment({ ...author, verdict: "AUTHOR" })], ...overrides,
  });
  const io = ready();
  await preflight(io, 9, reviewers);
  expect(io.statuses).toEqual([]);
  for (const override of [
    { "actions/workflows/review-bound.yml": { state: "disabled_manually" } },
    { "actions/runs/123/jobs": { jobs: [] } },
    { "actions/runs/123": { conclusion: "startup_failure" } },
    { "issues/9/comments?per_page=100": pair.map(comment) },
    { ["contents/.github/review-models.json?ref=" + trusted]: { content: "" } },
    { ["commits/" + head + "/statuses?per_page=100"]: [] },
    { "": { ...repository, permissions: { push: false } } },
  ]) await expect(preflight(ready(override), 9, reviewers)).rejects.toThrow();
  for (const bad of [[astra, "high", opus, "high"], [opus, "high", neon, "medium"],
    [opus, "high", "unknown", "high"], [neon, "high", "gemini-4-neon-high", "high"]]) {
    await expect(preflight(ready(), 9, bad)).rejects.toThrow();
  }
});

it("does not start another round for a final receipt", async () => {
  const io = fixture({ "issues/9/comments?per_page=100": [
    { ...author, verdict: "AUTHOR" }, history(),
  ].map(comment) });
  await expect(preflight(io, 9, reviewers)).rejects.toThrow(/final/i);
});

it("keeps an owner-verified final correction pending with the original R3 outcome", async () => {
  const records = [history()].map(comment);
  const routes = { "issues/9/comments?per_page=100": records };
  for (const i of [1, 2, 3]) {
    routes["compare/" + target + "..." + sha(i)] = { merge_base_commit: { sha: base } };
    routes["compare/" + sha(i) + "..." + sha(i+1)] = { merge_base_commit: { sha: sha(i) } };
  }
  const io = fixture(routes);
  await consume(io, discussion);
  expect(io.statuses).toEqual([[head, expect.objectContaining({ state: "pending",
    description: expect.stringContaining("BUILDER_FIXED") })]]);
  expect(records[0].body).toContain("CHANGES");
});

it("refuses a model introduced only by a stacked branch", async () => {
  const forged = "fixture-model";
  const io = fixture({ "pulls/9": { ...pr, body: declaration(forged) },
    "issues/9/comments?per_page=100": pair.map(r => comment({ ...r, author_model: forged })),
    ["contents/.github/review-models.json?ref=" + target]: { content:
      Buffer.from(JSON.stringify({ models: { ...models, [forged]: "openai" } })).toString("base64") },
  });
  await consume(io, discussion);
  expect(io.statuses.at(-1)[1].state).toBe("failure");
  expect(io.calls.some(p => p.startsWith("contents/"))).toBe(false);
});

it("requires high or xhigh effort on an independent Astra reviewer", () => {
  for (const effort of ["medium", "low", null, "unknown"]) {
    const records = [approval(astra, { effort, author_model: opus }), approval(neon, { author_model: opus })];
    expect(check(records, { body: declaration(opus) }).state).toBe("failure");
  }
});
