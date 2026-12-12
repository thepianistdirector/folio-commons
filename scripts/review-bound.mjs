import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const repo = "thepianistdirector/folio-commons";
const workflow = ".github/workflows/review-bound.yml";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const trustedModels = JSON.parse(read(".github/review-models.json")).models;
const archiveFile = ".github/grouped-reviews.json";
const archive = JSON.parse(read(archiveFile));
const metadata = ".github/workflows/review-metadata.yml";
const ciPath = ".github/workflows/ci.yml";
const digest = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const hash = value => createHash("sha256").update(value).digest("hex");
const sha = value => typeof value === "string" && /^[a-f0-9]{40}$/.test(value);
const text = value => typeof value === "string" && value.trim().length > 0;
const high = effort => effort === "high" || effort === "xhigh";
function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

function family(models, id, effort) {
  requireThat(typeof id === "string" && Object.hasOwn(models, id) && text(models[id]) &&
    high(effort) && id !== "gemini-4-neon-medium", "Unsupported model or effort");
  return models[id];
}

function originals({ comments, owner, head, base, target }) {
  requireThat(sha(head) && sha(base) && sha(target) && owner.login === repo.split("/")[0] &&
    owner.type === "User" && Number.isSafeInteger(owner.id),
    "Missing comparison or repository owner");
  const entries = new Map();
  let last = 0;
  for (const c of comments) {
    if (c.user?.id !== owner.id || c.user.type !== "User" || c.user.login !== owner.login) continue;
    const source = c.body?.trim() ?? "";
    if (!source.startsWith("<!-- review-bound")) continue;
    const match = /^<!-- review-bound v([12]) -->\s*```json\s+([\s\S]*?)\s*```$/.exec(source);
    requireThat(match && Number.isSafeInteger(c.id) && c.id > last &&
      text(c.created_at) && c.created_at === c.updated_at, "Invalid or edited owner record");
    const record = JSON.parse(match[2]);
    requireThat(sha(record.head_sha) && sha(record.base_sha), "Missing receipt revision");
    last = c.id;
    requireThat(match[1] === "2" || !["AUTHOR", "BUILDER_FIXED"].includes(record.verdict),
      "Use the current receipt format");
    entries.set(c.id, record);
  }
  return entries;
}

// Keep the entire record stream for round limits. Only a complete suffix
// after the last obsolete binding or lost receipt can support a decision.
function currentEntries(input, entries, cutoff = 0) {
  const body = hash(input.body);
  const same = [...entries].filter(([, r]) => r.head_sha === input.head);
  for (const [id, r] of same) {
    requireThat(sha(r.target_sha) && digest(r.pr_body_sha256), "Incomplete binding");
    if (r.base_sha !== input.base || r.target_sha !== input.target || r.pr_body_sha256 !== body)
      cutoff = Math.max(cutoff, id);
  }
  const prior = same.filter(([id]) => id <= cutoff).map(([, r]) => r);
  const fresh = same.filter(([id]) => id > cutoff).map(([, r]) => r);
  if (prior.length) {
    const latest = rows => rows.reduce((max, r) => Math.max(max, r.round ?? 0), 0);
    const votes = fresh.filter(r => r.verdict !== "AUTHOR");
    requireThat(fresh.length && prior.every(r => r.author_model === fresh[0].author_model &&
      r.author_effort === fresh[0].author_effort) && (!votes.length || latest(votes) >= latest(prior)) &&
      (!prior.some(r => r.verdict === "BUILDER_FIXED") || fresh.some(r => r.verdict === "BUILDER_FIXED")),
    "Incomplete replacement evidence");
  }
  return new Map([...entries].filter(([id]) => id > cutoff));
}

