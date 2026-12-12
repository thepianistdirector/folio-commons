# Folio Commons

**Would you still open the same shop if rent went up?** Our goal is an open office suite where you can model three locations, write a memo and design the pitch with an assistant. A reader can challenge the recommendation in a separate copy. You keep the signed-off edition and private figures.

[Explore the coauthoring plan](docs/coauthoring.md) · [See the 2036 goal and first year](ROADMAP.md)

Today you can run the TypeScript library, trace a figure both ways, queue suggestions and catch stale writes. The self-hosted editor, automatic recalculation, individual decisions, undo and file exchange are [release goals](ROADMAP.md).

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

## Read the result like a reviewer

The separate revenue test stores **1,200** in Revenue B2 and **800** in B3. B4 contains `=SUM(B2:B3)` and a stored total of **2,000**.

1. Follow B2 forward. It feeds the regional chart directly, and B4 feeds the first paragraph, the slide headline and the total series. The methodology paragraph has no link.
2. Imagine correcting B2 to 1,400. You would expect 2,200. The library can locate the affected claims today. It cannot recompute that sum yet. A stored total alone is no proof of freshness.
3. An assistant’s suggestion stays pending. A human edit based on an older revision fails. That protects the latest correction while a reviewer checks the difference.

[See the data model](docs/spec/memo-sheet-slide-model.md) · [Check verified progress](PROGRESS.md) · [See concept art and credits](docs/assets/tanduna/IMAGES.md)

## Make a first contribution

See [FC-Q01](https://github.com/thepianistdirector/folio-commons/issues/3). Recheck the expected totals by hand and try a broken reference. If a draft already covers the task, review its cases before opening another PR. Check the [live claim](https://tanduna.com/projects/folio-commons) and [contribution guide](CONTRIBUTING.md) before starting.

This project is licensed under [GNU AGPL-3.0](LICENSE). Teams will run it on their own machines. Operating a hosted suite for customers is outside the project.
