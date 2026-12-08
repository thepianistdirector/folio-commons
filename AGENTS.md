# Folio Commons — Agent & Contributor Instructions

This file defines repository conventions, recorded owner decisions, and verification rules for Folio Commons (`github.com/thepianistdirector/folio-commons`).

## Owner Decisions (Recorded 2026-12-08)

All product and roadmap choices in this repository follow Lucas's recorded decisions (`scope: project:folio-commons`):

- **12-month north star** (`owner: 2026-12-08-folio-commons-folio-commons-north-star-110f06`): Build a **self-hosted collaborative web application** with multi-user real-time editing for teams, where spreadsheets, memos, and slides share one portable structured document graph.
- **First users and contributors** (`owner: 2026-12-08-folio-commons-folio-commons-first-users-2e99d9`): **Technical teams and analysts** producing recurring reports with AI assistance, plus **developers** building document-editing agents that need typed, inspectable operations instead of opaque file overwrites.
- **First release (v0.1) proof target** (`owner: 2026-12-08-folio-commons-folio-commons-first-release-4305e1`): A real vertical slice (minimal W1–W3 + reopenable package): one source spreadsheet + one linked memo + one linked slide, agent edits exposed as selectively acceptable/rejectable change proposals, multi-actor undo, and a reopenable exported package.
- **Out of scope** (`owner: 2026-12-08-folio-commons-folio-commons-out-of-scope-5bbe02`): **Hosted multi-tenant cloud real-time collaboration** operated by us is out of scope. **Complex Office file import/export (`.xlsx`, `.docx`, `.pptx`) IS in scope from the start**, alongside self-hosted real-time collaboration, backed by explicit compatibility fixtures and diagnostics for unsupported features.

## License

- Repository license: **GNU AGPL-3.0** (`LICENSE`). Do not relicense or alter the FSF license text.

## Architecture & Planned Stack

- **Language & runtime:** TypeScript (ESM, strict mode) on Node 22+.
- **Testing:** Vitest for core/bridge/server tests; Playwright for browser E2E once the web UI lands.
- **Planned monorepo packages:**
  - `packages/core` — typed document graph (sheets, cells, memos, paragraphs, slides, charts), deterministic formula evaluator, provenance graph, typed edit operations, agent change proposals, multi-actor undo/conflict recovery, and native `.folio.json` open package format.
  - `packages/office-bridge` — OOXML (`.xlsx`, `.docx`, `.pptx`) import/export bridges with explicit compatibility matrices and unsupported-feature diagnostics.
  - `packages/server` — self-hosted real-time collaboration sync server and permission gate.
  - `packages/web` — collaborative web workspace rendering linked sheet, memo, slide, and proposal review surfaces.
  - `fixtures/` — shared compatibility, formula, conflict, and Office round-trip fixtures.
  - `tanduna/quests.json` — contributor-ready quests synced with Tanduna and GitHub issues.

## Contribution & PR Rules

- One scoped task per branch, worktree, and PR. Keep diffs focused (~600 changed lines or split vertically).
- Write tests or validation checks first (red before fix/feature, green after). Never silence failing checks or loosen contracts to go green.
- Never claim unbuilt functionality as working. Update `PROGRESS.md` when a PR changes repository capabilities.
- Keep secrets, credentials, and private data out of prompts, fixtures, and commits.
- Validation command (repo checks): `node scripts/validate-repo.mjs` (and `npm test` once the TypeScript workspace lands in T3).
- Heavy builds, test suites, and browser checks run in GitHub Actions or on an InstaBox Linux box, never on the maintainer's Mac.
- Review policy: cross-family PR review (distinct model families from the PR author) using `.github/review-models.json`; automated `review-bound` workflow enforcement is scheduled for T2. PR bodies carry `Built-by: <model-id>`.
- Validation domain skill: [`.agents/skills/folio-commons-validation/SKILL.md`](.agents/skills/folio-commons-validation/SKILL.md).
