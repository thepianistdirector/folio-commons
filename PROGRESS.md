# Folio Commons Progress

This file tracks verified, merged repository state. Unmerged branches and planned tasks are tracked in GitHub Issues and PRs.

## Current Milestone

- **Phase:** Launch Readiness & M1 Kickoff
- **Tracking issue:** [Issue #1 — Roadmap Execution: Launch Readiness & v0.1 Vertical Slice](https://github.com/thepianistdirector/folio-commons/issues/1)
- **License detection:** `gh api repos/thepianistdirector/folio-commons/license --jq .license.spdx_id` returns `AGPL-3.0`.

## Completed & Verified

- **2026-12-08 (Owner Interview):** Recorded project direction (`scope: project:folio-commons`) covering 12-month north star (self-hosted real-time collaborative web app), first users/contributors (technical teams/analysts + agent developers), `v0.1` vertical slice target, and out-of-scope boundary (hosted cloud SaaS out; complex Office `.xlsx`/`.docx`/`.pptx` import/export in from the start).
- **2026-12-08 (T1 — Contributor Foundation):** Added `AGENTS.md`, updated `ROADMAP.md`, `README.md`, `CONTRIBUTING.md`, initialized `PROGRESS.md` and `BLOCKERS.md`, added `scripts/validate-repo.mjs`, `.github/review-models.json`, and `.github/workflows/ci.yml`.

## Up Next

- **T2:** Publish `tanduna/quests.json` (10 scoped contributor quests) with validator in CI, add `.github/workflows/review-bound.yml`, and open matching GitHub issues labeled `quest` / `good first issue`.
- **T3–T8:** Build the `v0.1` TypeScript vertical slice (`packages/core`, `fixtures/`, `packages/office-bridge`, `packages/server`, `packages/web`) test-first via reviewed PRs.
