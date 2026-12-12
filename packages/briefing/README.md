# A second opinion on the rent

This example works on a selected reader copy. From the repository root with Node 22+ run

```sh
npm ci
npm run build:briefing
node packages/briefing/cli.mjs packages/briefing/reader.example.json analyze
node packages/briefing/cli.mjs packages/briefing/reader.example.json simulate '{"rents":[14,10]}'
node packages/briefing/cli.mjs packages/briefing/reader.example.json propose '{"rents":[18,10],"title":"Compare sites"}'
node packages/briefing/cli.mjs packages/briefing/reader.example.json export
```

A leads at 12, ties at 13 and loses to B at 14. The proposal deliberately suggests 18. It is a JSON reply, never an edit. Use a real reader file in place of the example to return a reply for that edition. The export is a JSON map of filenames to UTF-8 contents. CSV and Markdown are editable snapshots. Only the reader JSON has a return path.

## Application contract

New proposals include the exact reader copy in `folio.reply/2`. The editor compares the edition, units and every selected rent and income in order. If the inputs differ, reopen the original reader file and make a fresh proposal. Earlier decisions still replay inside private archives. An old proposal without its inputs cannot be applied. Check the sender independently. These comparisons do not authenticate a file.

Import `execute`, `localReview`, `assistant` or `briefingAPI` from the compiled `dist/briefing/src/operations.js`. The Fetch handler returned by `briefingAPI(copy, "read")` accepts a POST body such as `{"operation":"analyze"}`. Only a host granting `"propose"` also enables proposals. Bind a validated copy at the host. Authenticate and limit incoming requests before routing to the handler. No server is started.

The built-in sensitivity calculation runs locally without a language model or a network connection. An application can supply a trusted assistant callback that receives a detached reader copy and returns `{ rents, title? }`. Only use an adapter authorized for those numbers and costs. There is no bundled provider, access token, model download or hidden fallback. Always inspect a reply before deciding locally.

The reader sees **all selected rents and incomes**. Names are replaced with A, B and C in selection order. Numbers can identify people or sites. A reader can redistribute the file. Keep the original and private history on the author's computer.
