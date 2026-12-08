# Project images

All four images are AI-generated illustrations of the intended product. They are not screenshots and do not show working features. They were made on 2026-12-08 with the image generation tool of the OpenAI Codex CLI (`codex exec`, model `gpt-6.2-astra`, image_generation feature), run through the maintainer's account pool. Each is a 16:9 PNG of 1664 × 936 pixels, cropped with `sips` where needed. No reference images, logos or third-party artwork were supplied.

## Shared style (in every prompt)

Flat editorial vector illustration with soft paper grain; isometric three-quarter view; limited palette of warm off-white paper background, deep ink navy lines and shapes, teal and amber accents; gentle soft shadows; calm, precise, technical mood; generous negative space. The AI agent is a small geometric hexagonal glyph with a soft amber glow; people are faceless stylised navy figures.

Rules in every prompt: No text, letters, numbers, words, labels or logos; no real people, recognisable brands, product interfaces or operating-system chrome; no photorealism.

## Cover (position 0): `cover.png`

![Spreadsheet, report and slide connected by live links, with a person and an AI assistant reviewing a suggested change.](cover.png)

**Alt text:** Spreadsheet, report and slide connected by live links, with a person and an AI assistant reviewing a suggested change.

**Prompt (scene):** Three floating document objects arranged in a gentle arc above a desk-like plane: a spreadsheet grid tile, a memo page with abstract paragraph bars, and a presentation slide with a simple bar chart. Thin glowing teal threads connect a single highlighted amber cell in the spreadsheet to one highlighted paragraph bar in the memo and to one highlighted bar in the slide chart, showing that they are one connected graph. Two small collaborators work on it: a faceless stylised human figure in navy, and an AI agent drawn as a small geometric hexagonal glyph with a soft amber glow, holding a translucent card that suggests a proposed change.

## How one change spreads: `propagation.png`

![One edited cell updates a linked sentence and a slide chart.](propagation.png)

**Alt text:** One edited cell updates a linked sentence and a slide chart.

**Prompt (scene):** A diagram-like illustration of one change rippling through a connected report. On the left, a spreadsheet grid tile with one amber cell glowing brighter, with a faint ghost of its previous state offset behind it. Thin teal threads run from that cell through two small plain round navy dots with a teal ring (simple circular junction nodes), then on to a memo page where one paragraph bar turns amber, and to a slide bar chart where one bar grows taller with a dashed outline showing its old height. Small arrowheads show the direction of the update. The junction nodes are plain filled circles only, with no hexagon or agent glyph.

## Reviewing AI suggestions (interface mock): `review.png`

![Illustrative mock of the workspace with a drawer of AI-suggested edits, each with accept and reject buttons.](review.png)

**Alt text:** Illustrative mock of the workspace with a drawer of AI-suggested edits, each with accept and reject buttons.

**Prompt (scene):** An illustrative interface mock of the workspace at a slight isometric angle, inside a plain rounded window frame with no OS buttons. Three panes side by side: a spreadsheet grid, a memo page made of paragraph bars, and a slide with a bar chart. On the right, a review drawer holds three stacked proposal cards suggested by the hexagonal agent glyph at the top of the drawer; each card shows a small before/after pair of bars and two round buttons, one teal with a check-mark icon and one muted with a cross icon. One card is highlighted as accepted, one dimmed as rejected.

## A team on its own server: `selfhosted.png`

![A small team works on connected documents on their own server, with an AI assistant suggesting a change.](selfhosted.png)

**Alt text:** A small team works on connected documents on their own server, with an AI assistant suggesting a change.

**Prompt (scene):** A calm scene of a small team of three faceless navy figures around a table in their own room, working on the same floating connected documents (grid, memo page, slide joined by teal threads). Beside the table, a small compact server box with a soft teal status light sits on a shelf inside the room, with a short cable to the table, suggesting the workspace runs on the team's own machine. The hexagonal agent glyph floats near the documents holding a translucent proposal card. No cloud shapes.

The first version of `propagation.png` drew the junction nodes as the AI agent glyph, which wrongly suggested that the agent takes part in every update; it was regenerated with plain circles.
