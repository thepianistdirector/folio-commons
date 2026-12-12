import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn, spawnSync } from "node:child_process";

const msg = (id, method, params) => JSON.stringify({ jsonrpc: "2.0", id, method, params });
const run = (args, input) => spawnSync(process.execPath, ["packages/briefing/mcp.mjs", ...args], {
  input, encoding: "utf8", env: {}, timeout: 5000,
});
for (const propose of [false, true]) {
  test("stdio exposes only the selected edition with proposal permission " + propose, () => {
    const result = run(["packages/briefing/reader.example.json", ...(propose ? ["--propose"] : [])], [
      msg(1, "initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "1" } }),
      msg(undefined, "notifications/initialized"), "", msg(2, "tools/list"),
      msg(3, "tools/call", { name: "folio_propose", arguments: { rents: [18, 10] } }),
      msg(4, "tools/call", { name: "folio_read", arguments: {} }), "",
    ].join("\n"));
    assert.equal(result.status, 0);
    const responses = result.stdout.trim().split("\n").map(s => JSON.parse(s));
    assert.deepEqual(responses.map(r => r.id), [1, 2, 3, 4]);
    assert.equal(responses[1].result.tools.length, propose ? 5 : 4);
    if (propose) assert.equal(JSON.parse(responses[2].result.content[0].text).items[0].value, 18);
    else assert.equal(responses[2].error.code, -32602);
    assert.equal(JSON.parse(responses[3].result.content[0].text).rows[0].rent, 12);
    assert.equal(result.stderr, "");
  });
}

const proposal = Buffer.from([
  msg(1, "initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "1" } }),
  msg(undefined, "notifications/initialized"),
  msg(2, "tools/call", { name: "folio_propose", arguments: { rents: [18, 10], title: "Café" } }), "",
].join("\n"));
const args = ["packages/briefing/reader.example.json", "--propose"];
const split = proposal.indexOf("é") + 1;
test("malformed title bytes never produce a modified proposal", () => {
  const broken = Buffer.from(proposal);
  broken[split] = 255;
  const result = run(args, broken);
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout, /folio.reply|Caf/);
});

test("a multibyte title can span separate input reads", { timeout: 5000 }, async t => {
  const child = spawn(process.execPath, ["packages/briefing/mcp.mjs", ...args], { env: {} });
  t.after(() => child.kill());
  const done = once(child, "close");
  let output = "";
  child.stdout.setEncoding("utf8").on("data", part => { output += part; });
  child.stdin.write(proposal.subarray(0, split));
  await once(child.stdout, "data");
  child.stdin.end(proposal.subarray(split));
  assert.equal((await done)[0], 0);
  const last = JSON.parse(output.trim().split("\n").at(-1));
  assert.equal(JSON.parse(last.result.content[0].text).items.at(-1).value, "Café");
});
