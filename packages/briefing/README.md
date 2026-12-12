# A second opinion on the rent

## Compare locations in your browser

Run `npm ci && npm run studio` with Node 22+ at the repository root. Open `dist/studio.html` locally in a modern browser. If your browser blocks local files, run `npm run start:studio` and open the printed loopback URL. Only the built page is served. Stop it with Ctrl+C.

1. In the example, write a reason for choosing East. Raise its rent from 12 to 14 and press Enter. East now earns 11 after rent. West leads at 12. Select the first margin to trace D2 to the sentence and chart. Check your own argument separately.
2. Edit the slide title, switch to columns and add a private note. Choose **Save private copy** and check the download. Open the same HTML in another tab and use **Open** to restore that exact JSON. Check the history, the text and the chart.
3. Choose **New** to enter or paste three unquoted rows such as `North,12,25`, `Central,10,22` and `South,9,19`, each on a separate line. Select the monthly unit. Try a currency symbol in the rent and correct the reported value before creating the project.

Edits commit when you leave an input. A refused edit stays visible and blocks saving. Correct it or press Escape to restore the previous value. If history is full, copy your text before pressing Escape, save the archive and paste the text after continuing. Save before leaving. There is no automatic storage. A private archive contains **everything**, including notes and previous edits. Keep the original bytes. Reformatting the file breaks replay. The limit is 200 events. Each edition reserves space for a decision on each selected rent and the title. When space runs low, save and verify your download. **Continue in a new archive** keeps the current snapshot and starts a new log. Open the earlier archive to inspect its decisions. Issue new reader copies for further changes. This example has three fixed calculations, a short memo and one slide. Office imports, general formulas and shared rooms are still roadmap work.

Run `CHROMIUM_PATH=/usr/bin/chromium npm run test:editor` to check first-edit protection, damaged UTF-8, keyboard recovery and continuation after 200 events.

## Run without a browser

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

## Return a challenge without sharing your project

1. **Editor** — Start from Example, add a private note and choose **Share**. Read the disclosure before approving East and West. Only share the downloaded `reader.json` and the unmodified blank application (`dist/studio.html`) if needed. Save your updated **private** copy separately so you can match replies later.
2. **Reader** — In another browser session choose **Open reader file**. Try the switch point, then change A's rent to 18 and suggest a slide title. Download the proposal and return only `proposal.json`. Exporting the approved copy always gives the original numbers, including after a simulation. Closing the reader discards the simulation.
3. **Editor** — Correct East rent to 14. Choose **Review proposal**. A rent of 18 now conflicts with that correction. Accept the title and refuse the stale rent. Save privately, reopen and download the previous approval from **Share**. A still costs 12 there.
4. **Repeat** — Reopen a proposal to finish pending decisions. Only the first decision per field per edition is recorded. Issue a new edition for another round. Labels describe local roles. Check the sender independently. Neither file provides signatures, encryption or revocation.

To repeat the two-session test and the automated axe checks on a system with Chromium installed, run `CHROMIUM_PATH=/usr/bin/chromium npm run test:studio`. Adjust the path for your machine. This test is separate from Vitest. Browser checks do not replace keyboard and assistive technology testing.

## Connect a local MCP client to one edition

Run `npm run build:briefing`. In an authorized local client use the Node executable with arguments `/absolute/path/to/packages/briefing/mcp.mjs` and the absolute path to **one reader JSON file**. Use the included synthetic example first. Never pass the private archive. The process takes a snapshot at startup. Restart for a new edition.

The stdio server supports tools over MCP 2025-11-25 and 2025-06-18. The client can call `folio_read`, `folio_analyze`, `folio_simulate` with `{"rents":[14,10]}`, and `folio_export`. Results are JSON in a text block. Only when the host appends `--propose` can a client call `folio_propose` with the same rents and an optional title. Save the returned JSON text as a proposal and open it through **Review proposal**. The client cannot approve, change permissions, choose another file or save through these tools.

Only use clients authorized for every disclosed number. A client may forward data to a provider. This process makes no network calls, stores no credentials and does not install a client. It expects newline-delimited JSON with a 65,536-character line limit. It offers no remote transport, resources or prompts. To exercise the permission split locally run `npm test -- packages/briefing/tests/mcp.test.ts`.

## Take the selected figures into Office files

In **Open reader file**, choose **Export the approved copy** and check the limits above the ZIP button. The ZIP uses only the approved selection even after a simulation. Extract it to a new folder. No MCP client, assistant or account is required.

| File | Try this | What stays separate |
|---|---|---|
| `model.xlsx` | Edit B2 in Options. D2 is income C2 less rent B2. | Only these fixed margin formulas are generated. |
| `brief.docx` | Edit the recommendation and check the cell references. | Generated prose excludes the author's memo. |
| `decision.pptx` | Change the title or a margin in a text box. | The chart becomes editable text. |
| `reader.json` | Open it here to simulate the correction and return a proposal. | External edits never update the approved edition. |
| `losses.md` | Check the edition, exclusions and fallback before forwarding. | Check all newly added text and file metadata yourself after editing. |

This draft uses the pinned fflate package to write a ZIP. The general Office bridge and its dependency-free container work under FC-Q37 remain separate.

These are independent documents. If the spreadsheet changes, update the memo and slide yourself. The application cannot import edited Office files. To repeat the synthetic example in a POSIX shell, choose an unused output filename and run

```sh
npm run build:briefing
(set -C && node packages/briefing/office.mjs packages/briefing/reader.example.json > dist/location-review.zip)
python3 packages/briefing/tests/reopen.py dist/location-review.zip
```

The last step is an optional independent check with openpyxl 3.1.5, python-docx 1.2.0 and python-pptx 1.0.2. It reads the two cached margins, changes a rent and both titles, saves in memory, reopens and checks formulas and text. It does not recalculate formulas or measure desktop layout. Run `npm test -- packages/briefing/tests/office.test.ts` to check the selection boundary and negative margins without Python.
