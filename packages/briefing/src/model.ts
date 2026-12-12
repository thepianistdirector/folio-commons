import { createEmptyDocument, type Cell, type MemoSegment, type SlideChart } from "../../core/src/index.js";

export type Units = "thousands/month" | "units/month";
export interface Site { name: string; rent: number; income: number }
export interface Book {
  revision: number;
  units: Units;
  rows: Site[];
  memo: string;
  title: string;
  privateNote: string;
  chart: "bar" | "column";
}
export type Edit =
  | { field: "rent" | "income"; row: number; value: number }
  | { field: "name"; row: number; value: string }
  | { field: "memo" | "title" | "privateNote"; value: string }
  | { field: "chart"; value: Book["chart"] };

export function blank(): Book {
  return { revision: 0, rows: ["Site A", "Site B", "Site C"].map(name => ({ name, rent: 0, income: 0 })), units: "thousands/month", title: "Monthly margin",
    memo: "", privateNote: "", chart: "bar" };
}

export function sample() {
  return parseTable("East,12,25\nWest,10,22\nSouth,9,19", "thousands/month");
}

function checkText(value: string, max: number, required = false) {
  if (typeof value !== "string" || value.length > max || /[\x00-\x09\x0b-\x1f]/.test(value)
    || (required && (!value.trim() || value.includes("\n")))) throw new Error("Check the text and its length.");
}

export function checkAmount(value: number, label: string) {
  if (!Number.isInteger(value) || value < 0 || value > 99999999) {
    throw new Error(label + " must be a whole amount from 0 to 99999999.");
  }
}

export function validate(book: Book) {
  if (book.units !== "units/month" && book.units !== "thousands/month") throw new Error("Choose a unit.");
  if (!Number.isSafeInteger(book.revision) || book.revision < 0) throw new Error("Invalid revision.");
  if (!Array.isArray(book.rows) || book.rows.length !== 3) throw new Error("Enter exactly three options.");
  const names = new Set<string>();
  book.rows.forEach((row, index) => {
    checkText(row.name, 48, true);
    const name = row.name.trim().normalize().toLowerCase();
    if (names.has(name)) throw new Error("Use three distinct names.");
    names.add(name);
    checkAmount(row.rent, `Row ${index + 1} rent`);
    checkAmount(row.income, `Row ${index + 1} income`);
  });
  checkText(book.memo, 4000);
  checkText(book.privateNote, 4000);
  checkText(book.title, 100, true);
  if (book.chart !== "bar" && book.chart !== "column") throw new Error("Unknown chart layout.");
}

/** Unquoted comma or tab tables only. Reject whole records instead of guessing units or rounding. */
export function parseTable(text: string, units: Units): Book {
  if (text.length > 8192) throw new Error("Table exceeds 8192 characters.");
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(line => line.trim());
  const separator = lines[0]?.includes("\t") ? "\t" : ",";
  const table = lines.map(line => line.split(separator).map(cell => cell.trim()));
  if (table[0]?.join("|").toLowerCase() === "option|rent|income" && table[0].length === 3) table.shift();
  const rows = table.map((parts, i) => {
    if (parts.length !== 3 || parts.some(c => c.includes('"'))) {
      throw new Error(`Row ${i + 1} needs option, rent and income without quotes.`);
    }
    const amount = (text: string) => /^\d+$/.test(text) ? Number(text) : NaN;
    return { name: parts[0]!, rent: amount(parts[1]!), income: amount(parts[2]!) };
  });
  const book = { ...blank(), rows, units };
  validate(book);
  return book;
}

export function edit(book: Book, change: Edit): Book {
  validate(book);
  const next = structuredClone(book);
  if ("row" in change) {
    if (!Number.isInteger(change.row) || !next.rows[change.row]) throw new Error("Unknown option.");
    const site = next.rows[change.row]!;
    if (change.field === "name") site.name = change.value.trim();
    else if (change.field === "rent" || change.field === "income") site[change.field] = change.value;
    else throw new Error("Unknown column.");
  } else if (change.field === "chart") next.chart = change.value;
  else if (["title", "memo", "privateNote"].includes(change.field)) next[change.field] = change.value;
  else throw new Error("Unknown field.");
  next.revision++;
  validate(next);
  return next;
}

export function analyze(book: Book) {
  validate(book);
  const margins = book.rows.map(s => s.income - s.rent);
  const top = Math.max(...margins);
  const winners = margins.flatMap((n, i) => top > 0 && n === top ? [i] : []);
  const names = winners.map(i => book.rows[i]!.name).join(" and ");
  const sentence = top <= 0 ? "No option has a positive monthly margin."
    : winners.length > 1 ? `${names} tie at ${top} ${book.units}.`
    : `${names} leads at ${top} ${book.units}.`;
  return { margins, winners, sentence };
}

/** Derived view, never an export boundary. Keep private notes out of the view. */
export function sheetDocument(book: Book) {
  const { margins } = analyze(book);
  const doc = createEmptyDocument("expansion", book.title);
  doc.revision = book.revision;
  const cells: Record<string, Cell> = {};
  const segments: MemoSegment[] = [];
  const series = book.rows.map((s, i) => {
    const r = i + 2;
    for (const [letter, value] of [["A", s.name], ["B", s.rent], ["C", s.income]] as const) {
      const coord = letter + r;
      cells[coord] = { coord, kind: "literal", value, raw: String(value) };
    }
    const coord = "D" + r;
    cells[coord] = { coord, kind: "formula", raw: `=C${r}-B${r}`, value: margins[i]! };
    const target = { sheetId: "sites", coord };
    segments.push({ kind: "text", text: (i ? ", " : "") + s.name + " " },
      { kind: "cell_ref", id: "margin" + r, target });
    return { id: "site" + r, label: s.name, sourceCells: [target] };
  });
  doc.sheets.sites = { id: "sites", name: "Sites", cells };
  doc.memos.case = { id: "case", title: "Decision", paragraphs: [
    { id: "numbers", segments }, { id: "notes", segments: [{ kind: "text", text: book.memo }] },
  ] };
  // The core chart family is bar. Preserve the more specific briefing orientation alongside it.
  const chart: SlideChart & { orientation: Book["chart"] } = {
    id: "margin", title: book.title, chartType: "bar", orientation: book.chart, series,
  };
  const pitch = { id: "pitch", title: book.title, textBlocks: [], charts: [chart] };
  return { ...doc, slides: { ...doc.slides, pitch } };
}
