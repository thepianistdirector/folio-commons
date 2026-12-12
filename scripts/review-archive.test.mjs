import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { consume } from "./review-bound.mjs";

const archive = JSON.parse(readFileSync(".github/grouped-reviews.json", "utf8"));
const owner = { id: 42, login: "thepianistdirector", type: "User" };
const repository = { full_name: archive.repository, owner, default_branch: "main" };
const astra = "gpt-6.3-astra", opus = "claude-opus-5-5";
const body = "Built-by: " + astra + "\nBuilt-by-effort: high\n";
const hash = value => createHash("sha256").update(value).digest("hex");
const trusted = "a".repeat(40), target = "b".repeat(40);
const wrap = row => "<!-- review-bound v2 -->\n```json\n" + JSON.stringify(row) + "\n```";

function sample(n = 81) {
  const pin = archive.pulls[n], head = pin.candidate, fixed = head !== pin.reviewed;
  const pr = { number: n, state: "open", user: owner, body, head: { sha: head, repo: repository },
    base: { ref: "stack", repo: repository } };
  const common = { author_model: astra, author_effort: "high", pr_body_sha256: hash(body),
    base_sha: pin.base, target_sha: target, evidence_sha256: pin.digest };
  const rows = [], rounds = [], corrections = [];
  const heads = fixed ? ["1".repeat(40), "2".repeat(40), pin.reviewed] : [pin.reviewed];
  for (const [index, head_sha] of heads.entries()) {
    const round = fixed ? index + 1 : 3, ids = archive.sources[round];
    const step = { round, head_sha, base_sha: pin.base, technical: rows.length * 10 + 10,
      supplementary: rows.length * 10 + 20 };
    rounds.push(step);
    const base = { ...common, round, head_sha, effort: "high" };
    const findings = fixed && !(n === 91 && round === 1) ? ["F" + round] : [];
    rows.push({ ...base, reviewer_model: opus, review_id: ids.opus, verdict: "APPROVE", findings: [] },
      { ...base, reviewer_model: astra, review_id: ids.astra, verdict: findings.length ? "FINDINGS" : "CLEAR", findings });
    for (const finding of findings) corrections.push({ finding, change: "Keep the second row",
      before: { sha: head_sha, command: "npm test", result: "FAIL", detail: "Missing row" },
      after: { sha: head, command: "npm test", result: "PASS", detail: "Both rows retained" } });
  }
  const final = { ...common, head_sha: head, round: 3, repo: repository.full_name, pull_number: n,
    mode: "neon-quota-outage", quota_evidence_sha256: archive.quotaEvidence,
    ...fixed ? { kind: "builder_correction", verdict: "BUILDER_FIXED", builder_model: astra,
      builder_effort: "high", reviewed_parent: pin.reviewed, checks: "npm run check", check_run_id: 15,
      rounds, corrections } : { ...rounds[0], kind: "grouped_review", verdict: "RECORDED" } };
  rows.push(final);
  const commit = { sha: head, parents: [{ sha: pin.reviewed }] };
  const ci = { id: 15, name: "CI", path: ".github/workflows/ci.yml", head_sha: head, event: "pull_request",
    status: "completed", conclusion: "success", repository, head_repository: repository,
    pull_requests: [{ number: n, head: { sha: head } }] };
  const options = { pr, rows, final, ci, commit, comments: () => {}, policy: structuredClone(archive),
    tip: trusted, compare: (a, b) => a === target ? pin.base : heads.indexOf(a) >= 0 &&
      [...heads, head].indexOf(b) > heads.indexOf(a) ? a : target };
  const ledger = [];
  const evaluate = async (extra = {}) => {
    const statuses = [];
    const io = { trusted, post: (...args) => statuses.push(args), get(path) {
      if (path === "commits/" + head + "/statuses?per_page=100") return structuredClone(ledger);
      if (path === "pulls/" + pr.number) return pr;
      if (path === "pulls?state=open&per_page=100") return [pr];
      if (path === "issues/" + pr.number + "/comments?per_page=100") {
        const list = rows.map((r, i) => ({ id: i*10+10, user: owner, created_at: "date", updated_at: "date", body: wrap(r) }));
        options.comments(list);
        return list;
      }
      if (path === "branches/main") return { commit: { sha: options.tip } };
      if (path === "branches/stack") return { commit: { sha: target } };
      if (path.startsWith("compare/")) return { merge_base_commit: { sha: options.compare(...path.slice(8).split("...")) } };
      if (path === "commits/" + head) return commit;
      if (path === "actions/runs/15") return ci;
      throw Error("Unexpected query " + path);
    } };
    await consume(io, { repository, issue: { number: pr.number, pull_request: {} }, ...extra }, options.policy);
    ledger.unshift({ ...statuses[0][1], creator: { login: "github-actions[bot]" } });
    expect(statuses).toEqual([[pr.head.sha, expect.objectContaining({ context: "review-bound" })]]);
    return statuses[0][1].state;
  };
  return Object.assign(options, { evaluate });
}