function ownerRecords(input, entries) {
  const { head, target, base, body, models, user, owner } = input;
  const records = [...entries.values()].filter(r => r.head_sha === head);
  const bodyHash = hash(body);
  requireThat(records.every(r => r.base_sha === base && r.target_sha === target &&
    r.pr_body_sha256 === bodyHash), "Stale receipt binding");
  // Trust the repository owner's bound assertion. PR metadata can only veto it.
  const first = records[0];
  requireThat(first, "Missing owner evidence for head and merge base");

  const declarations = prefix => body.split(/\r?\n/).map(x => x.trim())
    .filter(x => x.startsWith(prefix)).map(x => x.slice(prefix.length).trim());
  const ids = declarations("Built-by:");
  const efforts = declarations("Built-by-effort:");
  requireThat(records.every(r => r.author_model === first.author_model && r.author_effort === first.author_effort),
    "Inconsistent author evidence");
  if (first.author_model === "external") {
    requireThat(user?.type === "User" && Number.isSafeInteger(user.id) && user.id !== owner.id &&
      ids.length === 0 && efforts.length === 0 && first.author_effort === undefined, "Invalid external author");
    return { records, authorFamily: "external" };
  }
  const authorFamily = family(models, first.author_model, first.author_effort);
  requireThat(ids.length === 1 && ids[0] === first.author_model &&
    (efforts.length === 1 ? efforts[0] === first.author_effort :
      efforts.length === 0 && first.author_model !== "gpt-6.3-astra"), "Author declaration mismatch");
  return { records, authorFamily };
}

function validateProof(fix, findings) {
  requireThat(fix.builder_model === fix.author_model && high(fix.builder_effort) &&
    fix.reviewer_model === undefined, "Invalid builder");

  requireThat(findings.size && Array.isArray(fix.corrections), "Missing findings or corrections");
  for (const { finding, change, before, after } of fix.corrections) {
    requireThat(findings.has(finding) && text(change) && before.sha === findings.get(finding) &&
      after.sha === fix.head_sha && text(before.command) && before.command === after.command &&
      before.result === "FAIL" && after.result === "PASS" && text(before.detail) && text(after.detail) &&
      before.detail.trim() !== after.detail.trim(),
    "Missing matching before and after proof");
    findings.delete(finding);
  }
  requireThat(!findings.size, "Unresolved findings");
}

function validateCorrection(fix) {
  const rounds = fix.rounds;
  requireThat(fix.round === 3 &&
    typeof fix.evidence_id === "string" && /^[a-f0-9]{16,64}$/.test(fix.evidence_id) &&
    Array.isArray(rounds) && rounds.length === 3, "Missing final correction evidence");
  const findings = new Map();
  for (const [i, r] of rounds.entries()) {
    const { opus, astra } = r;
    requireThat(r.round === i + 1 && sha(r.head_sha) && r.head_sha !== fix.head_sha && sha(r.base_sha) &&
      opus.reviewer_model === "claude-opus-5-5" && opus.effort === "high" &&
      ["APPROVE", "CHANGES", "NEEDS_EVIDENCE"].includes(opus.verdict) &&
      astra.reviewer_model === "gpt-6.3-astra" && astra.effort === "high" &&
      ["CLEAR", "FINDINGS"].includes(astra.verdict) &&
      Array.isArray(r.findings) && r.findings.every(text) &&
      (r.findings.length || (opus.verdict === "APPROVE" && astra.verdict === "CLEAR")),
    "Missing round, findings or original verdict");
    for (const id of r.findings) findings.set(id, r.head_sha);
  }
  validateProof(fix, findings);
}

export async function verifyHistory(fix, target, compare) {
  for (const [i, r] of fix.rounds.entries()) {
    const next = fix.rounds[i + 1]?.head_sha ?? fix.head_sha;
    requireThat(await compare(target, r.head_sha) === r.base_sha &&
      (next === r.head_sha || await compare(r.head_sha, next) === r.head_sha), "Unverified comparison history");
  }
}

export function assess(input, entries) {
  try {
    const active = entries ?? currentEntries(input, originals(input));
    const { records, authorFamily } = ownerRecords(input, active);
    const latest = new Map();
    let fix;
    let round = 0;
    for (const r of records) {
      if (r.verdict === "AUTHOR") {
        requireThat(r.reviewer_model === undefined, "Conflicting authorship record");
        continue;
      }
      requireThat(Number.isInteger(r.round) && r.round >= 1 && r.round <= 3, "Invalid round");
      round = Math.max(round, r.round);
      if (r.verdict === "BUILDER_FIXED") {
        requireThat(!fix, "Duplicate correction");
        validateCorrection(r);
        fix = r;
        continue;
      }
      const reviewer = family(input.models, r.reviewer_model, r.effort);
      requireThat(reviewer !== authorFamily, "Author family cannot approve");
      requireThat(r.verdict !== "APPROVE" || r.findings === undefined ||
        (Array.isArray(r.findings) && !r.findings.length), "Approval with findings");
      latest.set(reviewer, r);
    }
    const approved = latest.size >= 2 &&
      [...latest.values()].every(r => r.round === round && r.verdict === "APPROVE");
    const route = fix ? "BUILDER_FIXED" : "Review";
    const state = approved ? "success" : fix ? "pending" : "failure";
    return { state, route, fix, description: route + (approved ?
      " · two independent approvals" : " · two independent approvals still required") };
  } catch {
    return { state: "failure", description: "Missing, stale or invalid review evidence" };
  }
}

