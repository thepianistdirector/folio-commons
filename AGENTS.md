# Folio Commons — Agent & Contributor Instructions

This file defines repository conventions, recorded owner decisions, architectural north star, and verification rules for Folio Commons (`github.com/thepianistdirector/folio-commons`).

## Owner Decisions (Recorded 2026-12-08)

All product, vision, and roadmap choices in this repository follow Lucas's recorded decisions (`scope: project:folio-commons`):

- **12-month north star** (`owner: 2026-12-08-folio-commons-folio-commons-north-star-110f06`): Build a **self-hosted collaborative web application** with multi-user real-time editing for teams, where spreadsheets, memos, and slides share one portable structured document graph.
- **Ambition directive** (`owner: 2026-12-08-folio-commons-folio-commons-ambition-directi-5cbe83`): Chase an ambitious, concrete 12-month user-impact outcome—replacing the disconnected copy-paste office suite with a live verifiable graph where humans and AI agents collaborate in real time—with a full quarterly arc (Q1–Q4) and small, well-scoped quests laddering up to it.
- **First users and contributors** (`owner: 2026-12-08-folio-commons-folio-commons-first-users-2e99d9`): **Technical teams and analysts** producing recurring reports with AI assistance, plus **developers** building document-editing agents/MCP tools that need typed, inspectable operations instead of opaque file overwrites.
- **First release (`v0.1`) proof target** (`owner: 2026-12-08-folio-commons-folio-commons-first-release-4305e1`): A real vertical slice (minimal W1–W3 + reopenable package): one source spreadsheet + one linked memo + one linked slide, agent edits exposed as selectively acceptable/rejectable change proposals, multi-actor undo, and a reopenable exported package.
- **Out of scope** (`owner: 2026-12-08-folio-commons-folio-commons-out-of-scope-5bbe02`): **Hosted multi-tenant cloud real-time collaboration** operated by us is out of scope. **Complex Office file import/export (`.xlsx`, `.docx`, `.pptx`) IS in scope from the start**, alongside self-hosted real-time collaboration, backed by explicit compatibility fixtures and diagnostics for unsupported features.

## License

- Repository license: **GNU AGPL-3.0** (`LICENSE`). Do not relicense or alter the FSF license text.

## Architecture & Target Monorepo

- **Language & runtime:** TypeScript (ESM, strict mode) on Node 22+.
- **Storage & sync (Q2+):** Postgres with versioned migrations + WebSocket CRDT/OT sync engine for self-hosted real-time multi-user rooms.
- **Testing:** Vitest for core/bridge/server/MCP tests; Playwright + axe for browser and accessibility E2E.
- **Target monorepo packages:**
  - `packages/core` — unified document graph (sheets, cells, memos, paragraphs, slides, charts), deterministic incremental formula engine, bidirectional provenance tracer, typed edit operations, agent change proposals, multi-actor undo/conflict recovery, and native `.folio.json` open package format.
  - `packages/office-bridge` — industrial-grade OOXML (`.xlsx`, `.docx`, `.pptx`) import/export bridges with a public compatibility benchmark matrix and explicit pre-conversion diagnostics for unsupported features.
  - `packages/mcp-server` — scoped MCP server and agent SDK exposing typed read/propose operations with strict permission boundaries.
  - `packages/server` — self-hosted real-time multi-user sync server, RBAC/agent capability enforcement, audit log, and backup/restore.
  - `packages/web` — collaborative web workspace rendering linked sheet grid, rich memo editor, live slide canvas, provenance inspector, and agent proposal review drawer.
  - `fixtures/` — shared formula, conflict, open-package, and OOXML compatibility fixtures.
  - `tanduna/quests.json` — contributor-ready quests synced with Tanduna and GitHub issues.

## Contribution & PR Rules

- One scoped task per branch, worktree, and PR. Keep diffs focused (~600 changed lines or split vertically).
- Write tests or validation checks first (red before fix/feature, green after). Never silence failing checks or loosen contracts to go green.
- Never claim unbuilt functionality as working. Update `PROGRESS.md` when a PR changes repository capabilities.
- Keep secrets, credentials, and private data out of prompts, fixtures, and commits.
- Validation commands: `node scripts/validate-repo.mjs && node scripts/validate-quests.mjs` plus `npm ci && npm run typecheck && npm test` for `packages/core`.
- Heavy builds, test suites, and browser checks run in GitHub Actions (`runs-on: ubuntu-latest`, free hosted runners for this public repo; `owner: 2026-12-08-folio-commons-folio-commons-ci-github-hosted-c47733`) or on an InstaBox Linux box, never on the maintainer's Mac.
- Review policy: cross-family PR review (two distinct model families different from the PR author) verified by `.github/review-models.json` and `.github/workflows/review-bound.yml`. PR bodies carry `Built-by: <model-id>`.
- Before launching any audit, run the [review preflight](docs/review-bound.md) from the trusted default branch for that PR and both exact reviewer IDs and efforts. Stop if the consumer, author evidence, independent models or owner receipt path cannot be verified. Stop after round three.
- Validation domain skill: [`.agents/skills/folio-commons-validation/SKILL.md`](.agents/skills/folio-commons-validation/SKILL.md).
