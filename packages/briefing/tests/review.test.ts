import { expect, it } from "vitest";
import { blank, edit, sample, sheetDocument } from "../src/model.js";
import { issue, preview, decide, amend, workspace, archive, openArchive } from "../src/review.js";
import { challenge, readCopy, readReply, simulate } from "../src/reader.js";

function setup() {
  let doc = edit(sample(), { field: "privateNote", value: "PRIVATE-LEASE" });
  doc = edit(doc, { field: "income", row: 2, value: 815632 });
  const state = issue(workspace(doc), [0, 1], "Nora");
  const copy = state.editions[0]!.copy;
  const reply = challenge(copy, [18, 10], "Expansion shortlist");
  return { state, copy, reply };
}

it("sends only selected numbers with aliases and recomputes the restricted result", () => {
  const { state, copy } = setup();
  expect(copy.rows).toEqual([{ rent: 12, income: 25 }, { rent: 10, income: 22 }]);
  expect(JSON.stringify(copy)).not.toMatch(/Nora|815632|PRIVATE|East|South|memo|title/);
  expect(simulate(copy).leader).toBe("A");
  expect(simulate(copy, [14, 10]).leader).toBe("B");
  expect(state.book.rows[0]?.rent).toBe(12);
  expect(() => issue(state, [0, 0], "Nora")).toThrow();
  expect(() => issue(state, [0, 3], "Nora")).toThrow();
});

it("previews per item, refuses stale 18 and keeps accepted wording and attribution on reopen", () => {
  const { state, copy, reply } = setup();
  const current = amend(state, { field: "rent", row: 0, value: 14 }, "Nora");
  expect(preview(current, reply)[0]).toMatchObject({ before: 14, proposed: 18, stale: true });
  expect(() => decide(current, reply, 0, true, "Sam")).toThrow(/stale/i);
  const titled = decide(current, reply, 1, true, "Sam");
  const end = decide(titled, reply, 0, false, "Sam");
  expect(end.book.title).toBe("Expansion shortlist");
  expect(end.book.rows[0]?.rent).toBe(14);
  expect(end.editions[0]?.copy).toEqual(copy);
  expect(end.editions[0]?.book.rows[0]?.rent).toBe(12);
  expect(end.log.at(-1)).toMatchObject({ actor: "Sam", accept: false });
  expect(() => decide(end, reply, 0, false, "Sam")).toThrow(/decided/);
  expect(openArchive(archive(end))).toEqual(end);
  expect(() => openArchive(archive(end).replace("PRIVATE-LEASE", "different"))).toThrow();
});

it("accepts a fresh counterfactual in isolation and refuses a mismatched edition", () => {
  const { state, reply } = setup();
  const changed = decide(state, reply, 0, true, "Sam");
  expect(changed.book.rows[0]?.rent).toBe(18);
  expect(state.book.rows[0]?.rent).toBe(12);
  expect(() => preview(issue(workspace(sample()), [0, 1], "Nora"), reply)).toThrow(/edition/);
});

it("checks input at both file boundaries", () => {
  const { copy, reply } = setup();
  expect(readCopy(JSON.stringify(copy))).toEqual(copy);
  expect(readReply(JSON.stringify(reply))).toEqual(reply);
  expect(() => readCopy(JSON.stringify({ ...copy, privateNote: "oops" }))).toThrow();
  expect(() => readReply(JSON.stringify({ ...reply, items: [{ field: "memo", value: "x" }] }))).toThrow();
  expect(() => readReply(JSON.stringify({ ...reply, items: [reply.items[0], reply.items[0]] }))).toThrow();
  expect(() => challenge(copy, [12, 10])).toThrow();
  expect(() => challenge(copy, [-1, 10])).toThrow();
});

it("recognizes a stale suggestion even if someone restores the original amount", () => {
  const { state, reply } = setup();
  const moved = amend(state, { field: "rent", row: 0, value: 14 }, "Nora");
  const restored = amend(moved, { field: "rent", row: 0, value: 12 }, "Sam");
  expect(() => decide(restored, reply, 0, true, "Nora")).toThrow(/stale/i);
  expect(preview(restored, reply)[1]?.stale).toBe(false);
});

