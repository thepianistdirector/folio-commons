import { analyze, edit, validate, type Book, type Edit } from "./model.js";
import { fields, readCopy, readReply, type Copy, type Reply } from "./reader.js";

type OldReply = Pick<Reply, "edition" | "items"> & { format: "folio.reply/1" };
type Event = { actor: string } & (
  | { kind: "amend"; change: Edit }
  | { kind: "issue"; selection: number[]; id: string }
  | { kind: "decision"; reply: Reply | OldReply; index: number; accept: boolean }
);
interface Edition { copy: Copy; selection: number[]; book: Book }
export interface Workspace {
  seed: Book;
  book: Book;
  log: Event[];
  editions: Edition[];
}

export function workspace(book: Book): Workspace {
  validate(book);
  fields(book, ["revision", "rows", "units", "memo", "title", "chart", "privateNote"]);
  for (const row of book.rows) fields(row, ["rent", "income", "name"]);
  return { seed: structuredClone(book), book: structuredClone(book), log: [], editions: [] };
}

function record(state: Workspace, action: Event, book = state.book): Workspace {
  if (typeof action.actor !== "string" || !action.actor.trim() || action.actor.length > 64) {
    throw new Error("Enter a local actor label.");
  }
  if (state.log.length >= 200) throw new Error("This example supports 200 events. Save your work.");
  return { ...state, book, log: [...state.log, structuredClone(action)] };
}

// One decision per disclosed rent and title. A later edit must not consume a reserved slot.
export function availableEvents(state: Workspace) {
  const reserved = state.editions.reduce((total, e) => total + e.selection.length + 1, 0);
  return 200 - state.log.length - reserved + state.log.filter(e => e.kind === "decision").length;
}

export function amend(state: Workspace, change: Edit, actor: string) {
  if (availableEvents(state) < 1) throw new Error("History full or reserved for decisions. Save and continue in a new archive.");
  return recordEdit(state, change, actor);
}

// Replay also accepts old archives written before reservations were introduced.
function recordEdit(state: Workspace, change: Edit, actor: string) {
  fields(change, ["rent", "income", "name"].includes(change.field) ? ["field", "row", "value"] : ["field", "value"]);
  return record(state, { kind: "amend", change, actor }, edit(state.book, change));
}

// Always build a fresh allowlisted object. No names, row keys, history, free text or aggregate totals.
export function project(book: Book, selection: number[], id: string): Copy {
  validate(book);
  if (!Array.isArray(selection) || new Set(selection).size !== selection.length) throw new Error("Duplicate option.");
  const rows = selection.map(i => {
    if (!Number.isInteger(i) || !book.rows[i]) throw new Error("Unknown option.");
    const { rent, income } = book.rows[i]!;
    return { rent, income };
  });
  return readCopy(JSON.stringify({ format: "folio.reader/1", edition: id, units: book.units, rows }));
}

function issueWithId(state: Workspace, selection: number[], actor: string, id: string) {
  if (state.editions.some(e => e.copy.edition === id)) throw new Error("Repeated edition.");
  const copy = project(state.book, selection, id);
  const edition = { copy, selection: [...selection], book: structuredClone(state.book) };
  const next = record(state, { kind: "issue", selection, actor, id });
  return { ...next, editions: [...state.editions, edition] };
}

export function issue(state: Workspace, selection: number[], actor: string) {
  if (availableEvents(state) < selection.length + 2) {
    throw new Error("Leave room for decisions. Save and continue in a new archive before sharing.");
  }
  return issueWithId(state, selection, actor, crypto.randomUUID());
}

function touchedSince(state: Workspace, edition: string, row?: number) {
  const start = state.log.findIndex(e => e.kind === "issue" && e.id === edition);
  return state.log.slice(start + 1).some(e => {
    if (e.kind === "amend") return row === undefined ? e.change.field === "title"
      : "row" in e.change && e.change.row === row;
    if (e.kind !== "decision" || !e.accept) return false;
    const item = e.reply.items[e.index]!;
    if (item.field === "title") return row === undefined;
    const source = state.editions.find(entry => entry.copy.edition === e.reply.edition)!;
    return source.selection[item.index] === row;
  });
}

