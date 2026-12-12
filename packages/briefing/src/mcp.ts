import { execute, type Access } from "./operations.js";
import { readCopy, type Copy } from "./reader.js";

const versions = ["2025-11-25", "2025-06-18"];
const descriptions = {
  read: "Read the selected numbers and units for this edition.",
  analyze: "Find the approved leader and the rent at which the decision changes.",
  simulate: "Compare alternative rents in A, B, C order without changing any files.",
  export: "Return approved CSV, Markdown, loss notes and reader JSON in memory.",
  propose: "Return a JSON proposal for a human to review. Does not apply or send changes.",
};

function toolsFor(count: number, access: Access) {
  const rents = { type: "array", minItems: count, maxItems: count,
    items: { type: "integer", minimum: 0, maximum: 99999999 } };
  return Object.entries(descriptions)
    .filter(([name]) => name !== "propose" || access === "propose")
    .map(([operation, description]) => {
      const properties = operation === "propose" ? { rents, title: { type: "string", maxLength: 100 } }
        : operation === "simulate" ? { rents } : {};
      return {
        name: "folio_" + operation, description,
        inputSchema: { type: "object", properties, required: "rents" in properties ? ["rents"] : [],
          additionalProperties: false },
      };
    });
}

function object(data: unknown): data is Record<string, unknown> {
  return !!data && typeof data === "object" && !Array.isArray(data);
}

/** One tools-only MCP connection. The host selects the copy and permission before any RPC. */
export function session(input: Copy, access: Access = "read") {
  const copy = readCopy(JSON.stringify(input));
  const tools = toolsFor(copy.rows.length, access);
  let phase: "new" | "negotiated" | "ready" = "new";

  return (line: string): string | undefined => {
    let id: string | number | null = null;
    const error = (code: number, message: string) => JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } });
    const ok = (result: unknown) => JSON.stringify({ jsonrpc: "2.0", id, result });
    const invalid = () => error(-32602, "Invalid parameters");
    let req: unknown;
    try { req = JSON.parse(line); } catch { return error(-32700, "Parse error"); }
    if (!object(req) || req.jsonrpc !== "2.0") return error(-32600, "Invalid request");
    if ("result" in req || "error" in req) return;
    if (typeof req.method !== "string") return error(-32600, "Invalid request");
    if (!("id" in req)) {
      if (req.method === "notifications/initialized" && phase === "negotiated") phase = "ready";
      return;
    }
    if (typeof req.id !== "string" && !(typeof req.id === "number" && Number.isSafeInteger(req.id))) {
      return error(-32600, "Invalid request ID");
    }
    id = req.id;
    const params = req.params === undefined ? {} : req.params;
    if (!object(params)) return invalid();
    if (req.method === "ping") return ok({});
    if (req.method === "initialize" && phase === "new") {
      const version = params.protocolVersion;
      if (typeof version !== "string" || !object(params.capabilities) || !object(params.clientInfo)) return invalid();
      phase = "negotiated";
      return ok({ protocolVersion: versions.includes(version) ? version : versions[0],
        serverInfo: { name: "folio-reader", version: "0.0.1" }, capabilities: { tools: {} } });
    }
    if (phase !== "ready") return error(-32002, "Initialize the session first");
    if (req.method === "tools/list") return ok({ tools });
    if (req.method !== "tools/call") return error(-32601, "Method not found");
    const tool = tools.find(t => t.name === params.name);
    const args = params.arguments === undefined ? {} : params.arguments;
    if (!tool || !object(args) || "operation" in args) return invalid();
    try {
      const output = execute(copy, { ...args, operation: tool.name.slice("folio_".length) }, access);
      return ok({ content: [{ type: "text", text: JSON.stringify(output) }] });
    } catch {
      return ok({ isError: true, content: [{ type: "text", text: "Check the selected edition and tool arguments." }] });
    }
  };
}
