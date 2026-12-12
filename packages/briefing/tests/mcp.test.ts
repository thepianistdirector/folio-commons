import { describe, it, expect } from "vitest";
import { session } from "../src/mcp.js";
import { execute } from "../src/operations.js";
import { readCopy } from "../src/reader.js";
import example from "../reader.example.json" with { type: "json" };

const copy = readCopy(JSON.stringify(example));
const rpc = (method: string, params = {}) => JSON.stringify({ jsonrpc: "2.0", method, params, id: 7 });
const call = (name: string, args = {}) => rpc("tools/call", { name: "folio_" + name, arguments: args });
const init = rpc("initialize", {
  protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "1" },
});
function client(access: "read" | "propose" = "read") {
  const receive = session(copy, access);
  const request = (line: string) => JSON.parse(receive(line)!);
  expect(request(call("read")).error).toBeTruthy();
  expect(request(init).result.protocolVersion).toEqual("2025-11-25");
  expect(request(rpc("tools/list")).error).toBeTruthy();
  expect(receive('{"jsonrpc":"2.0","method":"notifications/initialized"}')).toBeUndefined();
  return request;
}

describe("reader-only MCP session", () => {
  it("advertises only granted operations and matches local calculations", () => {
    const request = client();
    const tools = request(rpc("tools/list")).result.tools;
    expect(tools.map((t: { name: string }) => t.name)).toEqual([
      "folio_read", "folio_analyze", "folio_simulate", "folio_export",
    ]);
    for (const operation of ["read", "analyze", "export", "simulate"]) {
      const args = operation === "simulate" ? { rents: [18, 10] } : {};
      expect(JSON.parse(request(call(operation, args)).result.content[0].text))
        .toEqual(execute(copy, { operation, ...args }, "read"));
    }
    expect(request(call("propose", { rents: [18, 10] })).error).toBeTruthy();
  });

  it("grants a proposal without mutation or approval", () => {
    const request = client("propose");
    const args = { rents: [18, 10], title: "What if?" };
    expect(JSON.parse(request(call("propose", args)).result.content[0].text))
      .toEqual(execute(copy, { operation: "propose", ...args }, "propose"));
    expect(request(call("approve")).error).toBeTruthy();
    expect(JSON.parse(request(call("read")).result.content[0].text)).toEqual(example);
  });

  it("rejects untrusted overrides, malformed requests and paths without reflecting payloads", () => {
    const request = client("propose");
    for (const args of [{ operation: "propose" }, { path: "PRIVATE" }, { access: "admin" }, { rents: [] }]) {
      const result = request(call("read", args));
      expect(result.error || result.result?.isError).toBeTruthy();
      expect(JSON.stringify(result)).not.toContain("PRIVATE");
    }
    expect(request("{").error.code).toEqual(-32700);
    expect(request(rpc("resources/read")).error.code).toEqual(-32601);
    expect(request(call("simulate", { rents: [5] })).result.isError).toBe(true);
    expect(request(rpc("ping")).id).toEqual(7);
  });
});
