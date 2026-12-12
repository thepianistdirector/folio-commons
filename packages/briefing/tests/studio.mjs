import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import assert from "node:assert/strict";
import axe from "axe-core";
import { strFromU8, unzipSync } from "fflate";

async function download(page, selector) {
  const [file] = await Promise.all([page.waitForEvent("download"), page.click(selector)]);
  return { name: file.suggestedFilename(), mimeType: "application/json", buffer: await readFile(await file.path()) };
}

async function scan(page) {
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => (await window.axe.run()).violations.map(v => [v.id, v.nodes.map(n => n.target)]));
  assert.deepEqual(violations, []);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

test("separate sessions preserve private inputs, block a stale rent and keep a title", { timeout: 30000 }, async t => {
  const server = spawn(process.execPath, ["packages/briefing/studio/serve.mjs"]);
  t.after(() => server.kill());
  const url = String((await once(server.stdout, "data"))[0]).trim();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const editor = await browser.newPage();
  const reader = await browser.newPage({ viewport: { width: 385, height: 840 } });
  const errors = [];
  for (const page of [editor, reader]) {
    page.setDefaultTimeout(4000);
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(url);
  }
  await editor.click(".memo summary");
  await editor.fill("#privateNote", "Lease under NDA");
  await editor.press("#privateNote", "Tab");
  await editor.click("#share");
  const copy = await download(editor, "#issue");
  const data = JSON.parse(copy.buffer);
  assert.deepEqual(data.rows, [{ rent: 12, income: 25 }, { rent: 10, income: 22 }]);
  assert.doesNotMatch(copy.buffer.toString(), /East|West|South|Lease|NDA/);
  await editor.click("#closeShare");
  // A user can reorder the disclosed rows without changing the edition identifier.
  const reordered = { ...data, rows: [...data.rows].reverse() };
  await reader.setInputFiles("#readerFile", { ...copy, buffer: Buffer.from(JSON.stringify(reordered)) });
  await reader.fill("#try0", "19");
  const wrong = await download(reader, "#reply");
  await reader.click("#closeReader");
  await editor.setInputFiles("#replyFile", wrong);
  await editor.waitForFunction(() => document.querySelector("#review").open ||
    document.querySelector("#status").textContent.includes("inputs"));
  assert.equal(await editor.locator("#review").evaluate(dialog => dialog.open), false);
  assert.match(await editor.innerText("#status"), /inputs/);
  assert.equal(await editor.inputValue("#rent0"), "12");
  assert.equal(await editor.inputValue("#rent1"), "10");
  await editor.fill("#rent0", "14");
  await editor.press("#rent0", "Enter");
  assert.match(await editor.innerText("#finding"), /West/);

  await reader.setInputFiles("#readerFile", copy);
  await reader.click("#stress");
  assert.equal(await reader.inputValue("#try0"), "14");
  assert.match(await reader.innerText("#outcome"), /B leads/);
  await reader.fill("#try0", "18");
  await reader.fill("#suggestTitle", "Test West");
  await scan(reader);
  await reader.click("#reader summary");
  for (const name of ["sheet.csv", "memo.md", "slides.md", "losses.md", "reader.json"]) {
    const file = await download(reader, `#portable button:text-is("${name}")`);
    assert.equal(file.name, name);
    assert.doesNotMatch(file.buffer.toString(), /West|East|NDA|South/);
    if (name === "sheet.csv") assert.match(file.buffer.toString(), /A,12,25,13/);
    if (name === "losses.md") assert.match(file.buffer.toString(), /chart becomes a list/);
  }
  assert.match(await reader.innerText("#officeLimits"), /chart becomes editable text/i);
  await scan(reader);
  const bundle = await download(reader, "#office");
  const contents = unzipSync(new Uint8Array(bundle.buffer));
  assert.equal(bundle.name, "location-review.zip");
  assert.deepEqual(JSON.parse(strFromU8(contents["reader.json"])), data);
  assert.equal(Object.keys(contents).length, 5);
  const reply = await download(reader, "#reply");
  await reader.click("#closeReader");
  await reader.setInputFiles("#replyFile", reply);
  await reader.waitForFunction(() => document.querySelector("#status").textContent.includes("Unknown edition"));
  const broken = Buffer.from(reply.buffer);
  const title = broken.indexOf("Test West");
  assert(title >= 0);
  broken[title] = 255;
  await editor.setInputFiles("#replyFile", { ...reply, buffer: broken });
  await editor.waitForFunction(() => document.querySelector("#review").open ||
    document.querySelector("#status").textContent.includes("UTF-8"));
  assert.equal(await editor.locator("#review").evaluate(dialog => dialog.open), false);
  assert.equal(await editor.inputValue("#title"), "Monthly margin");
  await editor.setInputFiles("#replyFile", reply);
  await editor.waitForSelector("#accept0");
  assert(await editor.isDisabled("#accept0"));
  await editor.click("#accept1");
  await editor.click("#refuse0");
  await editor.click("#closeReview");
  assert.equal(await editor.inputValue("#rent0"), "14");
  assert.equal(await editor.inputValue("#title"), "Test West");
  const saved = await download(editor, "#save");
  const reopened = await browser.newPage();
  await reopened.goto(url);
  await reopened.setInputFiles("#restore", saved);
  await reopened.waitForFunction(() => document.querySelector("#title").value === "Test West");
  assert.equal(await reopened.inputValue("#privateNote"), "Lease under NDA");
  await reopened.click("#share");
  assert.deepEqual((await download(reopened, "#again")).buffer, copy.buffer);
  await reopened.click("#closeShare");
  await reopened.setInputFiles("#replyFile", reply);
  await reopened.waitForSelector("#review[open]");
  assert.equal(await reopened.locator("#changes button").count(), 0);
  await reopened.click("#closeReview");
  await scan(reopened);
  const late = JSON.parse(saved.buffer);
  late.log = Array.from({ length: 199 }, (_, i) => ({
    kind: "amend", change: { field: "title", value: "Study " + i }, actor: "Editor",
  }));
  late.book = { ...late.seed, revision: 199, title: "Study 198" };
  await reopened.setInputFiles("#restore", { ...saved, buffer: Buffer.from(JSON.stringify(late, null, 2)) });
  await reopened.waitForFunction(() => document.querySelector("#title").value === "Study 198");
  await reopened.click("#share");
  assert.equal(await reopened.isDisabled("#issue"), true);
  assert.match(await reopened.innerText("#shareState"), /decisions/);
  assert.deepEqual(errors, []);
});
