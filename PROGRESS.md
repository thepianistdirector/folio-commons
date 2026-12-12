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

## Up Next

- The quarter's quests in [ROADMAP.md](ROADMAP.md), starting with the shared fixtures (FC-Q01 to FC-Q03) and the formula parser (FC-Q05).

## Three-location model

The briefing module accepts three unquoted rows in a declared monthly unit. It computes income less rent, handles ties and links the three margins into the existing memo and slide graph. Run `npm test -- packages/briefing/tests/model.test.ts`. This narrow model does not calculate arbitrary spreadsheet formulas.

### Independent reader copy

Approve a selection of two or three sites. The reader receives only aliases by position, rents, income, units and an edition ID. A reply can propose rents and a chart title. Local reviewers can refuse stale changes and reopen a private archive by replay. Run `npm test -- packages/briefing/tests/review.test.ts`. Local labels and IDs are not authentication. Do not share the private archive.

### Local analysis and portable reply

[Try the CLI and module](packages/briefing/README.md) on a synthetic reader copy. The same operations calculate a rent threshold, simulate a change, prepare a proposal and export a file map. The Fetch adapter starts no server. A language model is optional and not included.

### Local comparison editor

Build with `npm run studio` and [follow the three-site example](packages/briefing/README.md). Edit the sheet, memo and slide in one offline HTML file. Download and reopen the private archive to keep edits and history. The recommendation updates separately from the author's text.

### Selective exchange in the local editor

The [two-session exercise](packages/briefing/README.md#return-a-challenge-without-sharing-your-project) shares only selected figures, preserves an approved copy and tests a human correction against a returned proposal. Run `npm run test:studio` with a local Chromium executable. No approval or project is transmitted automatically.

### Reader tools over stdio

[Connect an authorized MCP client](packages/briefing/README.md#connect-a-local-mcp-client-to-one-edition) to one preselected reader copy. Read-only access is the default. An explicit startup option permits proposals. The human review step stays in the editor.

### Editable reader export

[Download an Office ZIP](packages/briefing/README.md#take-the-selected-figures-into-office-files) in the reader or build one locally. Only the generated workbook recalculates in a compatible spreadsheet application. The memo and slide are editable snapshots. The loss report describes the chart fallback. Independent reopen checks exercise the synthetic example only.
