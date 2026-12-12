import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import axe from "axe-core";

test("a pending input blocks review and both decisions survive reopening", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const html = await readFile("dist/briefing.html", "utf8");
  const page = await browser.newPage();
  const other = await browser.newPage({ viewport: { width: 375, height: 840 } });
  for (const tab of [page, other]) {
    tab.setDefaultTimeout(4000);
    await tab.setContent(html);
  }
  await page.fill("#number", "16");
  await page.click("#accept0");
  assert.equal(await page.inputValue("#number"), "16");
  assert.equal(await page.innerText("#chartTitle"), "Visits");

  async function save(tab) {
    const [download] = await Promise.all([tab.waitForEvent("download"), tab.click("#save")]);
    return readFile(await download.path());
  }
  for (const replace of [false, true]) {
    await page.fill("#number", "14");
    await page.press("#number", "Enter");
    assert.match(await page.innerText("#memo"), /14.*unsupported format/);
    await page.click("#accept0");
    await page.click("#accept1");
    assert.equal(await page.innerText("#point"), "14");
    await page.click(replace ? "#replace" : "#reject1");
    const buffer = await save(page);
    await other.setInputFiles("#file", { name: "test.folio.json", mimeType: "application/json", buffer });
    await other.waitForFunction(value => document.querySelector("#point").textContent === value, replace ? "18" : "14");
    assert.equal(await other.innerText("#chartTitle"), "East pier visits");
    assert.deepEqual(await save(other), buffer);
    assert(await other.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto("about:blank");
    await page.setContent(html);
  }
  await other.addScriptTag({ content: axe.source });
  assert.deepEqual(await other.evaluate(async () => (await window.axe.run()).violations.map(v => v.id)), []);
});
