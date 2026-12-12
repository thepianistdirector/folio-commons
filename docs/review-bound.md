# Review evidence and preflight

Run the check from the installed default branch in a trusted checkout. The repository owner must already have recorded authorship for the current comparison. Use an existing authenticated GitHub CLI session. For example, an eligible OpenAI author can have this reviewer pair.

```sh
node scripts/review-bound.mjs preflight 123 claude-opus-5-5 high gemini-4-neon high
```

Replace 123 with the PR number. The command reads GitHub and exits nonzero if the active consumer differs from the trusted checkout, the current head lacks a delivered status from that workflow, the signed-in owner cannot supply receipts, or either model or effort is ineligible. An existing owner record proves the comment path was used. A job that delivered a refusal can demonstrate a working consumer. A startup failure cannot. The command never starts an audit. Do not start another round after the third.

## Where the evidence comes from

The default branch handles completed PR runs of CI and changes to PR comments. It checks out only its own pinned revision. It never runs the proposed code or consumes candidate artifacts. CI remains separate and must pass. A policy draft cannot authorize its own adoption.

Each receipt is one new, unedited PR issue comment from the personal repository owner. Begin with the literal marker `<!-- review-bound v2 -->` on its own line followed by one fenced JSON object and nothing else. The owner must check actual runtime identities, outputs and original reports before recording them. No credentials, personal data or private reports belong in a comment. GitHub authenticates the account. The workflow cannot attest to a model run on its own.

- Every record needs the exact `author_model`, `author_effort`, full `head_sha` and `base_sha` (the merge base with the live target). Start with `verdict` equal to `AUTHOR`. This receipt grants no approval. Keep the original PR declaration. Astra requires its own matching effort line. Never relabel a historical author.
- Ordinary decisions add `round` (1 to 3), `reviewer_model`, `effort` and `verdict`. Only two independent families with current `APPROVE` decisions in the same latest round can pass. A later decision from a family supersedes its previous one. Require `high` or `xhigh` and exact supported IDs. The medium Neon variant cannot qualify. Existing v1 decisions still need complete evidence. Old records remain historical.
- For a final correction use `verdict` equal to `BUILDER_FIXED`, `round` 3, exact `builder_model`, `builder_effort` and the hexadecimal `evidence_id` (16 to 64 characters). This route covers a correction by the original eligible model. Preserve other authorship separately if that cannot be established.
- Include three ordered entries in `rounds`. Each has `round`, the original full `head_sha` and `base_sha`, a `findings` array of IDs, and `opus` and `astra` objects with the exact `reviewer_model`, `effort` and `verdict`. Keep Opus 5.5 High outcomes (`APPROVE`, `CHANGES`, `NEEDS_EVIDENCE`) and Astra 6.3 High outcomes (`CLEAR`, `FINDINGS`, `UNVERIFIED`) unchanged. Record unresolved evidence as findings.
- In `corrections`, cover each finding exactly once with `finding`, `change`, `before` and `after`. Each test record needs `sha`, the same `command`, `result` (`FAIL` before and `PASS` after) and observed `detail`. Use the last reviewed head with that finding and the corrected head. Verify history against GitHub. Missing proof blocks the route.

A verified correction alone is pending. Supplementary findings, builder evidence and PR descriptions never supply an independent approval. Retain the original verdicts and leave unresolved work in draft. Check the reader offline with `npm test -- scripts/review-bound.test.mjs`.
