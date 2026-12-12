import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const repo = "thepianistdirector/folio-commons";
const workflow = ".github/workflows/review-bound.yml";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const trustedModels = JSON.parse(read(".github/review-models.json")).models;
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

function ownerRecords({ comments, owner, head, base, body, models }) {
  requireThat(sha(head) && sha(base) && owner.type === "User" && Number.isSafeInteger(owner.id),
    "Missing comparison or repository owner");
  const records = [];
  for (const c of comments) {
    if (c.user?.id !== owner.id || c.user.type !== "User" || c.user.login !== owner.login) continue;
    const source = c.body?.trim() ?? "";
    if (!source.startsWith("<!-- review-bound ")) continue;
    const match = /^<!-- review-bound v([12]) -->\s*```json\s+([\s\S]*?)\s*```$/.exec(source);
    requireThat(match && c.created_at && c.created_at === c.updated_at, "Invalid or edited owner record");
    const record = JSON.parse(match[2]);
    requireThat(sha(record.head_sha) && sha(record.base_sha), "Missing receipt revision");
    if (record.head_sha !== head || record.base_sha !== base) continue;
    requireThat(match[1] === "2" || !["AUTHOR", "BUILDER_FIXED"].includes(record.verdict),
      "Use the current receipt format");
    records.push(record);
  }
  // Trust the repository owner's bound assertion. PR metadata can only veto it.
  const first = records[0];
  requireThat(first, "Missing owner evidence for head and merge base");
  const authorFamily = family(models, first.author_model, first.author_effort);
  const declarations = prefix => body.split(/\r?\n/).map(x => x.trim())
    .filter(x => x.startsWith(prefix)).map(x => x.slice(prefix.length).trim());
  const ids = declarations("Built-by:");
  const efforts = declarations("Built-by-effort:");
  requireThat(ids.length === 1 && ids[0] === first.author_model &&
    (efforts.length === 1 ? efforts[0] === first.author_effort :
      efforts.length === 0 && first.author_model !== "gpt-6.3-astra"), "Author declaration mismatch");
  requireThat(records.every(r => r.author_model === first.author_model && r.author_effort === first.author_effort),
    "Inconsistent author evidence");
  return { records, authorFamily };
}

function validateCorrection(fix) {
  const rounds = fix.rounds;
  requireThat(fix.round === 3 && fix.builder_model === fix.author_model && high(fix.builder_effort) &&
    typeof fix.evidence_id === "string" && /^[a-f0-9]{16,64}$/.test(fix.evidence_id) &&
    Array.isArray(rounds) && rounds.length === 3, "Missing final correction evidence");
  const findings = new Map();
  for (const [i, r] of rounds.entries()) {
    const { opus, astra } = r;
    requireThat(r.round === i + 1 && sha(r.head_sha) && r.head_sha !== fix.head_sha && sha(r.base_sha) &&
      opus.reviewer_model === "claude-opus-5-5" && opus.effort === "high" &&
      ["APPROVE", "CHANGES", "NEEDS_EVIDENCE"].includes(opus.verdict) &&
      astra.reviewer_model === "gpt-6.3-astra" && astra.effort === "high" &&
      ["CLEAR", "FINDINGS", "UNVERIFIED"].includes(astra.verdict) &&
      Array.isArray(r.findings) && r.findings.every(text) &&
      (r.findings.length || (opus.verdict === "APPROVE" && astra.verdict === "CLEAR")),
    "Missing round, findings or original verdict");
    for (const id of r.findings) findings.set(id, r.head_sha);
  }
  requireThat(findings.size && Array.isArray(fix.corrections), "Missing findings or corrections");
  for (const { finding, change, before, after } of fix.corrections) {
    requireThat(findings.has(finding) && text(change) && before.sha === findings.get(finding) &&
      after.sha === fix.head_sha && text(before.command) && before.command === after.command &&
      before.result === "FAIL" && after.result === "PASS" && text(before.detail) && text(after.detail),
    "Missing matching before and after proof");
    findings.delete(finding);
  }
  requireThat(!findings.size, "Unresolved findings");
}

export async function verifyHistory(fix, target, compare) {
  for (const [i, r] of fix.rounds.entries()) {
    const next = fix.rounds[i + 1]?.head_sha ?? fix.head_sha;
    requireThat(await compare(target, r.head_sha) === r.base_sha &&
      (next === r.head_sha || await compare(r.head_sha, next) === r.head_sha), "Unverified comparison history");
  }
}

