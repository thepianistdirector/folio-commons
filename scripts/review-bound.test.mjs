import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { assess, preflight, consume, verifyHistory } from "./review-bound.mjs";

const read = path => readFileSync(path, "utf8");
const workflow = read(".github/workflows/review-bound.yml");
const models = JSON.parse(read(".github/review-models.json")).models;
const astra = "gpt-6.3-astra", opus = "claude-opus-5-5", neon = "gemini-4-neon";
const sha = n => String(n).repeat(40);
const head = sha(4), base = sha(5), target = sha(6), trusted = sha(7);
const owner = { id: 123, type: "User", login: "thepianistdirector" };
const author = { author_model: astra, author_effort: "high", head_sha: head, base_sha: base };
const declaration = (id = astra, effort = "high") => "Built-by: " + id + "\nBuilt-by-effort: " + effort;
const approval = (reviewer_model, overrides = {}) => ({
  ...author, reviewer_model, effort: "high", round: 3, verdict: "APPROVE", ...overrides,
});
const pair = [approval(opus), approval(neon)];
const hash = value => createHash("sha256").update(value).digest("hex");
let nextId = 1;
const comment = (record, body = declaration()) => ({
  id: nextId++,
  user: owner, created_at: "date", updated_at: "date",
  body: "<!-- review-bound v" + (["BUILDER_FIXED", "AUTHOR"].includes(record.verdict) ? 2 : 1) + " -->\n```json\n" + JSON.stringify({ pr_body_sha256: hash(body), target_sha: target, ...record }) + "\n```",
});
const data = (records = pair, overrides = {}) => ({
  head, base, body: declaration(), owner, models, target, comments: records.map(r => comment(r, overrides.body)), ...overrides,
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
const pr = { number: 9, user: owner, state: "open", body: declaration(), head: { sha: head },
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
    "issues/9/comments?per_page=100": [{ ...author, verdict: "AUTHOR" }, ...pair].map(r => comment(r)),
    "actions/workflows/review-bound.yml": { state: "active", id: 4, path: ".github/workflows/review-bound.yml" },
    ["commits/" + head + "/statuses?per_page=100"]: [
      { context: "review-bound", state: "failure", description: "Review · two independent approvals still required", creator: { login: "github-actions[bot]" }, target_url: url }],
    "actions/runs/123": { workflow_id: 4, path: ".github/workflows/review-bound.yml", event: "workflow_run",
      html_url: url, head_sha: trusted, status: "completed", conclusion: "failure" },
    "actions/runs/123/jobs": { jobs: [{ name: "verify-review-bound", conclusion: "failure" }] },
    ...overrides,
  };
  return { trusted, calls, statuses, actor: () => owner, post: (sha, result) => statuses.push([sha, result]),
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
    { "issues/9/comments?per_page=100": () => ++reads === 1 ? pair.map(r => comment(r)) : [] },
    { "pulls?state=open&per_page=100": [pr, { ...pr, number: 12 }] },
    { ["compare/" + target + "..." + head]: {} },
    { "issues/9/comments?per_page=100": [history(), ...pair].map(r => comment(r)) },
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
    { "issues/9/comments?per_page=100": pair.map(r => comment(r)) },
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
  ].map(r => comment(r)) });
  await expect(preflight(io, 9, reviewers)).rejects.toThrow(/final/i);
});