// Only the trusted archive can select this route. The owner supplies the
// original evidence, never a new reviewer identity or a vote by the builder.
async function historical(io, data, entries, policy) {
  const { number, head, base, target, models, user, owner, source } = data;
  const pin = policy?.pulls?.[number];
  const { records, authorFamily } = ownerRecords(data, entries);
  const end = records.at(-1);
  const fixed = end.kind === "builder_correction" && end.verdict === "BUILDER_FIXED";
  const astra = "gpt-6.3-astra", opus = "claude-opus-5-5";
  requireThat(number !== 97 && policy?.repository === repo && pin?.candidate === head && pin.base === base &&
    pin.round === 3 && pin.opus === "APPROVE" && pin.astra === (fixed ? "FINDINGS" : "CLEAR") &&
    (fixed ? pin.reviewed !== head : pin.reviewed === head) &&
    source === repo && user.id === owner.id && user.type === "User" &&
    authorFamily === "openai" && end.author_model === astra && models[opus] === "anthropic" &&
    end === [...entries.values()].at(-1) && end.repo === repo && end.pull_number === number &&
    end.round === pin.round && end.reviewer_model === undefined &&
    digest(pin.digest) && end.evidence_sha256 === pin.digest &&
    digest(policy.quotaEvidence) && policy.quotaEvidence !== pin.digest &&
    end.quota_evidence_sha256 === policy.quotaEvidence &&
    (fixed || (end.kind === "grouped_review" && end.verdict === "RECORDED")), "Unverified campaign");

  const steps = fixed ? end.rounds : [end];
  requireThat(Array.isArray(steps) && steps.length === (fixed ? 3 : 1) &&
    steps.at(-1).head_sha === pin.reviewed && steps.at(-1).base_sha === pin.base, "Missing review rounds");
  const refs = steps.flatMap(step => [step.technical, step.supplementary]);
  // The cited pairs must be the entire suffix of owner evidence before
  // the summary. An intervening objection or a later record breaks it.
  const ids = [...entries.keys()];
  const start = ids.length - refs.length - 1;
  requireThat(start >= 0 && refs.every((id, i) => ids[start + i] === id) &&
    ids.slice(0, start).every(id => entries.get(id).head_sha !== head ||
      entries.get(id).verdict === "AUTHOR"), "Replaced or revoked evidence");

  const findings = new Map(), seen = new Set();
  for (const [i, step] of steps.entries()) {
    requireThat(step.round === (fixed ? i + 1 : 3) && sha(step.head_sha) && sha(step.base_sha) &&
      (!fixed || step.head_sha !== head), "Invalid round");
    const pair = [[step.technical, opus, "opus"], [step.supplementary, astra, "astra"]];
    for (const [id, model, key] of pair) {
      const row = entries.get(id);
      const clear = model === opus ? "APPROVE" : "CLEAR";
      const allowed = model === opus ? ["APPROVE", "CHANGES"] : ["CLEAR", "FINDINGS"];
      requireThat(row.head_sha === step.head_sha && row.base_sha === step.base_sha &&
        row.target_sha === target && row.pr_body_sha256 === end.pr_body_sha256 &&
        row.author_model === astra && row.author_effort === end.author_effort &&
        row.reviewer_model === model && high(row.effort) && row.round === step.round &&
        row.evidence_sha256 === pin.digest && digest(row.review_id) && !seen.has(row.review_id) &&
        row.review_id === policy.sources?.[step.round]?.[key] &&
        allowed.includes(row.verdict) && (step.round !== 3 || row.verdict === pin[key]) &&
        Array.isArray(row.findings) && row.findings.every(text) &&
        (row.verdict === clear ? !row.findings.length : row.findings.length > 0),
      "Missing or conflicting original review");
      seen.add(row.review_id);
      for (const finding of row.findings) findings.set(finding, step.head_sha);
    }
  }
  if (!fixed) return { state: "success", description: "Archived Opus approval and supplemental Astra CLEAR" };

  validateProof(end, findings);
  requireThat(end.reviewed_parent === pin.reviewed && text(end.checks) &&
    Number.isSafeInteger(end.check_run_id) && end.check_run_id > 0, "Missing CI evidence");
  await verifyHistory(end, target, (a, b) => compare(io, a, b));
  const commit = await io.get("commits/" + head);
  requireThat(commit.sha === head && commit.parents.length === 1 && commit.parents[0].sha === pin.reviewed,
    "Unexpected correction parent");
  const run = await io.get("actions/runs/" + end.check_run_id);
  requireThat(run.id === end.check_run_id && run.path === ciPath && run.name === "CI" &&
    run.event === "pull_request" && run.repository?.full_name === repo && run.head_repository?.full_name === repo &&
    run.head_sha === head && run.status === "completed" && run.conclusion === "success" &&
    run.pull_requests.some(p => p.number === number && p.head.sha === head), "Unverified correction CI");
  return { state: "success", description: "BUILDER_FIXED verified against archived reviews, parent and CI" };
}

