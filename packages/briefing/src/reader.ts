import { checkAmount, type Units } from "./model.js";

export interface Copy {
  format: "folio.reader/1";
  edition: string;
  units: Units;
  rows: { rent: number; income: number }[];
}
export type Suggestion = { field: "rent"; index: number; value: number } | { field: "title"; value: string };
export interface Reply { format: "folio.reply/2"; edition: string; basis: Copy; items: Suggestion[] }

export function fields(value: unknown, expected: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).length !== expected.length || !expected.every(k => Object.hasOwn(value, k))) {
    throw new Error("Unexpected fields in this file.");
  }
}

function checkId(id: string) {
  if (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id)) throw new Error("Invalid edition ID.");
}

export function readCopy(bytes: string): Copy {
  if (bytes.length > 8192) throw new Error("Reader file too large.");
  const copy: Copy = JSON.parse(bytes);
  fields(copy, ["format", "edition", "units", "rows"]);
  checkId(copy.edition);
  if (copy.format !== "folio.reader/1" || !["units/month", "thousands/month"].includes(copy.units) ||
    !Array.isArray(copy.rows) || copy.rows.length < 2 || copy.rows.length > 3) throw new Error("Invalid reader copy.");
  for (const row of copy.rows) {
    fields(row, ["rent", "income"]);
    checkAmount(row.rent, "Rent");
    checkAmount(row.income, "Income");
  }
  return copy;
}

export function readReply(bytes: string): Reply {
  if (bytes.length > 8192) throw new Error("Proposal too large.");
  const reply: Reply = JSON.parse(bytes);
  if (reply?.format !== "folio.reply/2") throw new Error("Request a new proposal with the original reader inputs.");
  fields(reply, ["format", "edition", "basis", "items"]);
  checkId(reply.edition);
  const basis = readCopy(JSON.stringify(reply.basis));
  if (basis.edition !== reply.edition) throw new Error("The proposal names two editions.");
  if (!Array.isArray(reply.items) ||
      !reply.items.length || reply.items.length > 4) throw new Error("Propose one change per field.");
  const seen = new Set<string>();
  for (const item of reply.items) {
    if (item?.field === "rent") {
      fields(item, ["field", "index", "value"]);
      if (!Number.isInteger(item.index) || item.index < 0 || item.index > 2) throw new Error("Unknown option.");
      checkAmount(item.value, "Rent");
    } else if (item?.field === "title") {
      fields(item, ["field", "value"]);
      if (typeof item.value !== "string" || !item.value.trim() || /[\x00-\x1f]/.test(item.value)
        || item.value.length > 100) throw new Error("Invalid chart title.");
    } else throw new Error("Only rent and title proposals are supported.");
    const key = item.field === "title" ? "title" : "rent" + item.index;
    if (seen.has(key)) throw new Error("Duplicate change.");
    seen.add(key);
  }
  return reply;
}

export function simulate(copy: Copy, rents = copy.rows.map(r => r.rent)) {
  readCopy(JSON.stringify(copy));
  if (rents.length !== copy.rows.length) throw new Error("One rent per option is required.");
  const margins = copy.rows.map(({ income }, i) => {
    checkAmount(rents[i]!, "Rent");
    return income - rents[i]!;
  });
  const max = Math.max(...margins);
  const leader = max <= 0 ? "None" : margins.flatMap((n, i) => n === max ? ["ABC"[i]] : []).join(" + ");
  return { margins, leader };
}

export function challenge(copy: Copy, rents: number[], title = ""): Reply {
  simulate(copy, rents);
  const items: Suggestion[] = [];
  rents.forEach((value, index) => {
    if (value !== copy.rows[index]!.rent) items.push({ field: "rent", index, value });
  });
  if (title.trim()) items.push({ field: "title", value: title.trim() });
  return readReply(JSON.stringify({ format: "folio.reply/2", edition: copy.edition, basis: copy, items }));
}