it("preserves the exact campaign with no policy PR or general exception", () => {
  expect(hash(readFileSync(".github/grouped-reviews.json"))).toBe("42fa1205ee8ca7e16db0d5478e7561f95a38c0c033310bbd1d64176f038f2180");
});

it.each(Object.keys(archive.pulls).map(Number))("checks the pinned pair or correction on fixture %i", async n => {
  expect(await sample(n).evaluate()).toBe("success");
});

it.each([81, 88])("requires original, ordered, unretracted owner evidence on %i", async n => {
  for (const breakIt of [
    o => o.policy = {}, o => o.policy.repository = "another/repo", o => o.tip = target,
    o => o.policy.pulls[n].candidate = target, o => o.pr.head.sha = target,
    o => o.pr.user = { ...owner, id: 5 }, o => o.pr.body = body.trim(),
    o => o.pr.number = o.final.pull_number = 97, o => o.final.target_sha = trusted,
    o => o.final.repo = "another/repo", o => delete o.final.quota_evidence_sha256,
    o => o.final.evidence_sha256 = hash("other"), o => o.final.reviewer_model = opus,
    o => o.rows[0].reviewer_model = astra, o => o.rows[1].reviewer_model = "gpt-6",
    o => o.rows[0].effort = "low", o => o.rows[1].effort = null, o => o.rows[1].verdict = "APPROVE",
    o => o.rows[1].verdict = "UNVERIFIED", o => o.rows[0].findings.push("unresolved"),
    o => o.rows[1].review_id = o.rows[0].review_id, o => o.rows[0].pr_body_sha256 = hash("old"),
    o => o.rows[0].head_sha = target, o => o.rows[0].base_sha = trusted,
    o => o.rows.at(-3).verdict = "CHANGES", o => o.rows.pop(),
    o => o.comments = list => list[0].user = { ...owner, id: 5 },
    o => o.comments = list => list[1].updated_at = "edited",
    o => o.comments = list => list.at(-1).user = { ...owner, type: "Bot" },
    o => o.comments = list => list[1].id = list[0].id,
    o => o.comments = list => list.push({ ...list[0], id: 100, body: wrap(null) }),
    o => o.rows.push({ ...o.rows.at(-3), verdict: "CHANGES" }),
    o => o.comments = list => list.splice(-2, 0, { ...list.at(-3), id: list.at(-3).id + 1,
      body: wrap({ ...o.rows.at(-3), verdict: "CHANGES" }) }),
  ]) {
    const o = sample(n);
    breakIt(o);
    expect(await o.evaluate(), String(breakIt)).toBe("failure");
  }
});

it("checks all rounds, each regression, ancestry, sole parent and exact successful repository CI", async () => {
  for (const breakIt of [
    o => o.final.rounds.shift(), o => o.final.rounds[1].technical = 10, o => o.rows[3].round = 1,
    o => o.rows[1].findings.push("uncovered"), o => o.final.corrections.pop(),
    o => o.final.corrections[0].after.command = "other", o => o.final.corrections[0].before.sha = trusted,
    o => o.final.corrections[0].after.result = "FAIL", o => o.final.builder_model = opus,
    o => o.final.reviewed_parent = target, o => o.compare = () => archive.pulls[88].base,
    o => o.commit.parents.push({ sha: trusted }), o => o.commit.parents[0].sha = target,
    o => o.ci.conclusion = "failure", o => o.ci.status = "queued", o => o.ci.event = "push",
    o => o.ci.id++, o => o.ci.path = "other", o => o.ci.pull_requests[0].number++,
    o => o.ci.head_sha = target, o => o.ci.head_repository = {}, o => o.ci.repository = {},
  ]) {
    const o = sample(88);
    breakIt(o);
    expect(await o.evaluate(), String(breakIt)).toBe("failure");
  }
});

it.each([81, 88])("F2 keeps archived evidence revoked on %i after deletion", async n => {
  const o = sample(n);
  expect(await o.evaluate()).toBe("success");
  const objection = { ...o.rows.at(-3), verdict: "CHANGES" };
  o.rows.push(objection);
  expect(await o.evaluate()).toBe("failure");
  o.rows.pop();
  expect(await o.evaluate()).toBe("failure");
});

it.each([81, 88])("F3 requires a complete replacement group on %i after target movement", async n => {
  const o = sample(n);
  const old = o.rows.map(r => ({ ...r, target_sha: trusted }));
  const delta = old.length * 10;
  for (const step of o.final.rounds ?? [o.final]) {
    step.technical += delta;
    step.supplementary += delta;
  }
  o.rows.unshift(...old);
  expect(await o.evaluate()).toBe("success");
  o.rows[old.length].target_sha = trusted;
  expect(await o.evaluate()).toBe("failure");
});