const branch = async (io, ref) => {
  const tip = (await io.get("branches/" + encodeURIComponent(ref))).commit.sha;
  requireThat(sha(tip), "Missing branch");
  return tip;
};
const compare = async (io, a, b) => {
  requireThat(sha(a) && sha(b), "Missing SHA");
  const ancestor = (await io.get("compare/" + a + "..." + b)).merge_base_commit?.sha;
  requireThat(sha(ancestor), "No merge base");
  return ancestor;
};
const comments = (io, n) => io.get("issues/" + n + "/comments?per_page=100", true);
const open = io => io.get("pulls?state=open&per_page=100", true);
const matching = async (io, head) => (await open(io)).filter(p => p.head.sha === head);
const history = async (io, head) =>
  (await io.get("commits/" + head + "/statuses?per_page=100", true)).filter(s => s.context === "review-bound");

// GitHub assigns increasing comment IDs. A smaller surviving prefix means
// evidence disappeared. Status history can invalidate votes, never supply one.
const stamp = / \[rb:(\d+):(\d+):(reset|\d+)\]$/;
function lostThrough(statuses, number, entries) {
  let cutoff = 0;
  for (const status of statuses) {
    const m = status.description?.match(stamp);
    if (!m || Number(m[1]) !== number) continue;
    const id = Number(m[2]);
    requireThat(Number.isSafeInteger(id), "Invalid receipt checkpoint");
    if (m[3] === "reset" || [...entries.keys()].filter(key => key <= id).length < Number(m[3]))
      cutoff = Math.max(cutoff, id);
  }
  return cutoff;
}

function removedReceipt(event) {
  const { action, comment, changes, repository } = event;
  if (!["deleted", "edited"].includes(action) || !event.issue) return;
  requireThat(Number.isSafeInteger(comment?.user?.id), "Missing comment identity");
  if (comment.user.id !== repository.owner.id) return;
  const before = action === "deleted" ? comment.body : changes?.body?.from;
  if (typeof before === "string" && !before.trimStart().startsWith("<!-- review-bound")) return;
  requireThat(Number.isSafeInteger(comment.id) && comment.id > 0, "Missing changed receipt ID");
  return comment.id;
}

async function pull(io, n) {
  requireThat(Number.isSafeInteger(n) && n > 0, "Expected a pull request number");
  const pr = await io.get("pulls/" + n);
  requireThat(pr.number === n && pr.state === "open" && !pr.merged && pr.base.repo.full_name === repo &&
    Number.isSafeInteger(pr.user?.id) && sha(pr.head.sha), "Not an open project PR");
  return { number: n, head: pr.head.sha, ref: pr.base.ref, body: pr.body ?? "", user: pr.user,
    source: pr.head.repo?.full_name, locked: pr.locked };
}

async function comparison(io, n, pr, owner) {
  const target = await branch(io, pr.ref);
  const base = await compare(io, target, pr.head);
  const links = await matching(io, pr.head);
  requireThat(links.length === 1 && links[0].number === n, "Ambiguous head for commit status");
  return { ...pr, target, base, owner, models: trustedModels, comments: await comments(io, n) };
}

