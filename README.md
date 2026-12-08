# Folio Commons

Folio Commons is an open-source project building a self-hosted collaborative office workspace where spreadsheets, memos, and slides share a single structured document graph—so humans and AI agents can edit together through typed, inspectable operations, selective review, multi-actor undo, cell-to-slide provenance, and real Office (`.xlsx`, `.docx`, `.pptx`) import/export diagnostics.

![Folio Commons: aspirational concept, not an implemented product](assets/vision-concept.png)

> **Status:** Launch-ready planning and governance repository. Today, only the repository validation script (`scripts/validate-repo.mjs`) is runnable; core TypeScript implementation toward the `v0.1` vertical slice starts with M1 (planned; see [PROGRESS.md](PROGRESS.md)). The image above is an AI-generated vision reference ([provenance](assets/README.md)), not a screenshot.

## Direction & Scope

- **12-month north star:** A self-hosted collaborative web app with multi-user real-time editing for teams.
- **First users & contributors:** Technical teams and analysts building recurring reports with AI, and developers building document-editing agents/MCP tools.
- **First release (`v0.1`) goal:** One source spreadsheet linked to one memo and one slide—demonstrating live dependency propagation, agent edits as selectively acceptable/rejectable proposals, multi-actor undo, and a reopenable open package.
- **In scope from the start:** Complex Office file import/export (`.xlsx`, `.docx`, `.pptx`) with explicit compatibility fixtures and diagnostics, alongside self-hosted collaboration.
- **Out of scope:** Hosted multi-tenant cloud SaaS operated by us, arbitrary untrusted macro execution, and silent factual-correctness claims for AI-generated prose.

See [ROADMAP.md](ROADMAP.md) for milestones M1–M6 and [AGENTS.md](AGENTS.md) for architecture and recorded decisions.

## How to Run & Validate Locally

Prerequisites: Node.js 22+ and Git.

```bash
git clone https://github.com/thepianistdirector/folio-commons.git
cd folio-commons

# Run repository structure, license, JSON, and link checks
node scripts/validate-repo.mjs
```

Once the TypeScript workspace lands in M1 (`packages/core`), unit and integration tests will run via `npm test`. Check [PROGRESS.md](PROGRESS.md) for the latest runnable commands.

## How to Contribute (Tanduna or GitHub PR)

You can contribute directly through **Tanduna** or a standard **GitHub Pull Request**:

1. **Via GitHub PR (available today):** Check [tracking issue #1](https://github.com/thepianistdirector/folio-commons/issues/1) to agree on a task (or browse [GitHub issues labeled `quest`](https://github.com/thepianistdirector/folio-commons/issues?q=is%3Aissue+is%3Aopen+label%3Aquest) once published in T2, with `good first issue` tags to start small), fork or branch from `main`, write a failing test or check first, implement the smallest passing change, and open a PR with reproducible verification output.
2. **Via Tanduna (available once published; see [BLOCKERS.md](BLOCKERS.md)):** Open [Folio Commons on Tanduna](https://tanduna.com/projects/folio-commons), pick an open quest, and follow its acceptance criteria and proof commands.

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [`.agents/skills/folio-commons-validation/SKILL.md`](.agents/skills/folio-commons-validation/SKILL.md) before opening a PR.

## Related Open Foundations

- [LibreOffice](https://www.libreoffice.org/) (reference ecosystem, not a partner or endorsement)

## License

Licensed under [GNU AGPL-3.0](LICENSE).
