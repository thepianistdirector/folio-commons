# Review evidence and preflight

## Before spending a review round

Use a trusted checkout of the installed `main` and the owner's existing GitHub CLI session. First verify the original author and record an `AUTHOR` receipt for this comparison. Then run the read-only preflight with the PR number and both proposed reviewer IDs and efforts. For example, for an Astra author on PR 123, run

```sh
node scripts/review-bound.mjs preflight 123 claude-opus-5-5 high gemini-4-neon high
```

The command reads the author from the receipt and checks the PR declaration. It compares the reader, both workflows, model registry and archive with live main. It checks the owner comment path, two independent reviewer families and a delivered status linked to the installed workflow and job. A normal refusal for missing approvals proves delivery. A startup failure, locked PR, stale comparison or missing status blocks spending. Stop on any error. Repeat after a change. Never request a fourth round, even on a replacement head. The command schedules nothing and grants no approval.

## Trusted reader

Only code and data from the event's immutable main commit run with status access. Creating, editing or deleting a PR conversation comment wakes the reader. Completed PR runs of CI or Review metadata can also wake it. The latter is a permissionless notification on PR edits. Neither trigger supplies a verdict. The reader checks the unique open PR, actual head, live target branch, merge base and original comments through GitHub reads. It checks again before delivering one definitive `review-bound` commit status. Incomplete evidence reports failure. It never runs PR code, opens an artifact or executes commands from receipts.

When the target advances, the completed main push CI run or a permissionless branch push notification wakes the main reader. It rechecks green heads targeting that branch. A scheduled check every two hours covers missed notifications and older branches without the notifier. These checks can revoke a stale success and never grant one. Delivery is asynchronous. Confirm the live target again before integration.

Keep CI, Gauntlet and branch protections separate. Recheck the integration result after target movement. This draft cannot install itself or use the historical exception for #97.

## Owner comments

Only the personal repository owner may attest verified originals. Use one new, unedited PR conversation comment per record. Start with `<!-- review-bound v2 -->` on its own line followed by one fenced JSON object and nothing else. Keep private reports, session links, identities and credentials out of comments. GitHub authenticates the account. The owner must check actual model runs, findings and observations against the retained evidence.

- Bind every record to full lowercase commit IDs in `head_sha`, `target_sha` (live tip) and `base_sha` (merge base). Compute `pr_body_sha256` as lowercase SHA-256 over the exact UTF-8 GitHub PR body, preserving whitespace and line endings. Treat a missing body as empty. A changed binding invalidates evidence.
- Use exact `author_model` and `author_effort`. Start with `verdict` set to `AUTHOR`. It grants no vote. Match the single `Built-by:` declaration. For `gpt-6.3-astra` require a matching `Built-by-effort:` line. Use only `high` or `xhigh`. A literal `gpt-6.2-astra` remains historical. Generic labels such as `gpt-6` cannot identify Astra. Never relabel prior work or infer missing effort.
- For an external human contributor without either declaration, attest `author_model` as `external` and omit `author_effort`. The account must differ from the owner. Both independent reviewers still need registered models and sufficient effort.
- Ordinary decisions include `round` (1–3), `reviewer_model`, `effort` and `verdict`. Two distinct families outside the author's family must each give `APPROVE` in the same latest round. A later decision supersedes that family's vote. A literal medium Neon model cannot qualify. Earlier v1 decisions need the same complete bindings.

## Changing or withdrawing evidence

Keep old comments intact. After the target, merge base or description changes, record a complete fresh set of verified receipts for the live comparison. Only records after the last stale binding can count. One new vote cannot reuse a prior vote. Keep the same author, the latest round and any required correction. Replace an archived group in full, including all referenced comments. Never relabel a prior decision or start an extra review round.

The reader appends a small checkpoint to the same status description. It records the PR number, last owner receipt ID and count of receipts through that ID. Removing an owner receipt or editing away its marker leaves a reset boundary. The reader also checks prior counts against surviving records to detect missing evidence on later events. Only fresh evidence beyond the boundary can qualify. A checkpoint can block a decision and never supplies a vote. If the history cannot be verified, stop before spending.

## Ordinary final correction

A `BUILDER_FIXED` disposition records a correction by the original eligible model. Include `round` 3, `builder_model`, `builder_effort` and hexadecimal `evidence_id` (16–64 characters). Omit `reviewer_model`. Preserve all three ordered `rounds`, each with `round`, original `head_sha`, `base_sha`, a `findings` array of stable IDs and `opus` and `astra` objects with exact reviewer model, effort and verdict. Preserve original outcomes. An unverified audit blocks verification.

For every finding ID include exactly one entry in `corrections` with `finding` (ID), `change`, `before` and `after`. Include `sha`, identical `command`, `result` and distinct observed `detail` in both observations. Show `FAIL` at the last reviewed head reporting that finding and `PASS` on the corrected head. Missing proof blocks the route. A verified ordinary correction remains pending independent approvals and the commit status stays red.

## Historical grouped evidence

The [pinned archive](../.github/grouped-reviews.json) contains only historical digests and candidate bindings. An empty archive grants no exception. This adapts the [Build Commons contract](https://github.com/thepianistdirector/build-commons/blob/83ac4e327a241276479d77bacda5b25272d54f85/.github/review-bound.md) to Folio's v2 receipts, exact body bytes and structured regression proof.

For an eligible owner-authored Astra candidate, verify the original campaign row before recording anything. Keep the live target, exact body, author, effort and full per-PR `evidence_sha256` on every record. Cite the actual reviewed head and its merge base for each pair. Record the technical result first and supplementary result second, each with the round, exact reviewer and effort, original verdict, `findings` array and distinct `review_id` from that round's provider digest. Never turn a supplemental audit into a vote.

The final owner record binds the candidate and adds `mode` equal to `neon-quota-outage`, `repo`, numeric `pull_number`, `round` 3 and `quota_evidence_sha256`. Omit `reviewer_model`. Use numeric owner comment IDs in chronological order. Keep the cited records consecutive among owner evidence. An intervening withdrawal or later owner record invalidates the group.

- **Unchanged candidate.** Require Opus 5.5 `APPROVE` and Astra 6.3 `CLEAR` on the pinned head with empty findings. Use `kind` equal to `grouped_review`, `verdict` equal to `RECORDED` and the two IDs in `technical` and `supplementary`.
- **Corrected candidate.** Use `kind` equal to `builder_correction`, `verdict` equal to `BUILDER_FIXED`, builder fields and structured `corrections` as above. Use the full evidence digest in place of the short ID. Each of three ordered `rounds` references two original comments via `technical` and `supplementary` alongside `round`, `head_sha` and `base_sha`. Preserve all findings, including the final Astra findings. Require final Opus approval. Supply `reviewed_parent`, `checks` and numeric `check_run_id` (the Actions workflow run ID). The reader verifies ancestry, each merge base, the sole parent and successful Folio PR CI for that exact PR and corrected commit.

Run the offline reader and preflight fixtures with `npm test -- scripts/`. Passing synthetic fixtures supplies no evidence about a live PR.