// The event selects a PR. No artifacts, source, policy or executable input come from the PR.
export async function consume(io, event, policy = archive) {
  requireThat(event.repository.full_name === repo, "Unexpected repository");
  const run = event.workflow_run;
  if (event.schedule || run?.event === "push") {
    const sweep = Boolean(event.schedule);
    if (!sweep && !(run.status === "completed" && text(run.head_branch) && sha(run.head_sha) &&
      ((run.name === "CI" && run.path === ciPath && run.head_branch === "main") ||
       (run.name === "Review metadata" && run.path === metadata)))) return;
    // A push can invalidate several unchanged heads. Never rely on the
    // triggering workflow's PR list, checkout, result or supplied artifacts.
    let state = "success";
    for (const pr of await open(io)) {
      if (!sweep && pr.base.ref !== run.head_branch) continue;
      try {
        if (await verifyOne(io, event, policy, pr.number, true) === "failure") state = "failure";
      } catch {
        state = "failure"; // Keep checking other affected PRs after a race or delivery error.
      }
    }
    return state;
  }
  let n;
  if (run) {
    if (run.event !== "pull_request" || !((run.name === "CI" && run.path === ciPath) ||
        (run.name === "Review metadata" && run.path === metadata)) ||
        run.status !== "completed" || !sha(run.head_sha)) return;
    const [candidate] = await matching(io, run.head_sha);
    if (!candidate) return;
    n = candidate.number;
  } else if (event.issue?.pull_request) n = event.issue.number;
  else return;
  return verifyOne(io, event, policy, n, false, run?.head_sha);
}

async function verifyOne(io, event, policy, n, invalidateOnly, expectedHead) {
  const pr = await pull(io, n);
  if (expectedHead && expectedHead !== pr.head) return;
  let result, checkpoint = "";
  try {
    const removed = removedReceipt(event);
    if (removed) checkpoint = ` [rb:${n}:${removed}:reset]`;
    const statuses = await history(io, pr.head);
    if (invalidateOnly && statuses[0]?.state !== "success") return;
    requireThat(!removed, "Owner evidence removed");
    requireThat(event.repository.default_branch === "main" && await branch(io, "main") === io.trusted,
      "Untrusted default revision");
    const data = await comparison(io, n, pr, event.repository.owner);
    const all = originals(data);
    if (all.size) checkpoint = ` [rb:${n}:${[...all.keys()].at(-1)}:${all.size}]`;
    const entries = currentEntries(data, all, lostThrough(statuses, n, all));
    const last = [...entries.values()].at(-1);
    result = last?.mode === "neon-quota-outage"
      ? await historical(io, data, entries, policy)
      : assess(data, entries);
    if (result.fix) await verifyHistory(result.fix, data.target, (a, b) => compare(io, a, b));
    const links = await matching(io, pr.head);
    requireThat(links.length === 1 && links[0].number === n && await branch(io, "main") === io.trusted &&
      await branch(io, pr.ref) === data.target &&
      JSON.stringify(await comments(io, n)) === JSON.stringify(data.comments) &&
      JSON.stringify(await history(io, pr.head)) === JSON.stringify(statuses), "Changed comparison");
  } catch {
    result = { state: "failure", description: "Review comparison incomplete or changed" };
  }
  const current = await pull(io, n);
  requireThat(current.head === pr.head, "PR changed");
  const stable = current.ref === pr.ref && current.body === pr.body && current.user.id === pr.user.id &&
    current.source === pr.source;
  const state = stable && result.state === "success" ? "success" : "failure";
  if (invalidateOnly && state === "success") return;
  const description = (stable ? result.description : "PR changed during verification") + checkpoint;
  await io.post(pr.head, { state, description, context: "review-bound" });
  return state;
}

