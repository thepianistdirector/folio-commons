# Folio Commons

Folio Commons is an open-source project building a self-hosted, real-time collaborative office workspace to end the copy-paste split between spreadsheets, memos, and slides—wiring every number, paragraph, and chart into one live verifiable graph where humans and AI agents edit together through typed, reviewable operations, selective approval, multi-actor undo, full provenance tracing, and real `.xlsx`/`.docx`/`.pptx` import/export diagnostics.

![Folio Commons: aspirational concept, not an implemented product](assets/vision-concept.png)

> **Status:** Launch-ready repository with the 12-month vision, quarterly roadmap, 12 contributor quests, and CI/review-gate checks in place. Today, the repository and quest validators (`scripts/validate-repo.mjs`, `scripts/validate-quests.mjs`) are runnable; the first `packages/core` slice (document graph, provenance, proposal isolation) is runnable with `npm test`; everything else in Q1 / M1 is still planned (see [PROGRESS.md](PROGRESS.md)). The image above is an AI-generated vision reference ([provenance](assets/README.md)), not a screenshot.

## What Folio Commons Changes

Teams waste hours every week copying numbers from spreadsheets into memos and slide decks, and today's AI tools make it worse by overwriting entire files as opaque blobs with no audit trail. Our 12-month target replaces that workflow with a **self-hosted collaborative web platform** where:

- **One change updates every linked artifact:** Edit a source cell and watch dependent memo claims and slide charts update live, with one-click provenance tracing back to the exact formula chain.
- **AI agents act like audited teammates:** Agents connect over MCP and typed operations, submitting structured change proposals that humans can accept or reject edit-by-edit—never bypassing document permissions.
- **Real Microsoft Office interoperability from day one:** Complex `.xlsx`, `.docx`, and `.pptx` import/export is in scope from the start, backed by compatibility fixtures and upfront diagnostics for every unsupported feature.
- **Zero cloud lock-in:** Self-hosted real-time collaboration under GNU AGPL-3.0; hosted multi-tenant cloud SaaS is explicitly out of scope.

Read the full 12-month quarterly arc (Q1–Q4) in [ROADMAP.md](ROADMAP.md) and architecture/decisions in [AGENTS.md](AGENTS.md).

## How to Run & Validate Locally

Prerequisites: Node.js 22+ and Git.

```bash
git clone https://github.com/thepianistdirector/folio-commons.git
cd folio-commons

# Run repository governance, link, and quest catalog validation
node scripts/validate-repo.mjs && node scripts/validate-quests.mjs

# Install the TypeScript workspace, then typecheck and run the core test suite
npm ci && npm run typecheck && npm test
```

`packages/core` holds the typed memo-sheet-slide document graph, provenance tracing, and the agent proposal boundary ([spec](docs/spec/memo-sheet-slide-model.md)). The formula evaluator, Office bridge, server, and web UI are not built yet; check [PROGRESS.md](PROGRESS.md) for what runs today.

## How to Contribute (GitHub PR or Tanduna)

We are building Folio Commons openly with technical analysts, office format engineers, accessibility specialists, and agent/MCP developers:

1. **Via GitHub PR (available today):** Browse [tanduna/quests.json](tanduna/quests.json) or open [GitHub issues labeled `quest`](https://github.com/thepianistdirector/folio-commons/issues?q=is%3Aissue+is%3Aopen+label%3Aquest) (look for `good first issue` to start small), branch from `main`, write a failing test or check first, implement the smallest passing change, and open a PR with reproducible verification output.
2. **Via Tanduna (available once published; see [BLOCKERS.md](BLOCKERS.md)):** Open [Folio Commons on Tanduna](https://tanduna.com/projects/folio-commons), claim a scoped quest, and follow its acceptance criteria and test commands.

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [`.agents/skills/folio-commons-validation/SKILL.md`](.agents/skills/folio-commons-validation/SKILL.md) before opening a PR.

## Related Open Foundations

- [LibreOffice](https://www.libreoffice.org/) (reference ecosystem, not a partner or endorsement)

## License

Licensed under [GNU AGPL-3.0](LICENSE).
