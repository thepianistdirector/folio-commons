import { exchange, describe } from "./exchange.js";
import { analyze, sample, parseTable, sheetDocument } from "../src/model.js";
import { amend, archive, availableEvents, openArchive, project, workspace } from "../src/review.js";
import { localReview } from "../src/operations.js";
import { traceForward } from "../../core/src/index.js";

const el = id => document.getElementById(id);
const say = message => { el("status").textContent = message; };
let state = workspace(sample());
let dirty = false;
let selected = 0;
const inputs = new Map();
const pending = new Set();

function clearError(input) {
  pending.delete(input);
  input.removeAttribute("aria-invalid");
  input.setCustomValidity("");
}

// Leaving a field can fail just before the click that would export the old snapshot.
for (const id of ["save", "continue", "share", "reviewFile"]) {
  el(id)?.addEventListener("click", event => {
    const [input] = pending;
    if (!input) return;
    event.stopImmediatePropagation();
    input.focus();
    say(input.validationMessage);
  }, true);
}

function download(name, content, type = "application/json") {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function commit(next, message) {
  state = next;
  dirty = true;
  render();
  say(message);
}

function connect(input, field, row) {
  const value = () => (row === undefined ? state.book : state.book.rows[row])[field];
  inputs.set(input, value);
  input.onkeydown = e => {
    if (e.key === "Escape") {
      input.value = value();
      clearError(input);
      say("Restored the previous field value.");
    }
    if (e.key === "Enter" && input.tagName === "INPUT") input.blur();
  };
  input.onchange = () => {
    const raw = input.value;
    const numeric = field === "income" || field === "rent";
    const next = numeric ? (/^\d+$/.test(raw.trim()) ? Number(raw) : NaN) : raw;
    const failed = pending.has(input);
    clearError(input);
    if (next === value()) {
      input.value = value();
      if (failed) say("Restored the previous field value.");
      return;
    }
    try {
      const change = row === undefined ? { field, value: next } : { field, row, value: next };
      if (row !== undefined) selected = row;
      commit(amend(state, change, "Editor"), "Updated locally. Check the margin, recommendation and slide.");
    } catch (error) {
      pending.add(input);
      input.setAttribute("aria-invalid", "true");
      input.setCustomValidity(error.message + " Edit not saved. Correct it or copy it and press Escape to discard.");
      say(input.validationMessage);
    }
  };
}

for (let i = 0; i < 3; i++) {
  const line = document.createElement("tr");
  const number = document.createElement("th");
  number.scope = "row";
  number.textContent = i + 2;
  line.append(number);
  for (const [j, field] of ["name", "rent", "income"].entries()) {
    const input = document.createElement("input");
    input.id = field + i;
    input.setAttribute("aria-label", `${"ABC"[j]}${i + 2} ${field}`);
    if (j) input.inputMode = "numeric";
    connect(input, field, i);
    line.insertCell().append(input);
  }
  const trace = document.createElement("button");
  trace.id = "trace" + i;
  trace.onclick = () => { selected = i; render(); };
  const margin = document.createElement("span");
  margin.id = "margin" + i;
  trace.append(margin);
  line.insertCell().append(trace);
  el("grid").append(line);
}
for (const key of ["memo", "title", "privateNote", "chart"]) connect(el(key), key);

function render() {
  const { book } = state;
  const { margins, winners, sentence } = analyze(book);
  const doc = sheetDocument(book);
  el("revision").textContent = `Revision ${book.revision} · ${dirty ? "Save to keep edits" : "Local copy"}`;
  el("units").textContent = book.units;
  // Sharing three rents needs an issue event plus four possible decisions.
  el("full").hidden = availableEvents(state) >= 5;
  for (const [input, get] of inputs) if (!pending.has(input)) input.value = get();
  const r = selected + 2;
  const trace = traceForward(doc, { sheetId: "sites", coord: "B" + r });
  el("formula").textContent = `D${r} ${doc.sheets.sites.cells["D" + r].raw}  →  ${trace.memoRefs.length} paragraph · ${trace.slideChartSeries.length} chart`;
  el("finding").textContent = sentence;
  el("evidence").replaceChildren();
  el("bars").replaceChildren();
  el("bars").className = book.chart;
  const max = Math.max(1, ...margins.map(Math.abs));
  margins.forEach((n, i) => {
    el("margin" + i).textContent = n;
    el("trace" + i).setAttribute("aria-label", `Trace D${i + 2} margin ${n}`);
    el("trace" + i).setAttribute("aria-pressed", String(i === selected));
    const text = document.createElement(i === selected ? "mark" : "span");
    text.textContent = book.rows[i].name + " " + n;
    if (i) el("evidence").append(" · ");
    el("evidence").append(text);
    const bar = document.createElement("div");
    bar.className = "bar";
    const label = document.createElement("span");
    label.textContent = label.title = book.rows[i].name;
    const shape = document.createElement("div");
    shape.className = winners.includes(i) ? "best" : n < 0 ? "loss" : "";
    shape.style[book.chart === "bar" ? "width" : "height"] = Math.abs(n) / max * (book.chart === "bar" ? 100 : 60) + "%";
    const value = document.createElement("b");
    value.textContent = n;
    bar.append(label, shape, value);
    el("bars").append(bar);
  });
  el("caption").textContent = sentence;
  const review = localReview(project(book, [0, 1, 2], crypto.randomUUID()));
  el("insight").textContent = review.stress
    ? `${book.rows[review.stress.index].name} ties at rent ${review.stress.tie}. Raise it to ${review.stress.rent} and ${review.stress.next.split(" + ").map(k => book.rows["ABC".indexOf(k)].name).join(" and ")} takes the lead.`
    : review.explanation;
  const last = state.log.findLast(e => e.kind === "amend" ? e.change.field === "memo" || "row" in e.change
    : e.kind === "decision" && e.accept && e.reply.items[e.index].field === "rent");
  // A carried memo has no review baseline in the new archive.
  el("caution").textContent = book.memo && (!last || last.kind === "decision" || "row" in last.change)
    ? "Recheck your argument against the current model before sharing." : "";
  el("history").replaceChildren(...state.log.map((e, i) => {
    const li = document.createElement("li");
    li.textContent = `${i + 1} · ${e.actor} · ${describe(e)}`;
    return li;
  }).reverse());
}

function replace(next) {
  if ((dirty || pending.size) && !confirm("Replace this project and discard unsaved edits?")) return false;
  for (const input of pending) clearError(input);
  state = next;
  selected = 0;
  dirty = false;
  render();
  say("Project opened locally.");
  return true;
}

el("example").onclick = () => replace(workspace(sample()));
el("new").onclick = () => {
  el("error").textContent = "";
  el("table").value = "";
  el("intake").showModal();
};
el("cancel").onclick = () => el("intake").close();
el("create").onclick = () => {
  try {
    const book = parseTable(el("table").value, el("unit").value);
    if (replace(workspace(book))) { el("intake").close(); dirty = true; render(); }
  } catch (error) { el("error").textContent = error.message; }
};
el("save").onclick = () => {
  download("private-location-study.json", archive(state));
  say("Private archive requested. Check the download before leaving. Never send this file to readers.");
};
el("continue").onclick = () => {
  if (availableEvents(state) >= 5 || !confirm("Have you saved the old archive? Earlier history and reader editions will only be available there.")) return;
  commit(workspace(state.book), "New archive started. Save a separate private file and issue fresh copies.");
};
el("open").onclick = () => el("restore").click();
el("restore").onchange = async e => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 10000000) throw new Error();
    const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
    if (text.startsWith("\uFEFF")) return say("Unexpected byte order mark. Open the original unmodified archive.");
    replace(openArchive(text));
  } catch { say("Could not open that private archive. Your current project is unchanged."); }
};
window.addEventListener("beforeunload", e => { if (dirty || [...inputs].some(([input, get]) => input.value !== String(get()))) e.preventDefault(); });
render();

exchange({ el, say, download, commit, current: () => state });
