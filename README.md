# Folio Commons

**Would you still open the same shop if rent went up?** Our goal is an open office suite where you can model three locations, write a memo and design the pitch with an assistant. A reader can challenge the recommendation in a separate copy. You keep the signed-off edition and private figures.

[Explore the coauthoring plan](docs/coauthoring.md) · [See the 2036 goal and first year](ROADMAP.md)

Today you can run the TypeScript library, trace a figure both ways, queue suggestions and catch stale writes. The self-hosted editor, automatic recalculation, individual decisions, undo and file exchange are [release goals](ROADMAP.md).

## Try the location study in a draft

The [local editor and export draft](https://github.com/thepianistdirector/folio-commons/pull/96) brings the first example together. It is separate from main. With Git and Node.js 22+, use a fresh directory.

```sh
git clone --branch codex/reader-office --single-branch https://github.com/thepianistdirector/folio-commons.git location-study
cd location-study
npm ci
npm run studio
npm run start:studio
```

Open the printed local URL in two browser sessions. In the first, choose **Share**, approve East and West and save your private project separately. Change East rent to 14. West now leads. In the second, open only the reader file. Try 18 for A, suggest a title and download the proposal. Back in the first session, accept the title and refuse the stale rent. The earlier approval still says 12.

[Follow the full exercise](https://github.com/thepianistdirector/folio-commons/blob/codex/reader-office/packages/briefing/README.md) to export a workbook, memo and slide without MCP. This example has three rows and one slide. The chart becomes editable text and the external files do not update one another. Use synthetic numbers first.

## Try the core library

Use Git and Node.js 22 or newer. No account, API key or Office installation is needed.

```sh
git clone https://github.com/thepianistdirector/folio-commons.git
cd folio-commons
npm ci
npm test -- -t 'traces a single source|stores agent change|rejects a human edit' --reporter=verbose
npm run check
```

Look for three passing examples in the filtered run. [Open their source](packages/core/tests/model-provenance-proposals.test.ts) to inspect the inputs and expected results. The last command checks the repository, quest graph, types and full test suite.

## Compare a second browser draft

The [Harbor clinic example](https://github.com/thepianistdirector/folio-commons/pull/83) is a separate draft. In a fresh directory, use its branch to try both roles on one computer.

```sh
git clone --branch codex/clinic-briefing --single-branch https://github.com/thepianistdirector/folio-commons.git clinic-demo
cd clinic-demo
npm ci
npm run briefing
```

Open `dist/briefing.html`, correct 12 visits to 14, then accept the new slide title and keep 14 when the assistant suggests 18. Download the file and reopen it in another tab. Check who refused the change and why the custom format shows a warning. Only this example’s own unmodified downloads reopen here.

The clinic shows one briefing. The [annual target](ROADMAP.md#two-closes-on-five-installations) also requires a second close and a check of both archives after a schema upgrade.

## Read the library test like a reviewer

The separate revenue test stores **1,200** in Revenue B2 and **800** in B3. B4 contains `=SUM(B2:B3)` and a stored total of **2,000**.

1. Follow B2 forward. It feeds the regional chart directly, and B4 feeds the first paragraph, the slide headline and the total series. The methodology paragraph has no link.
2. Imagine correcting B2 to 1,400. You would expect 2,200. The library can locate the affected claims today. It cannot recompute that sum yet. A stored total alone is no proof of freshness.
3. An assistant’s suggestion stays pending. A human edit based on an older revision fails. That protects the latest correction while a reviewer checks the difference.

[See the data model](docs/spec/memo-sheet-slide-model.md) · [Check verified progress](PROGRESS.md) · [See concept art and credits](docs/assets/tanduna/IMAGES.md)

## Make a first contribution

See [FC-Q01](https://github.com/thepianistdirector/folio-commons/issues/3) and the [fixture draft](https://github.com/thepianistdirector/folio-commons/pull/86). Recheck the expected totals by hand and try a broken reference. If a draft already covers the task, review its cases before opening another PR. Check the [live claim](https://tanduna.com/projects/folio-commons) and [contribution guide](CONTRIBUTING.md) before starting.

This project is licensed under [GNU AGPL-3.0](LICENSE). Teams will run it on their own machines. Operating a hosted suite for customers is outside the project.
