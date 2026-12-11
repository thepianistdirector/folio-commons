# Folio Commons Progress

This file tracks verified, merged repository state. Unmerged branches and planned tasks are tracked in GitHub Issues and PRs.

## Current Milestone

- **Phase:** Launch Readiness & M1 Kickoff
- **Tracking issue:** [Issue #1 — Roadmap Execution: Launch Readiness & v0.1 Vertical Slice](https://github.com/thepianistdirector/folio-commons/issues/1)
- **License detection:** `gh api repos/thepianistdirector/folio-commons/license --jq .license.spdx_id` returns `AGPL-3.0`.

## Completed & Verified

- **2026-12-08 (Owner Interview):** Recorded project direction (`scope: project:folio-commons`) covering 12-month north star (self-hosted real-time collaborative web app), first users/contributors (technical teams/analysts + agent developers), `v0.1` vertical slice target, and out-of-scope boundary (hosted cloud SaaS out; complex Office `.xlsx`/`.docx`/`.pptx` import/export in from the start).
- **2026-12-08 (T1 — Contributor Foundation):** Added `AGENTS.md`, updated `ROADMAP.md`, `README.md`, `CONTRIBUTING.md`, initialized `PROGRESS.md` and `BLOCKERS.md`, added `scripts/validate-repo.mjs`, `.github/review-models.json`, and `.github/workflows/ci.yml`.
- **2026-12-08 (T2 — Ambitious Vision, Tanduna Quests & Review Gate):** Upgraded `ROADMAP.md`, `README.md`, and `AGENTS.md` to the full 12-month Q1–Q4 user-impact vision (`owner: 2026-12-08-folio-commons-folio-commons-ambition-directi-5cbe83`), published 12 contributor quests in `tanduna/quests.json`, added `scripts/validate-quests.mjs` to CI, and enabled `.github/workflows/review-bound.yml` enforcing two distinct cross-family `APPROVE` verdicts per head SHA.

- **2026-12-08 (T3 — Core Document Graph):** Added the TypeScript + Vitest workspace and `packages/core`: typed memo-sheet-slide graph ([spec](docs/spec/memo-sheet-slide-model.md)), forward/backward provenance across sheet, memo and slide with cycle and stale-reference reporting, the agent permission boundary (`PermissionError`), stale-revision rejection (`StaleRevisionError`), and proposal isolation. CI runs `npm ci`, `npm run typecheck`, and `npm test` on `ubuntu-latest`.

- **2026-12-08 (Roadmap depth):** Rewrote README.md and ROADMAP.md in plain language with a 3-month, 12-month, 3-year and 5-year roadmap. Planned the next quarter in `tanduna/quests.json` as nine waves of 46 quests, each with step-by-step instructions, a size and a specific test command; `scripts/validate-quests.mjs` now checks waves, sizes, instructions, readiness against dependencies and wave order. Added four AI-generated illustrations under `docs/assets/` (now `docs/assets/tanduna/`) with their prompts in `IMAGES.md`, replacing the earlier concept image that had text baked in.

- **2026-12-08 (Quarter in six waves):** Regrouped the quarter in `tanduna/quests.json` into six two-week waves (Dec 8 to Mar 1) of 59 quests, adding eleven new quests (more formula functions, row and column moves, agent snapshots, proposal summaries, Word import and export, and PowerPoint export, a compatibility scoreboard, browser undo, open and Excel import) and bringing the MCP server (FC-Q10) and keyboard and screen-reader checks (FC-Q12) into this quarter. Added `tanduna/roadmap.json` (vision, 5-year, 3-year and 12-month horizons, four quarters) with `scripts/validate-roadmap.mjs`, run by `scripts/validate-repo.mjs`, and regenerated README.md and ROADMAP.md from the same source.

- **2026-12-08 (Plan review fixes and Tanduna files):** Applied the Tanduna plan review findings to `tanduna/quests.json` (FC-Q26 may edit the proposal review module; actor header for the local API in FC-Q42 and its use in FC-Q58; FC-Q32 may extend the package schema; concrete checks for FC-Q44, FC-Q45, FC-Q49 and FC-Q55; FC-Q51 also waits for FC-Q16). Added `tanduna/quarter-plan.json` with the six-wave grouping to apply once Tanduna can re-plan published quests, and moved the illustrations to `docs/assets/tanduna/` with `images.json` (file, alt text, cover).

- **2026-12-09 (Six-wave plan published on Tanduna):** The corrected six-wave plan (55 quests) passed review and is published on Tanduna; `tanduna/quarter-plan.json` records its publication and task IDs. README.md and ROADMAP.md state the publication status.

- **2026-12-09 (Quarter consolidated into 40 bigger quests):** Following the owner's quality review, `tanduna/quests.json` now holds 44 quests: 18 groups of small quests that were steps of one change are merged into one quest each, 11 are kept, and 11 are new or re-scoped (lookup and date functions, full .xlsx import, .pptx import with live charts, container self-hosting with backup, accounts and roles, a reference MCP agent, PDF export, version history, the browser memo and slide editors, and live multi-user rooms). Quests may carry `max_changed_lines` above their size default with the reason in the quest. The 40 non-Foundation quests are published on Tanduna as one plan and every quest of the six-wave plan is superseded with a pointer to its replacement; `tanduna/quarter-plan.json` records both publications. The 26 GitHub issues of merged-away quests are closed with a link to the quest that absorbed them.

## Public plan checked on 2026-12-11

The public project lists 44 active quests in eight waves, with 55 replacements excluded. Seven were open, 37 waiting and none completed. At `b4e303bf`, `npm ci && npm run check` passed 16 core tests on Node 24. The 60 catalog entries at that commit included future work. See the [reconciliation](ROADMAP.md) for the current grouping.

## Up Next

- The quarter's quests in [ROADMAP.md](ROADMAP.md), starting with the shared fixtures (FC-Q01 to FC-Q03) and the formula parser (FC-Q05).
