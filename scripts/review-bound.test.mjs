import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Exercise the inline github-script step offline. Only its GitHub and Actions I/O is stubbed.
const workflow = readFileSync(".github/workflows/review-bound.yml", "utf8");
const script = workflow.split(/script: \|\r?\n/)[1].replace(/^ {12}/gm, "");
const AsyncFunction = (async () => {}).constructor;
const run = new AsyncFunction("github", "context", "core", script);
const policy = JSON.parse(readFileSync(".github/review-models.json", "utf8"));
const astra = "gpt-6.3-astra";
const opus = "claude-opus-5-5";
const neon = "gemini-4-neon";
const head = "1".repeat(40);
const base = "2".repeat(40);
const mergeBase = "3".repeat(40);
const owner = "fixture";

async function check({ author = astra, effort = "high", records = [{}, { reviewer_model: neon }],
  saved = policy, login = owner } = {}) {
  const body = "Built-by: " + author + "\n" + (effort === null ? "" : "Built-by-effort: " + effort);
  const comments = records.map(overrides => {
    const record = { author_model: author, reviewer_model: opus, effort: "high",
      head_sha: head, base_sha: mergeBase, round: 1, verdict: "APPROVE", ...overrides };
    return { user: { login }, body: "<!-- review-bound v1 -->\n```json\n" + JSON.stringify(record) + "\n```" };
  });
  const statuses = [];
  const failures = [];
  const github = {
    rest: {
      pulls: { get: async () => ({ data: { body, head: { sha: head }, base: { sha: base } } }) },
      issues: { listComments() {} },
      repos: {
        getContent: async ({ ref, path }) => {
          expect([ref, path]).toEqual([base, ".github/review-models.json"]);
          return { data: { content: Buffer.from(JSON.stringify(saved)).toString("base64") } };
        },
        compareCommitsWithBasehead: async ({ basehead }) => {
          expect(basehead).toBe(base + "..." + head);
          return { data: { merge_base_commit: { sha: mergeBase } } };
        },
        createCommitStatus: async status => statuses.push(status),
      },
    },
    paginate: async () => comments,
  };
  const context = { repo: { owner, repo: "fixture" }, eventName: "pull_request_target",
    payload: { pull_request: { number: 1 } } };
  await run(github, context, { info() {}, setFailed: reason => failures.push(reason) });
  expect(statuses).toHaveLength(1);
  expect(statuses[0]).toMatchObject({ sha: head, context: "review-bound" });
  expect(failures).toHaveLength(statuses[0].state === "success" ? 0 : 1);
  return statuses[0];
}

it("keeps the exact model map and requires two independent families", async () => {
  expect(policy.models).toEqual({
    [opus]: "anthropic", [astra]: "openai", [neon]: "google",
    "gemini-4-neon-high": "google", "gemini-4-neon-medium": "google",
  });
  expect((await check()).state).toBe("success");
  expect((await check({ effort: "xhigh" })).state).toBe("success");
});

const review = (model, effort) => check({ author: opus, effort: null,
  records: [{ reviewer_model: neon }, { reviewer_model: model, effort }] });

it("counts high and xhigh Astra reviews for a different family", async () => {
  for (const effort of ["high", "xhigh"]) expect((await review(astra, effort)).state).toBe("success");
});

it("refuses missing, ambiguous and insufficient Astra effort in either role", async () => {
  for (const effort of [null, "low", "medium", "unknown", "high\nBuilt-by-effort: low"]) {
    expect((await check({ effort })).state).toBe("failure");
    expect((await review(astra, effort)).state).toBe("failure");
  }
  const records = [{ reviewer_model: neon }, { reviewer_model: astra }, { reviewer_model: astra, effort: "low" }];
  expect((await check({ author: opus, records })).state).toBe("failure");
});

it("never treats another ID or a historical declaration as current Astra", async () => {
  for (const model of ["gpt-6.2-astra", "GPT", "gpt-6", "gpt-6.3-astra-high", "constructor"]) {
    expect((await check({ author: model })).state).toBe("failure");
    expect((await review(model, "high")).state).toBe("failure");
  }
  expect((await check({ author: astra + "\nBuilt-by: " + opus })).state).toBe("failure");
  expect((await review([astra], "high")).state).toBe("failure");
  const previous = { models: { [opus]: "anthropic", [neon]: "google", "gpt-6.2-astra": "openai" } };
  expect((await check({ saved: previous })).description).toContain("not in base");
  expect((await check({ author: "gpt-6.2-astra", saved: previous })).state).toBe("success");
});

it("rejects stale or misattributed evidence and duplicate or author families", async () => {
  for (const record of [{ head_sha: base }, { base_sha: base }, { author_model: "gpt-6.2-astra" },
    { round: 0 }, { reviewer_model: astra }, { reviewer_model: "gemini-4-neon-high" }]) {
    expect((await check({ records: [record, { reviewer_model: neon }] })).state).toBe("failure");
  }
  expect((await check({ login: "other" })).state).toBe("failure");
  expect((await check({ records: [{}, { reviewer_model: neon }, { verdict: "REJECT" }] })).state).toBe("failure");
});