// A delivery failure and a correctly delivered refusal are different preflight outcomes.
export async function preflight(io, n, reviewers) {
  const info = await io.get("");
  requireThat(info.full_name === repo && info.default_branch === "main" &&
    info.permissions?.push && (await io.actor()).id === info.owner.id,
    "No verified owner receipt path");
  const tip = await branch(io, info.default_branch);
  const installed = await io.get("actions/workflows/review-bound.yml");
  requireThat(installed.state === "active" && installed.path === workflow, "Inactive review consumer");
  for (const file of [workflow, metadata, archiveFile, ".github/review-models.json", "scripts/review-bound.mjs"]) {
    const remote = await io.get("contents/" + file + "?ref=" + tip);
    requireThat(Buffer.from(remote.content, "base64").toString() === read(file), "Consumer differs from default branch");
  }
  const pr = await pull(io, n);
  requireThat(!pr.locked, "PR is locked");
  const data = await comparison(io, n, pr, info.owner);
  const all = originals(data);
  requireThat(![...all.values()].some(r => r.verdict === "BUILDER_FIXED" || r.round >= 3),
    "Final round already recorded");
  const statuses = await history(io, pr.head);
  requireThat(!lostThrough(statuses, n, all), "Cannot verify the full round history");
  const entries = currentEntries(data, all);
  const { records, authorFamily } = ownerRecords(data, entries);
  requireThat(records.some(r => r.verdict === "AUTHOR") && assess(data, entries).route === "Review",
    "No valid current owner authorship receipt");
  const [one, first, two, second] = reviewers;
  requireThat(reviewers.length === 4 && new Set([authorFamily, family(trustedModels, one, first),
    family(trustedModels, two, second)]).size === 3, "Unsupported reviewer pair");
  const status = statuses[0];
  const id = status?.target_url?.match(/\/actions\/runs\/(\d+)$/)?.[1];
  requireThat(id && (status.state === "success" || (status.state === "failure" &&
    status.description?.replace(stamp, "") === "Review · two independent approvals still required")) &&
    status.creator?.login === "github-actions[bot]" &&
    status.target_url === "https://github.com/" + repo + "/actions/runs/" + id, "No consumer status");
  const run = await io.get("actions/runs/" + id);
  const { jobs } = await io.get("actions/runs/" + id + "/jobs");
  requireThat(Number.isSafeInteger(installed.id) && run.workflow_id === installed.id && run.conclusion === status.state &&
    run.status === "completed" && run.path === workflow && run.head_sha === tip &&
    ["workflow_run", "issue_comment"].includes(run.event) && ["failure", "success"].includes(run.conclusion) &&
    jobs.some(j => j.name === "verify-review-bound" && j.conclusion === status.state),
  "Consumer has no completed delivery");
  requireThat(JSON.stringify(await pull(io, n)) === JSON.stringify(pr) &&
    await branch(io, "main") === tip && await branch(io, pr.ref) === data.target &&
    JSON.stringify(await comments(io, n)) === JSON.stringify(data.comments) &&
    JSON.stringify(await history(io, pr.head)) === JSON.stringify(statuses), "Comparison changed");
  return { head: pr.head, mergeBase: data.base };
}

function api(path, args = [], body) {
  const raw = execFileSync("gh", ["api", "--hostname", "github.com", path, ...args],
    { encoding: "utf8", input: body, maxBuffer: 32 * 1024 * 1024 });
  return JSON.parse(raw);
}
const io = {
  actor: () => api("user"),
  get(path, paginate = false) {
    const endpoint = "repos/" + repo + (path ? "/" + path : "");
    return paginate ? api(endpoint, ["--paginate", "--slurp"]).flat() : api(endpoint);
  },
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, number, ...reviewers] = process.argv.slice(2);
  if (command === "preflight") {
    console.log(await preflight(io, Number(number), reviewers));
  } else {
    const env = process.env;
    requireThat(command === "consume" && env.GITHUB_REPOSITORY === repo &&
      ["issue_comment", "workflow_run", "schedule"].includes(env.GITHUB_EVENT_NAME) && sha(env.GITHUB_SHA) &&
      /^\d+$/.test(env.GITHUB_RUN_ID), "Expected the default-branch review workflow");
    const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
    const ref = "refs/heads/" + event.repository.default_branch;
    requireThat(env.GITHUB_REF === ref && env.GITHUB_WORKFLOW_REF === repo + "/" + workflow + "@" + ref &&
      execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim() === env.GITHUB_SHA,
    "Expected the trusted event revision");
    const post = (head, status) => api("repos/" + repo + "/statuses/" + head, ["--method", "POST", "--input", "-"],
      JSON.stringify({ ...status, target_url: "https://github.com/" + repo + "/actions/runs/" + env.GITHUB_RUN_ID }));
    const result = await consume({ ...io, trusted: env.GITHUB_SHA, post }, event);
    if (result && result !== "success") process.exitCode = 1;
  }
}
