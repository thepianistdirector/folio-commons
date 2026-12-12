import { expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import { officePack } from "../src/office.js";
import { issue, workspace } from "../src/review.js";
import { sample } from "../src/model.js";

function seed() {
  const book = sample();
  book.rows[2]!.income = 8273914;
  book.memo = "INTERNAL-NOTE";
  book.title = "Our next site";
  book.privateNote = "Private lease";
  return issue(workspace(book), [0, 1], "Editor").editions[0]!.copy;
}

it("builds three editable documents from the projection with a visible chart fallback", () => {
  const copy = seed();
  const files = unzipSync(officePack(copy));
  expect(JSON.parse(strFromU8(files["reader.json"]!))).toEqual(copy);
  expect(strFromU8(files["losses.md"]!)).toMatch(/chart.*editable text/i);
  const contents = Object.entries(files).map(([name, file]) => {
    if (!/\.(docx|pptx|xlsx)$/.test(name)) return strFromU8(file);
    const parts = unzipSync(file);
    expect(parts["_rels/.rels"]).toBeDefined();
    expect(parts["[Content_Types].xml"]).toBeDefined();
    const text = Object.values(parts).map(part => strFromU8(part)).join("\n");
    expect(text).toContain(copy.edition);
    expect(text).not.toContain('TargetMode="External"');
    return text;
  }).join("\n");
  expect(contents).not.toMatch(/East|West|South|8273914|Private lease|INTERNAL|Our next site/);
  expect(contents).toContain("<f>C2-B2</f><v>13</v>");
  expect(contents).toContain("<f>C3-B3</f><v>12</v>");
  expect(contents).toContain("<w:document");
  expect(contents).toContain("<p:sld ");
  expect(contents).toMatch(/At 14, B leads/);
  expect(() => officePack({ ...copy, ...{ extra: "notes" } })).toThrow();
});

it("retains negative cached values and explains a non-positive result", () => {
  const copy = seed();
  copy.rows = [{ rent: 3, income: 0 }, { rent: 2, income: 0 }, { rent: 4, income: 1 }];
  const files = unzipSync(officePack(copy));
  const sheet = unzipSync(files["model.xlsx"]!);
  expect(strFromU8(sheet["xl/worksheets/sheet1.xml"]!)).toContain("<f>C4-B4</f><v>-3</v>");
  expect(strFromU8(unzipSync(files["brief.docx"]!)["word/document.xml"]!)).toContain("No positive margin");
});