export function assess(input) {
  try {
    const { records, authorFamily } = ownerRecords(input);
    const latest = new Map();
    let fix;
    let round = 0;
    for (const r of records) {
      if (r.verdict === "AUTHOR") continue;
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
const matching = async (io, head) =>
  (await io.get("pulls?state=open&per_page=100", true)).filter(p => p.head.sha === head);

async function pull(io, n) {
  requireThat(Number.isSafeInteger(n) && n > 0, "Expected a pull request number");
  const pr = await io.get("pulls/" + n);
  requireThat(pr.number === n && pr.state === "open" && pr.base.repo.full_name === repo &&
    sha(pr.head.sha), "Not an open project PR");
  return { head: pr.head.sha, ref: pr.base.ref, body: pr.body ?? "" };
}

async function comparison(io, n, pr, owner) {
  const target = await branch(io, pr.ref);
  const base = await compare(io, target, pr.head);
  const links = await matching(io, pr.head);
  requireThat(links.length === 1 && links[0].number === n, "Ambiguous head for commit status");
  return { ...pr, target, base, owner, models: trustedModels, comments: await comments(io, n) };
}

// The event selects a PR. No artifacts, source, policy or executable input come from the PR.
export async function consume(io, event) {
  requireThat(event.repository.full_name === repo, "Unexpected repository");
  const run = event.workflow_run;
  let n;
  if (run) {
    if (run.event !== "pull_request" || run.name !== "CI" || run.path !== ".github/workflows/ci.yml" ||
        run.status !== "completed" || !sha(run.head_sha)) return;
    const [candidate] = await matching(io, run.head_sha);
    if (!candidate) return;
    n = candidate.number;
  } else if (event.issue?.pull_request) n = event.issue.number;
  else return;
  const pr = await pull(io, n);
  if (run && run.head_sha !== pr.head) return;
  let result;
  try {
    const data = await comparison(io, n, pr, event.repository.owner);
    result = assess(data);
    if (result.fix) await verifyHistory(result.fix, data.target, (a, b) => compare(io, a, b));
    requireThat(await branch(io, pr.ref) === data.target &&
      JSON.stringify(await comments(io, n)) === JSON.stringify(data.comments), "Changed comparison");
  } catch {
    result = { state: "failure", description: "Review comparison incomplete or changed" };
  }
  const current = await pull(io, n);
  requireThat(current.head === pr.head && current.ref === pr.ref && current.body === pr.body, "PR changed");
  const { state, description } = result;
  await io.post(pr.head, { state, description, context: "review-bound" });
  return state;
}

// A delivery failure and a correctly delivered refusal are different preflight outcomes.
export async function preflight(io, n, reviewers) {
  const info = await io.get("");
  requireThat(info.full_name === repo && info.permissions?.push && (await io.actor()).id === info.owner.id,
    "No verified owner receipt path");
  const tip = await branch(io, info.default_branch);
  const installed = await io.get("actions/workflows/review-bound.yml");
  requireThat(installed.state === "active" && installed.path === workflow, "Inactive review consumer");
  for (const file of [workflow, ".github/review-models.json", "scripts/review-bound.mjs"]) {
    const remote = await io.get("contents/" + file + "?ref=" + tip);
    requireThat(Buffer.from(remote.content, "base64").toString() === read(file), "Consumer differs from default branch");
  }
  const pr = await pull(io, n);
  const data = await comparison(io, n, pr, info.owner);
  const { records, authorFamily } = ownerRecords(data);
  requireThat(records.some(r => r.verdict === "AUTHOR"), "No current owner authorship receipt");
  requireThat(!records.some(r => r.verdict === "BUILDER_FIXED" || r.round >= 3),
    "Final round already recorded");
  const [one, first, two, second] = reviewers;
  requireThat(reviewers.length === 4 && new Set([authorFamily, family(trustedModels, one, first),
    family(trustedModels, two, second)]).size === 3, "Unsupported reviewer pair");
  const statuses = await io.get("commits/" + pr.head + "/statuses?per_page=100", true);
  const status = statuses.find(s => s.context === "review-bound");
  const id = status?.target_url?.match(/\/actions\/runs\/(\d+)$/)?.[1];
  requireThat(id && status.creator?.login === "github-actions[bot]" &&
    status.target_url === "https://github.com/" + repo + "/actions/runs/" + id, "No consumer status");
  const run = await io.get("actions/runs/" + id);
  const { jobs } = await io.get("actions/runs/" + id + "/jobs");
  requireThat(run.status === "completed" && run.path === workflow && run.head_sha === tip &&
    ["workflow_run", "issue_comment"].includes(run.event) && ["failure", "success"].includes(run.conclusion) &&
    jobs.some(j => j.name === "verify-review-bound" && ["failure", "success"].includes(j.conclusion)),
  "Consumer has no completed delivery");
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
      ["issue_comment", "workflow_run"].includes(env.GITHUB_EVENT_NAME) && sha(env.GITHUB_SHA) &&
      /^\d+$/.test(env.GITHUB_RUN_ID), "Expected the default-branch review workflow");
    const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
    const ref = "refs/heads/" + event.repository.default_branch;
    requireThat(env.GITHUB_REF === ref && env.GITHUB_WORKFLOW_REF === repo + "/" + workflow + "@" + ref &&
      execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim() === env.GITHUB_SHA,
    "Expected the trusted event revision");
    const post = (head, status) => api("repos/" + repo + "/statuses/" + head, ["--method", "POST", "--input", "-"],
      JSON.stringify({ ...status, target_url: "https://github.com/" + repo + "/actions/runs/" + env.GITHUB_RUN_ID }));
    const result = await consume({ ...io, post }, event);
    if (result && result !== "success") process.exitCode = 1;
  }
}
