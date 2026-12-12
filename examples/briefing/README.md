# Harbor clinic · one briefing, two decisions

Try this original, synthetic example locally with Node 22+ and a modern browser.

```sh
npm ci
npm run check
npm run briefing
```

Open `dist/briefing.html`. Everything runs on this device. If local HTML is disabled, serve **only** the output folder with `python3 -m http.server 3187 --bind 127.0.0.1 --directory dist` and open `http://127.0.0.1:3187/briefing.html`.

1. As Nora, enter 14 instead of 12. Before pressing **Update**, try accepting the title. The typed amount must stay put until you update or press Escape. Update and inspect the paragraph and chart. The second sentence stays unchanged.
2. The custom format `0 "visits"` is unsupported. You should see the plain count and a warning. The original format stays in the file.
3. As Sam, accept Finch’s title. Choose **Keep 14** to refuse the count. Check the history for Nora’s correction, Sam’s two decisions and Finch’s attribution.
4. Download the file. In a fresh tab open it, check the title, count and history, then download again. Compare both copies byte for byte. Try opening a damaged copy and verify the current briefing remains intact.
5. Repeat from a fresh start with 15. Choose **Compare**, confirm 18, and refuse the title. Check the old count, replacement and original title after reopening.

## How to score this example

Count exact re-exports over downloaded files. For each collision, require an explicit decision, a retained record of both amounts, an unchanged unrelated sentence and the correct figure after reopening. Count recovered collisions over attempted collisions. Reproduce the model assertions with `npm test -- packages/core/tests/briefing.test.ts`.

This example reads only its own exact UTF-8 .folio.json representation. It replays the recorded actions and refuses differences, including manual reformatting. The sheet holds one literal, two suggested operations and up to 100 accepted changes. Reloading without a saved copy can lose work. Confirm downloads before leaving.

Nora and Sam take turns on one machine. Finch is a fixed suggestion set. Names are labels, with no authentication or signature. No shared server, undo, recalculation, general package loader or Office conversion is included. This example does not complete the wider review, recovery or browser quests.

Run `CHROMIUM_PATH=/usr/bin/chromium npm run test:briefing` with a local Chromium executable to exercise pending input, both conflict decisions, accessibility and byte-identical reopens.
