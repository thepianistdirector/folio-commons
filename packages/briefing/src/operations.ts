import { challenge, fields, readCopy, simulate, type Copy } from "./reader.js";

export type Access = "read" | "propose";
class PermissionDenied extends Error {}

/** Compare only the disclosed options. Leave ties or a non-positive alternative to the reader. */
export function localReview(copy: Copy) {
  const result = simulate(copy);
  const { leader, margins } = result;
  const index = "ABC".indexOf(leader);
  const other = Math.max(...margins.filter((_, i) => i !== index));
  if (index >= 0 && other > 0) {
    const tie = copy.rows[index]!.income - other;
    const rent = tie + 1;
    const next = simulate(copy, copy.rows.map((r, i) => i === index ? rent : r.rent)).leader;
    return { ...result, stress: { index, tie, rent, next },
      explanation: `At rent ${tie}, ${leader} ties the next best option. At ${rent}, ${next} leads.` };
  }
  return { ...result, stress: null, explanation: "No unique switch between positive alternatives. Check the assumptions." };
}

function portable(copy: Copy) {
  const result = localReview(copy);
  const rows = copy.rows.map((r, i) => ["ABC"[i], r.rent, r.income, result.margins[i], copy.edition].join(","));
  const context = `Edition ${copy.edition} · ${copy.units} · selected options only`;
  return {
    "reader.json": JSON.stringify(copy, null, 2),
    "sheet.csv": [`Option,Rent (${copy.units}),Income (${copy.units}),Margin (${copy.units}),Edition`, ...rows].join("\r\n") + "\r\n",
    "memo.md": `# Location review\n\n${context}\n\nPositive margin leader(s) — ${result.leader}. ${result.explanation}\n`,
    "slides.md": `# Monthly margin\n\n${context}\n\n` +
      result.margins.map((n, i) => `- Option ${"ABC"[i]} · ${n}`).join("\n") + "\n\n---\n\n# Sensitivity\n\n" + result.explanation + "\n",
    "losses.md": `# Export limits\n\n${context}\n\nCSV stores values without live formulas. Markdown is editable text. Its chart becomes a list. Reopen reader.json to recompute income minus rent and propose a change. Other files are snapshots. Names, private text, decisions and undisclosed rows stay local.\n`,
  };
}

function proposal(copy: Copy, draft: unknown) {
  const { rents, title } = draft as { rents: number[]; title?: string };
  fields(draft, title === undefined ? ["rents"] : ["rents", "title"]);
  if (!Array.isArray(rents) || (title !== undefined && typeof title !== "string")) throw new Error("Invalid proposal.");
  return challenge(copy, rents, title);
}

/** The application supplies an explicitly chosen, trusted adapter. No provider or network fallback is bundled. */
export async function assistant(input: Copy, suggest: (copy: Copy) => Promise<unknown>) {
  const copy = readCopy(JSON.stringify(input));
  return proposal(copy, await suggest(structuredClone(copy)));
}

/** No operation here has authority to change the author's document. */
export function execute(input: Copy, request: unknown, access: Access) {
  if (access !== "read" && access !== "propose") throw new PermissionDenied("Permission required.");
  const copy = readCopy(JSON.stringify(input));
  const { operation, ...args } = request as Record<string, unknown>;
  switch (operation) {
    case "read": fields(args, []); return copy;
    case "analyze": fields(args, []); return localReview(copy);
    case "simulate":
      fields(args, ["rents"]);
      if (!Array.isArray(args.rents)) throw new Error("Invalid rents.");
      return simulate(copy, args.rents);
    case "export": fields(args, []); return portable(copy);
    case "propose":
      if (access !== "propose") throw new PermissionDenied("Proposal permission required.");
      return proposal(copy, args);
    default: throw new Error("Unknown operation.");
  }
}

/** Bind a preselected edition and access at the host boundary. No listener or sign-in is installed. */
export function briefingAPI(input: Copy, access: Access) {
  const copy = readCopy(JSON.stringify(input));
  return async (request: Request) => {
    if (request.method !== "POST") return new Response(null, { status: 405 });
    try {
      const reader = request.body?.getReader();
      if (!reader) return new Response(null, { status: 400 });
      const bytes = new Uint8Array(8192);
      let used = 0;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value.byteLength > bytes.length - used) {
            void reader.cancel().catch(() => {});
            return new Response(null, { status: 413 });
          }
          bytes.set(value, used);
          used += value.byteLength;
        }
      } finally {
        reader.releaseLock();
      }
      const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, used));
      return Response.json(execute(copy, JSON.parse(text), access));
    } catch (error) {
      return Response.json({ error: "Request refused" }, { status: error instanceof PermissionDenied ? 403 : 400 });
    }
  };
}
