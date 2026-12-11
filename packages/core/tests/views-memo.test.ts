import { expect, it } from "vitest";
import { applyHumanOperation, createEmptyDocument } from "../src/index.js";
import { renderMemo } from "../src/views/memo.js";

function briefing(format = "#,##0") {
  const doc = createEmptyDocument("harbor", "Harbor clinic");
  const target = { sheetId: "rounds", coord: "b2" };
  doc.sheets.rounds = { id: "rounds", name: "Rounds", cells: {
    B2: { coord: "B2", kind: "literal", raw: "12", value: 12 },
  } };
  doc.memos.note = { id: "note", title: "Visits", paragraphs: [
    { id: "first", segments: [
      { kind: "text", text: "Pier <5 & quay: " },
      { kind: "cell_ref", id: 'n" onclick="x', target, format },
    ] },
    { id: "last", segments: [{ kind: "text", text: "Signed in person." }] },
  ] };
  return { doc, target };
}

it("reads the current revision and escapes text and attribute boundaries", () => {
  const { doc, target } = briefing();
  const before = renderMemo(doc, "note");
  const next = applyHumanOperation(doc, {
    kind: "set_cell", target, nextKind: "literal", nextRaw: "1400", nextValue: 1400,
    actor: { id: "Nora", role: "human" }, opId: "correct", baseRevision: 0,
  });
  const after = renderMemo(next, "note");
  expect(before.text).toBe("Pier <5 & quay: 12\nSigned in person.");
  expect(after.paragraphs[0]?.text).toBe("Pier <5 & quay: 1,400");
  expect(after.paragraphs[1]).toEqual(before.paragraphs[1]);
  expect(after.html).toContain('Pier &lt;5 &amp; quay: <span data-segment-id="n&quot; onclick=&quot;x" data-source="rounds!B2"');
  expect(after.html).not.toContain('onclick="');
  expect(renderMemo(doc, "note")).toEqual(before);
});

it("shows a lost format beside the plain number and retains the original instruction", () => {
  const { doc } = briefing('0 "visits"');
  const result = renderMemo(doc, "note");
  expect(result.warnings).toEqual([{ paragraphId: "first", segmentId: 'n" onclick="x',
    source: "rounds!B2", format: '0 "visits"' }]);
  expect(result.text).toContain("12 [unsupported format]");
  expect(result.html).toContain("unsupported format");
});

it("never prints a cached number over an error or a broken link", () => {
  const { doc, target } = briefing();
  const cell = doc.sheets.rounds!.cells.B2!;
  cell.error = "#DIV/0!";
  expect(renderMemo(doc, "note").html).toContain('class="error">#DIV/0!</span>');
  delete cell.error;
  cell.value = "<i>&";
  expect(renderMemo(doc, "note").html).toContain("&lt;i&gt;&amp;");
  target.sheetId = '"><img>';
  expect(renderMemo(doc, "note").html).not.toContain("<img>");
  target.sheetId = "constructor";
  expect(renderMemo(doc, "note").text).toContain("#REF!");
  expect(() => renderMemo(doc, "__proto__")).toThrow(/Unknown memo/);
});
