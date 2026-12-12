import { readFileSync, statSync } from "node:fs";
import { once } from "node:events";
import { readCopy } from "../../dist/briefing/src/reader.js";
import { session } from "../../dist/briefing/src/mcp.js";

async function serve() {
  const [path, grant, ...extra] = process.argv.slice(2);
  if (!path || (grant !== undefined && grant !== "--propose") || extra.length) throw new Error();
  const stat = statSync(path);
  if (!stat.isFile() || stat.size > 8192) throw new Error();
  const receive = session(readCopy(new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(path))), grant ? "propose" : "read");
  let pending = "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for await (const chunk of process.stdin) {
    const lines = (pending + decoder.decode(chunk, { stream: true })).split("\n");
    pending = lines.pop();
    for (const line of lines) {
      if (line.length > 65536) throw new Error();
      if (!line.trim()) continue;
      const response = receive(line);
      if (response && !process.stdout.write(response + "\n")) await once(process.stdout, "drain");
    }
    if (pending.length > 65536) throw new Error();
  }
  pending += decoder.decode();
  if (pending.trim()) throw new Error();
}

serve().catch(() => {
  console.error("Cannot process this reader file, permission or message. Session closed.");
  process.exitCode = 1;
});