it("reopens a fresh comparison with column layout and unchanged links", () => {
  const initial = workspace(blank());
  const next = amend(initial, { field: "chart", value: "column" }, "Editor");
  const book = openArchive(archive(next)).book;
  expect(book.chart).toBe("column");
  expect(sheetDocument(book).slides.pitch?.charts[0]).toMatchObject({
    orientation: "column", series: sheetDocument(initial.book).slides.pitch?.charts[0]?.series,
  });
});

it("refuses the entire reply if its position falls outside the issued selection", () => {
  const { state, reply } = setup();
  reply.items[0] = { field: "rent", index: 2, value: 18 };
  expect(() => preview(state, reply)).toThrow(/outside/);
  expect(() => decide(state, reply, 1, true, "Reviewer")).toThrow(/outside/);
  expect(state.book.title).toBe(state.seed.title);
});

it("reserves a decision for every disclosed rent and title through replay", () => {
  let state = workspace(sample());
  const editTitle = () => amend(state, { field: "title", value: "Study " + state.log.length }, "Editor");
  for (let i = 0; i < 196; i++) state = editTitle();
  const issued = issue(state, [0, 1], "Editor");
  for (let i = 0; i < 3; i++) state = editTitle();
  expect(() => issue(state, [0, 1], "Editor")).toThrow(/decisions/);
  // Archives produced by earlier versions remain readable even at the old boundary.
  const old = { ...state, log: [...state.log, issued.log[196]!], editions: issued.editions };
  expect(archive(openArchive(archive(old)))).toBe(archive(old));
  state = openArchive(archive(issued));
  expect(editTitle).toThrow(/decisions/);
  const copy = state.editions[0]!.copy;
  const reply = challenge(copy, [18, 10], "Compare");
  state = openArchive(archive(decide(state, reply, 1, true, "Reviewer")));
  state = decide(state, reply, 0, false, "Reviewer");
  state = decide(state, challenge(copy, [12, 15]), 0, false, "Reviewer");
  expect(state.log).toHaveLength(200);
  expect(openArchive(archive(state)).book.title).toBe("Compare");
});

it.each(["order", "units", "rent", "income"])("refuses a reply to changed %s with the original edition ID", field => {
  const { state, copy } = setup();
  const changed = structuredClone(copy);
  if (field === "order") changed.rows.reverse();
  else if (field === "units") changed.units = copy.units === "units/month" ? "thousands/month" : "units/month";
  else if (field === "income" || field === "rent") changed.rows[1]![field]++;
  const reply = challenge(changed, [18, 10], "Wrong basis");
  const before = archive(state);
  expect(() => preview(state, reply)).toThrow(/inputs/);
  expect(() => decide(state, reply, 0, true, "Reviewer")).toThrow(/inputs/);
  expect(archive(state)).toBe(before);
});

it("matches values independent of key order and keeps a detached, disclosed basis", () => {
  const { state, copy } = setup();
  const reordered = { ...copy, rows: copy.rows.map(({ rent, income }) => ({ income, rent })) };
  const reply = challenge(reordered, [18, 10]);
  reordered.rows.reverse();
  expect(JSON.stringify(reply)).not.toMatch(/PRIVATE|815632|South|East|Nora/);
  expect(preview(state, readReply(JSON.stringify(reply)))[0]?.proposed).toBe(18);
});

it("replays old decisions byte for byte but refuses live replies without the approved inputs", () => {
  const { state, reply } = setup();
  const old = { format: "folio.reply/1", edition: reply.edition, items: reply.items };
  const saved = JSON.parse(archive(decide(state, reply, 0, true, "Reviewer")));
  saved.log[1].reply = old;
  const bytes = JSON.stringify(saved, null, 2);
  expect(archive(openArchive(bytes))).toBe(bytes);
  expect(() => readReply(JSON.stringify(old))).toThrow();
  expect(() => decide(state, saved.log[1].reply, 0, true, "Reviewer")).toThrow();
  saved.log[1].reply.extra = 1;
  expect(() => openArchive(JSON.stringify(saved, null, 2))).toThrow();
});