it("keeps an owner-verified final correction pending with the original R3 outcome", async () => {
  const records = [history()].map(r => comment(r));
  const routes = { "issues/9/comments?per_page=100": records };
  for (const i of [1, 2, 3]) {
    routes["compare/" + target + "..." + sha(i)] = { merge_base_commit: { sha: base } };
    routes["compare/" + sha(i) + "..." + sha(i+1)] = { merge_base_commit: { sha: sha(i) } };
  }
  const io = fixture(routes);
  await consume(io, discussion);
  expect(assess(data([], { comments: records })).state).toBe("pending");
  expect(io.statuses).toEqual([[head, expect.objectContaining({ state: "failure",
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

it("binds ordinary votes to exact body bytes and target and respects later objections", () => {
  for (const changes of [{ pr_body_sha256: undefined }, { pr_body_sha256: hash(declaration().trim() + " ") },
    { target_sha: head }, { target_sha: undefined }, { findings: ["pending"] }]) {
    expect(check([approval(opus, changes), pair[1]]).state).toBe("failure");
  }
  expect(check([...pair, approval(opus, { verdict: "CHANGES", base_sha: trusted })]).state).toBe("failure");
});

it("supports an attested external contributor only outside the owner account with no model declaration", async () => {
  const outside = { ...pr, user: { ...owner, id: 456 }, body: "External contribution" };
  const rows = [{ ...author, verdict: "AUTHOR" }, ...pair].map(r =>
    comment({ ...r, author_model: "external", author_effort: undefined }, outside.body));
  for (const candidate of [outside, pr, { ...outside, user: owner }, { ...outside, body: "Built-by: unknown" }]) {
    const io = fixture({ "pulls/9": candidate, "issues/9/comments?per_page=100": rows });
    await consume(io, discussion);
    expect(io.statuses[0][1].state).toBe(candidate === outside ? "success" : "failure");
  }
  await preflight(fixture({ "pulls/9": outside, "issues/9/comments?per_page=100": rows.slice(0, 1) }), 9, reviewers);
});

it("stops preflight on stale evidence, locked PRs and delivery failures", async () => {
  const routes = { "issues/9/comments?per_page=100": [comment({ ...author, verdict: "AUTHOR" })] };
  for (const patch of [
    { "pulls/9": { ...pr, locked: true } },
    { ["contents/.github/grouped-reviews.json?ref=" + trusted]: { content: "" } },
    { ["commits/" + head + "/statuses?per_page=100"]: [{ context: "review-bound", state: "failure",
      creator: { login: "github-actions[bot]" }, target_url: url, description: "Invalid evidence" }] },
    { "actions/workflows/review-bound.yml": { id: 5, state: "active", path: ".github/workflows/review-bound.yml" } },
  ]) await expect(preflight(fixture({ ...routes, ...patch }), 9, reviewers)).rejects.toThrow();
});

it("rechecks metadata using an unprivileged signal and only trusted main policy", async () => {
  const notice = read(".github/workflows/review-metadata.yml");
  expect(notice).toContain("permissions: {}");
  expect(notice).not.toMatch(/checkout|write|pull_request_target/);
  expect(workflow).toContain("actions: read");
  expect(workflow).toContain("/.github/grouped-reviews.json");
  const io = fixture();
  await consume(io, { repository, workflow_run: { ...ci, name: "Review metadata", path: ".github/workflows/review-metadata.yml" } });
  expect(io.statuses).toEqual([[head, expect.objectContaining({ state: "success" })]]);
});

it("does not spend another round after final evidence on a prior head", async () => {
  const io = fixture({ "issues/9/comments?per_page=100": [
    comment(approval(opus, { head_sha: sha(1) })), comment({ ...author, verdict: "AUTHOR" }),
  ] });
  await expect(preflight(io, 9, reviewers)).rejects.toThrow(/final/i);
});

it("does not turn an unverified audit into a verified correction", () => {
  const fix = history();
  fix.rounds[0].astra.verdict = "UNVERIFIED";
  expect(check([fix, ...pair]).state).toBe("failure");
});

it("requires a verified owner declaration before using a delivered refusal", async () => {
  const io = fixture({ "issues/9/comments?per_page=100":
    [comment({ ...author, reviewer_model: astra, verdict: "AUTHOR" })] });
  await expect(preflight(io, 9, reviewers)).rejects.toThrow();
});

const commentPath = "issues/9/comments?per_page=100";
const statusPath = "commits/" + head + "/statuses?per_page=100";
const noticePath = ".github/workflows/review-metadata.yml";
const pushWake = (ref, workflowName, path) => ({ repository, workflow_run: {
  ...ci, name: workflowName, path, event: "push", head_branch: ref, head_sha: trusted,
} });

it.each([["main", "CI", ci.path], ["stack", "Review metadata", noticePath]])(
  "F1 invalidates a green head when %s moves", async (ref, name, path) => {
    const candidate = { ...pr, base: { ...pr.base, ref } };
    const io = fixture({ "pulls/9": candidate, "pulls?state=open&per_page=100": [
      candidate, { ...pr, number: 11, head: { sha: base }, base: { ref: "unrelated" } },
    ], [statusPath]: [{ context: "review-bound", state: "success" }],
    ["branches/" + ref]: { commit: { sha: trusted } },
    ["compare/" + trusted + "..." + head]: { merge_base_commit: { sha: base } } });
    expect(await consume(io, pushWake(ref, name, path))).toBe("failure");
    expect(io.statuses).toEqual([[head, expect.objectContaining({ state: "failure" })]]);
    expect(io.calls).not.toContain("pulls/11");
  });

it("F1 rechecks a target push without reissuing a green status", async () => {
  const rows = pair.map(r => comment(r));
  const io = fixture({ [commentPath]: rows, [statusPath]: [{ context: "review-bound", state: "success" }] });
  await consume(io, pushWake("stack", "Review metadata", noticePath));
  expect(io.statuses).toEqual([]);
  rows.pop();
  await consume(io, pushWake("stack", "Review metadata", noticePath));
  expect(io.statuses.map(([, s]) => s.state)).toEqual(["failure"]);
  expect(workflow).not.toMatch(/schedule|cron:/);
  expect(workflow).toContain("workflow_run.event == 'push'");
  expect(read(noticePath)).toContain("push:");
});

it("ignores timer events without reading PRs or writing statuses", async () => {
  const io = fixture();
  await consume(io, { repository, schedule: "unused" });
  expect(io.calls).toEqual([]);
  expect(io.statuses).toEqual([]);
});

function memory(rows) {
  const ledger = [];
  const io = fixture({ [commentPath]: rows, [statusPath]: () => structuredClone(ledger) });
  io.post = (sha, status) => ledger.unshift({ ...status, sha, creator: { login: "github-actions[bot]" } });
  return { ledger, run: payload => consume(io, payload) };
}

it.each(["deleted", "edited"])("F2 remembers an objection after its marker is %s", async action => {
  const rows = pair.map(r => comment(r)), { run } = memory(rows);
  const objection = comment(approval(opus, { verdict: "CHANGES" }));
  const edited = { ...objection, updated_at: "later", body: "Withdrawn text" };
  if (action === "edited") rows.push(edited);
  const payload = { ...discussion, action, comment: action === "edited" ? edited : objection,
    changes: { body: { from: objection.body } } };
  expect(await run(payload)).toBe("failure");
  expect(await run(event)).toBe("failure");
  rows.push(comment(pair[0]));
  expect(await run(discussion)).toBe("failure");
  rows.push(comment(pair[1]));
  expect(await run(discussion)).toBe("success");
});

it("F2 detects loss of a previously observed objection even without the delete delivery", async () => {
  const rows = pair.map(r => comment(r)), { run } = memory(rows);
  rows.push(comment(approval(neon, { verdict: "CHANGES" })));
  expect(await run(discussion)).toBe("failure");
  rows.pop();
  expect(await run(event)).toBe("failure");
  expect(await run(discussion)).toBe("failure");
  rows.push(...pair.map(r => comment(r)));
  expect(await run(discussion)).toBe("success");
});

it("F2 fails closed when status history cannot be read", async () => {
  const io = fixture({ [statusPath]: () => { throw Error("Unavailable"); } });
  expect(await consume(io, discussion)).toBe("failure");
});

it.each(["target", "body", "base"])("F3 replaces stale %s evidence only with a fresh pair", field => {
  const stale = { target: { target_sha: trusted }, body: { pr_body_sha256: hash("previous") },
    base: { base_sha: trusted } }[field];
  const previous = pair.map(r => ({ ...r, ...stale }));
  expect(check([...previous, pair[0]]).state).toBe("failure");
  expect(check([...previous, ...pair]).state).toBe("success");
  expect(check([...previous, ...pair, { ...pair[1], verdict: "CHANGES" }]).state).toBe("failure");
  expect(check([...previous, ...pair.map(r => ({ ...r, round: 2 }))]).state).toBe("failure");
  expect(check([...previous, pair[0], previous[0], pair[1]]).state).toBe("failure");
});

it("F2 ignores unrelated conversation edits and non-owner deletions", async () => {
  const { run } = memory(pair.map(r => comment(r)));
  const ordinary = { ...comment(pair[0]), body: "A typo" };
  expect(await run({ ...discussion, action: "edited", comment: ordinary,
    changes: { body: { from: "An earlier typo" } } })).toBe("success");
  expect(await run({ ...discussion, action: "deleted",
    comment: { ...comment(pair[0]), user: { ...owner, id: 1000 } } })).toBe("success");
});

it("F3 keeps the preflight round limit across superseded bindings", async () => {
  const stale = comment(approval(opus, { target_sha: trusted }));
  const current = comment({ ...author, verdict: "AUTHOR" });
  await expect(preflight(fixture({ [commentPath]: [stale, current] }), 9, reviewers)).rejects.toThrow(/final/i);
});

it("F3 cannot drop a correction when a target moves", () => {
  expect(check([{ ...history(), target_sha: trusted }, ...pair]).state).toBe("failure");
});
