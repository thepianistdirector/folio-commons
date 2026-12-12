import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import assert from "node:assert/strict";
import axe from "axe-core";

test("guard the first edit, refuse damaged archives and continue from a full history", async t => {
  const server = spawn(process.execPath, ["packages/briefing/studio/serve.mjs"]);
  t.after(() => server.kill());
  const url = String((await once(server.stdout, "data"))[0]).trim();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 385, height: 840 } });
  page.setDefaultTimeout(4000);
  await page.goto(url);
  const guarded = () => page.evaluate(() =>
    !window.dispatchEvent(new Event("beforeunload", { cancelable: true })));
  assert.equal(await guarded(), false);
  await page.fill("#memo", "First draft");
  assert.equal(await guarded(), true);
  await page.press("#memo", "Escape");
  assert.equal(await guarded(), false);
  await page.fill("#memo", "keep");
  await page.press("#memo", "Tab");
  assert.equal(await guarded(), true);
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#save")]);
  const valid = await readFile(await download.path());
  const broken = Buffer.from(valid);
  for (let i = broken.indexOf("keep"); i >= 0; i = broken.indexOf("keep")) broken[i] = 255;
  const open = buffer => page.setInputFiles("#restore", { name: "local.json", mimeType: "application/json", buffer });
  page.on("dialog", dialog => dialog.accept());
  await open(broken);
  await page.waitForFunction(() => !document.querySelector("#status").textContent.includes("requested"));
  assert.equal(await page.inputValue("#memo"), "keep");
  assert.match(await page.innerText("#status"), /Could not open/);

  await open(Buffer.concat([Buffer.from([239, 187, 191]), valid]));
  await page.waitForFunction(() => document.querySelector("#status").textContent.includes("byte order mark"));
  assert.equal(await page.inputValue("#memo"), "keep");
  const archive = JSON.parse(valid);
  archive.log.push({ kind: "amend", change: { field: "rent", row: 0, value: 14 }, actor: "Editor" });
  archive.book.rows[0].rent = 14;
  for (let i = 2; i < 200; i++) {
    archive.log.push({ kind: "amend", change: { field: "title", value: "Study " + i }, actor: "Editor" });
  }
  archive.book.revision = 200;
  archive.book.title = "Study 199";
  await open(Buffer.from(JSON.stringify(archive, null, 2)));
  await page.waitForFunction(() => document.querySelector("#title").value === "Study 199");
  assert.match(await page.innerText("#caution"), /Recheck/);
  await page.click("#continue");
  assert.match(await page.innerText("#caution"), /Recheck/);
  const [fresh] = await Promise.all([page.waitForEvent("download"), page.click("#save")]);
  await open(await readFile(await fresh.path()));
  await page.waitForFunction(() => document.querySelector("#status").textContent.includes("opened"));
  assert.match(await page.innerText("#caution"), /Recheck/);
  await page.fill("#rent0", "15");
  await page.press("#rent0", "Enter");
  assert.match(await page.innerText("#finding"), /West/);
  assert.equal(await page.inputValue("#memo"), "keep");
  assert.equal(await page.locator("#history li").count(), 1);
  await page.addScriptTag({ content: axe.source });
  assert.deepEqual(await page.evaluate(async () => (await window.axe.run()).violations.map(v => v.id)), []);
});

for (const full of [false, true]) {
  test("Save preserves an uncommitted field on blur with " + (full ? "reserved history" : "invalid input"), async t => {
    const server = spawn(process.execPath, ["packages/briefing/studio/serve.mjs"]);
    t.after(() => server.kill());
    const url = String((await once(server.stdout, "data"))[0]).trim();
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    t.after(() => browser.close());
    const page = await browser.newPage();
    page.setDefaultTimeout(4000);
    await page.goto(url);
    if (full) {
      const [first] = await Promise.all([page.waitForEvent("download"), page.click("#save")]);
      const saved = JSON.parse(await readFile(await first.path()));
      for (let i = 0; i < 196; i++) {
        saved.log.push({ kind: "amend", change: { field: "title", value: "Study " + i }, actor: "Editor" });
      }
      saved.log.push({ kind: "issue", selection: [0, 1], actor: "Editor", id: "a".repeat(36) });
      saved.book.revision = 196;
      saved.book.title = "Study 195";
      await page.setInputFiles("#restore", {
        name: "local.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(saved, null, 2)),
      });
      await page.waitForFunction(() => document.querySelector("#title").value === "Study 195");
    }
    const field = full ? "#memo" : "#rent0";
    const draft = full ? "Unsaved argument" : "bad";
    const downloads = [];
    page.on("download", file => downloads.push(file));
    await page.fill(field, draft);
    await page.click("#save");
    assert.equal(await page.inputValue(field), draft);
    assert.match(await page.innerText("#status"), /Escape/);
    await page.click("#trace1");
    await page.click("#save");
    assert.equal(await page.inputValue(field), draft);
    assert.equal(downloads.length, 0);
    if (full) await page.press(field, "Escape");
    else await page.fill(field, "14");
    const [next] = await Promise.all([page.waitForEvent("download"), page.click("#save")]);
    const archive = JSON.parse(await readFile(await next.path()));
    assert.equal(downloads.length, 1);
    assert.equal(archive.book.rows[0].rent, full ? 12 : 14);
    assert.equal(archive.log.length, full ? 197 : 1);
    assert.equal(archive.book.memo, archive.seed.memo);
  });
}
