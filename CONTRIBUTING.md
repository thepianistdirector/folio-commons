# Contributing to Folio Commons

Welcome! Folio Commons is built openly under [GNU AGPL-3.0](LICENSE) for teams and developers who want inspectable, structured human-and-AI office editing.

## Ways to Pick Up Work

1. **GitHub Issues (available today):** Browse open [issues labeled `quest`](https://github.com/thepianistdirector/folio-commons/issues?q=is%3Aissue+is%3Aopen+label%3Aquest) (mirrored in [tanduna/quests.json](tanduna/quests.json); start with `good first issue` for self-contained tasks) or check [tracking issue #1](https://github.com/thepianistdirector/folio-commons/issues/1). Comment on an issue before starting to avoid overlapping work.
2. **Tanduna (available once published; see [BLOCKERS.md](BLOCKERS.md)):** Visit [Folio Commons on Tanduna](https://tanduna.com/projects/folio-commons) to claim a scoped quest with explicit acceptance criteria and proof commands.

## Development Workflow

1. **Start from current `main`:**
   ```bash
   git fetch origin
   git checkout -b feat/<short-task-name> origin/main
   ```
2. **Read project rules and validation checks:**
   - [AGENTS.md](AGENTS.md) — recorded architecture, scope, and testing standards.
   - [`.agents/skills/folio-commons-validation/SKILL.md`](.agents/skills/folio-commons-validation/SKILL.md) — domain invariants for connected sheet/memo/slide artifacts, proposals, undo, and format bridges.
   - [ROADMAP.md](ROADMAP.md) and [PROGRESS.md](PROGRESS.md) — current milestone state.
3. **Test first, keep scope tight:**
   - Write a failing test or validation check covering the acceptance criteria before implementing the fix/feature.
   - Keep each PR focused on one vertical slice (ideally under ~600 changed lines).
   - Run `node scripts/validate-repo.mjs && node scripts/validate-quests.mjs` (and `npm test` once the TypeScript workspace is merged).
4. **Open a GitHub Pull Request:**
   - State the problem, solution, quest/issue reference, and exact commands + observed outputs proving each acceptance criterion.
   - Do not claim unrun checks as passing; report any environment gaps explicitly.
   - If using an AI coding agent, review every line of its diff yourself and record the model used (`Built-by: <model-id>`).
   - For current OpenAI work, use exactly `gpt-6.3-astra` at `high` or `xhigh` effort. Record the actual level on a separate `Built-by-effort: high` or `Built-by-effort: xhigh` line for authors and in the existing `effort` field for reviewers. Keep historical IDs and verdicts intact.

## Contribution Boundaries

- Never commit secrets, credentials, or private customer/user documents.
- Only contribute material you have the right to publish under [GNU AGPL-3.0](LICENSE), with attribution and license notes for any third-party fixtures or dependencies.
- Label AI-generated concepts, synthetic fixtures, and observed runtime outputs honestly.
- Maintainers review and reproduce verification evidence before merging. Accepted, reproducible work matters more than generated volume.

## Founding Task Contracts

The original planning-stage task contracts remain archived in [TASKS.md](TASKS.md), [project-plan.json](project-plan.json), and [task-contracts.json](task-contracts.json) for historical traceability. Their pinned base commit (`8d5b304`), model pair (`GPT-6 Astra` / `Claude Fable 5.1`), and standalone external skill requirements are superseded by this guide, [AGENTS.md](AGENTS.md), and the active quests.
