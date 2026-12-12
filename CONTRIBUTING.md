# Contributing to Folio Commons

Welcome! Folio Commons is built openly under [GNU AGPL-3.0](LICENSE) for teams and developers who want inspectable, structured human-and-AI office editing.

## Ways to Pick Up Work

1. Browse the [demo sequence](ROADMAP.md) and check the current revision, prerequisites and claimant on [Tanduna](https://tanduna.com/projects/folio-commons). Leave claimed work to its contributor. Comment on the linked GitHub issue before starting and follow the saved brief.
2. Run `node scripts/quest.mjs FC-Q01` with your quest ID. It prints the first check, limits, files, dependencies, deliverable and proof command. A ready label describes prerequisites only. Verify merged dependencies and live availability separately.
3. Use the published file list and line budget. Leave LICENSE and workflows alone except where a workflow is expressly included. If a required edit lies outside the brief, record the conflict for the maintainer. Keep progress evidence in the PR until it can be recorded in [PROGRESS.md](PROGRESS.md).

## Development Workflow

1. **Start from current `main`:**
   ```bash
   git fetch origin
   git switch -c feat/first-formula-fixture origin/main
   ```
2. **Read project rules and validation checks:**
   - [AGENTS.md](AGENTS.md) — recorded architecture, scope, and testing standards.
   - [`.agents/skills/folio-commons-validation/SKILL.md`](.agents/skills/folio-commons-validation/SKILL.md) — domain invariants for connected sheet/memo/slide artifacts, proposals, undo, and format bridges.
   - [ROADMAP.md](ROADMAP.md) and [PROGRESS.md](PROGRESS.md) — current milestone state.
3. **Test first, keep scope tight:**
   - Write a failing test or validation check covering the acceptance criteria before implementing the fix/feature.
   - Keep each PR focused on one vertical slice (ideally under ~600 changed lines).
   - Run the specific proof command and `npm ci && npm run check`. Include the failing case and the result after the change.
4. **Open a GitHub Pull Request:**
   - State the problem, solution, quest/issue reference, and exact commands + observed outputs proving each acceptance criterion.
   - Do not claim unrun checks as passing; report any environment gaps explicitly.
   - If using an AI coding agent, review every line of its diff yourself and record the model used (`Built-by: <model-id>`).

Wait for green CI and two independent approvals on the current head and merge base. Each reviewer must belong to a different model family from the author and the other reviewer. For an OpenAI author, use Claude Opus 5.5 and Gemini 4 Neon. Follow the applicable effort requirements. A new commit needs fresh reviews. Check the [model list](.github/review-models.json) and [review workflow](.github/workflows/review-bound.yml). Leave unsupported authors in draft. The allowlist comes from the base SHA. When a model policy changes, integrate that policy through its own review first, then refresh each dependent base before checking new work. Keep historical attribution unchanged.

## Contribution Boundaries

- Never commit secrets, credentials, or private customer/user documents.
- Only contribute material you have the right to publish under [GNU AGPL-3.0](LICENSE), with attribution and license notes for any third-party fixtures or dependencies.
- Label AI-generated concepts, synthetic fixtures, and observed runtime outputs honestly.
- Maintainers review and reproduce verification evidence before merging. Accepted, reproducible work matters more than generated volume.

## Founding Task Contracts

The original planning-stage task contracts remain archived in [TASKS.md](TASKS.md), [project-plan.json](project-plan.json), and [task-contracts.json](task-contracts.json) for historical traceability. Their pinned base commit (`8d5b304`), model pair (`GPT-6 Astra` / `Claude Fable 5.1`), and standalone external skill requirements are superseded by this guide, [AGENTS.md](AGENTS.md), and the active quests.
