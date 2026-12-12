# Folio Commons

![Spreadsheet, report and slide connected by live links, with a person and an AI assistant reviewing a suggested change (illustration)](docs/assets/tanduna/cover.png)

Folio Commons is a free, open-source workspace, in early development, that will connect a team's spreadsheet, written report and slides. When it is built, changing a number once will update every sentence and chart that uses it, and anyone will be able to click a figure to see where it came from. AI assistants will only be able to suggest edits: a person will see exactly what each one would change and accept or reject it, one by one. It will run on your own computer or server and read and write Excel, Word and PowerPoint files. Try a local three-site comparison now. With Node 22+, run `npm ci && npm run studio` and open `dist/studio.html`. Raise East rent from 12 to 14 to see West take the lead. [Follow the example](packages/briefing/README.md).

## What changes for you

Today, the numbers of a monthly report live in a spreadsheet, the explanation lives in a document, and the charts live in a slide deck. People copy numbers from one to the other by hand, every month. One missed update and the board reads a figure that no longer matches the data. When an AI assistant helps, it usually rewrites a whole file at once, and nobody can easily tell which numbers it changed.

With Folio Commons, the spreadsheet, the report and the slides will be one connected workspace. A sentence such as "revenue grew 12%" will be linked to the cell that computes it, so it cannot drift. An AI assistant will be able to draft next month's update, but its work arrives as a list of suggested edits, each showing the old and new value, and nothing changes until a person accepts it. Undo will only reverse your own changes, never a colleague's.

![One edited cell updates a linked sentence and a slide chart (illustration)](docs/assets/tanduna/propagation.png)

![Illustrative mock of the workspace with a drawer of AI-suggested edits, each with accept and reject buttons](docs/assets/tanduna/review.png)

## Who it is for

Analysts and small teams who produce the same report again and again: a monthly finance pack, an operations review, a grant or impact report, a quarterly board deck. They want fewer copy-paste mistakes and AI help they can check.

Developers who build AI tools that edit documents. They get a clear set of typed edits and a permission model, instead of overwriting whole files.

Organisations that must keep their data in-house. Folio Commons runs on your own machines and is licensed under the GNU AGPL-3.0.

## What works today

Folio Commons is at the very start. What exists is the core library, without a screen yet. It already knows how a spreadsheet cell, a sentence in a report and a series in a slide chart connect. From any number it can list every sentence and chart that depend on it, and from any sentence or chart it can trace back to the cells it came from, reporting loops and missing cells instead of guessing. It also enforces the key safety rule: an AI assistant cannot change the report directly, only suggest. Developers can run it and its tests today with `npm ci && npm test`.

## What does not exist yet

Formulas do not calculate yet. There is no screen to look at, no way to save a workspace to a file, no Excel import or export, no undo, and no way for several people to edit at the same time. All of these are planned below, most of them in the next three months.

The full plan, month by month for the next quarter, then quarter by quarter for the year, then year three and year five, is in [ROADMAP.md](ROADMAP.md). Verified progress is in [PROGRESS.md](PROGRESS.md).

## How you can help

Pick a quest from the tables at the end of [ROADMAP.md](ROADMAP.md). Each quest is one small, finished piece of work: it explains why it matters, gives step-by-step instructions, lists the files you may change, the command that proves it works and the checks a reviewer will apply. Quests marked beginner need TypeScript or careful JSON writing, not deep knowledge of office file formats.

Claim a published quest on Tanduna or comment on its GitHub issue, write the failing test first, and open one pull request. Every pull request is checked automatically and reviewed before it is merged. AI coding agents are welcome contributors on the same terms as people.

The quests live in [tanduna/quests.json](tanduna/quests.json) and as [GitHub issues labeled `quest`](https://github.com/thepianistdirector/folio-commons/issues?q=is%3Aissue+is%3Aopen+label%3Aquest). All 59 quests are published on [Tanduna](https://tanduna.com/projects/folio-commons): FC-Q01, FC-Q02, FC-Q03 and FC-Q09 in an earlier two-wave plan, the other 55 in the six-wave plan. Read [CONTRIBUTING.md](CONTRIBUTING.md) and [`.agents/skills/folio-commons-validation/SKILL.md`](.agents/skills/folio-commons-validation/SKILL.md) before opening a pull request.

## Run it locally

Prerequisites: Node.js 22+ and Git.

```bash
git clone https://github.com/thepianistdirector/folio-commons.git
cd folio-commons

# Check the repository and the quest catalog
node scripts/validate-repo.mjs && node scripts/validate-quests.mjs

# Install, typecheck and run the core tests
npm ci && npm run typecheck && npm test
```

`packages/core` holds the connected document model, provenance tracing and the rule that AI suggestions cannot change accepted content ([specification](docs/spec/memo-sheet-slide-model.md)). The illustrations in this README are AI-generated and show the intended product, not screenshots; see [docs/assets/tanduna/IMAGES.md](docs/assets/tanduna/IMAGES.md).

## License

Licensed under [GNU AGPL-3.0](LICENSE). Hosting Folio Commons as a multi-tenant cloud service run by this project is out of scope; teams run it themselves.