export function preview(state: Workspace, input: Reply) {
  const reply = readReply(JSON.stringify(input));
  const base = state.editions.find(e => e.copy.edition === reply.edition);
  if (!base) throw new Error("Unknown edition. Open the original private archive.");
  const { units, rows } = reply.basis;
  if (units !== base.copy.units || rows.length !== base.copy.rows.length ||
      rows.some((row, i) => row.income !== base.copy.rows[i]!.income || row.rent !== base.copy.rows[i]!.rent)) {
    throw new Error("The proposed inputs differ from the approved copy. Reopen the original reader file.");
  }
  return reply.items.map(item => {
    let change: Edit;
    let before: string | number;
    let stale: boolean;
    if (item.field === "rent") {
      const row = base.selection[item.index];
      if (row === undefined) throw new Error("Option outside this edition.");
      const site = state.book.rows[row]!;
      const original = base.book.rows[row]!;
      before = site.rent;
      stale = touchedSince(state, reply.edition, row) || before !== original.rent || original.name !== site.name || original.income !== site.income;
      change = { field: "rent", row, value: item.value };
    } else {
      before = state.book.title;
      stale = touchedSince(state, reply.edition) || before !== base.book.title;
      change = { field: "title", value: item.value };
    }
    const decided = state.log.find(e => {
      if (e.kind !== "decision" || e.reply.edition !== reply.edition) return false;
      const prior = e.reply.items[e.index]!;
      return prior.field === item.field && (prior.field === "title" ||
        (item.field === "rent" && prior.index === item.index));
    });
    const after = edit(state.book, change);
    return { change, before, proposed: item.value, stale, decided: !!decided,
      sentence: analyze(after).sentence, margins: analyze(after).margins };
  });
}

// Only the local human-facing surface exposes this transition. Labels do not authenticate people.
export function decide(state: Workspace, reply: Reply, index: number, accept: boolean, actor: string) {
  return recordDecision(state, reply, index, accept, actor, reply);
}

function recordDecision(state: Workspace, reply: Reply, index: number, accept: boolean, actor: string,
  recorded: Reply | OldReply) {
  const candidate = preview(state, reply)[index];
  if (!Number.isInteger(index) || !candidate || typeof accept !== "boolean") throw new Error("Invalid decision.");
  if (candidate.decided) throw new Error("Already decided for this edition.");
  if (candidate.stale && accept) throw new Error("Stale proposal. Keep the current value and issue a fresh copy.");
  return record(state, { kind: "decision", actor, reply: recorded, index, accept },
    accept ? edit(state.book, candidate.change) : state.book);
}

export function archive(state: Workspace) {
  return JSON.stringify({ format: "folio.private/1", seed: state.seed, log: state.log, book: state.book }, null, 2);
}

/** Replay known operations and compare the entire saved snapshot. This is not a signature. */
export function openArchive(bytes: string) {
  if (bytes.length > 10000000) throw new Error("Archive too large.");
  const data = JSON.parse(bytes);
  if (data?.format !== "folio.private/1" || !Array.isArray(data.log) || data.log.length > 200) {
    throw new Error("Unsupported private archive.");
  }
  let state = workspace(data.seed);
  for (const event of data.log as Event[]) {
    switch (event.kind) {
      case "issue": state = issueWithId(state, event.selection, event.actor, event.id); break;
      case "amend": state = recordEdit(state, event.change, event.actor); break;
      case "decision": {
        const { reply, index, accept, actor } = event;
        if (reply.format === "folio.reply/1") {
          // Only replay a previous decision. Never infer a basis for a new proposal.
          fields(reply, ["format", "edition", "items"]);
          const basis = state.editions.find(e => e.copy.edition === reply.edition)?.copy;
          if (!basis) throw new Error("Unknown archived edition.");
          state = recordDecision(state, { ...reply, format: "folio.reply/2", basis }, index, accept, actor, reply);
        } else state = decide(state, reply, index, accept, actor);
        break;
      }
      default: throw new Error("Unknown event.");
    }
  }
  if (archive(state) !== bytes) throw new Error("The archive differs from its recorded edits or formatting.");
  return state;
}
