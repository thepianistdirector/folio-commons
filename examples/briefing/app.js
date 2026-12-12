import { start, inspect, correct, decide, save, reopen } from "./model.ts";

const el = id => document.getElementById(id);
let doc = start();
let dirty = false;
let seen;

function showHistory() {
  const entries = ["Revision 0 · Nora started with 12 visits."];
  let previous = 12;
  for (let r = 0; r <= doc.revision; r++) {
    const h = doc.history[r - 1];
    if (h?.operation.kind === "set_cell") {
      const n = h.operation.nextValue;
      entries.push(`Revision ${r} · ${h.actor.id} changed B2 from ${previous} to ${n}.`);
      previous = n;
    }
    for (const d of doc.decisions.filter(item => item.revision === r)) {
      const action = d.status === "accepted" ? "accepted" : "refused";
      const subject = d.opId === "rename" ? "the new slide title" : "18 visits";
      const time = new Date(d.timestamp).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
      entries.push(`Revision ${r} · ${d.reviewedBy} ${action} ${subject} from Finch on ${time} UTC.`);
    }
  }
  el("trail").replaceChildren(...entries.reverse().map(text => {
    const li = document.createElement("li");
    li.textContent = text;
    return li;
  }));
}

function render() {
  const v = inspect(doc);
  el("revision").textContent = `Revision ${doc.revision} · ${dirty ? "Download to keep changes" : "Local copy"}`;
  el("number").value = v.visits;
  el("trace").textContent = `${v.source} feeds ${v.trace.memoRefs.length} paragraph and ${v.trace.slideChartSeries.length} chart.`;
  el("memo").innerHTML = v.html;
  el("fallback").textContent = `Showing the plain count. The file keeps the custom format ${v.format}.`;
  el("chartTitle").textContent = v.title;
  el("point").textContent = v.chart;
  const max = Math.max(20, Math.ceil(v.chart / 10) * 10);
  el("scale").textContent = `Rounds B2 · Scale 0–${max} visits`;
  el("bar").style.width = (100 * v.chart / max) + "%";
  doc.proposals[0].items.forEach(({ status, reviewedBy }, i) => {
    el("actions" + i).hidden = status !== "pending";
    el("result" + i).textContent = reviewedBy ? `${status === "accepted" ? "Accepted" : "Refused"} by ${reviewedBy}` : "";
  });
  el("impact").textContent = `Finch suggested 12 → 18. Current count is ${v.visits}.`;
  el("conflict").hidden = !v.conflict;
  el("conflict").textContent = `Nora edited B2 after Finch read it. Replacing ${v.visits} with 18 also changes the paragraph and chart.`;
  el("accept1").textContent = v.conflict ? "Compare" : "Accept";
  el("reject1").textContent = v.conflict ? `Keep ${v.visits}` : "Refuse";
  el("replace").hidden = true;
  seen = undefined;
  showHistory();
}

function change(action, message) {
  try {
    doc = action();
    dirty = true;
    render();
    el("status").textContent = message;
  } catch (error) {
    el("status").textContent = error.message;
  }
}

el("edit").onsubmit = event => {
  event.preventDefault();
  const n = el("number").valueAsNumber;
  change(() => correct(doc, n), `Nora recorded ${n} visits. Check the field note and the slide.`);
};
function pendingInput() {
  if (el("number").valueAsNumber === inspect(doc).visits) return false;
  el("status").textContent = "Press Update to record the typed count or Escape to restore the previous one.";
  el("number").focus();
  return true;
}
el("number").onkeydown = event => {
  if (event.key === "Escape") {
    el("number").value = inspect(doc).visits;
    el("status").textContent = "Restored the recorded count.";
  }
};
window.addEventListener("beforeunload", event => {
  if (dirty || el("number").valueAsNumber !== inspect(doc).visits) event.preventDefault();
});

function review(i, accept) {
  if (pendingInput()) return;
  change(() => decide(doc, i, accept, seen),
    `Sam ${accept ? "accepted" : "refused"} the ${i ? "count" : "title"}. Check the history below.`);
}
for (const i of [0, 1]) {
  el("reject" + i).onclick = () => review(i, false);
  el("accept" + i).onclick = () => {
    if (pendingInput()) return;
    const view = inspect(doc);
    if (i === 1 && view.conflict) {
      seen = view.visits;
      el("replace").hidden = false;
      el("replace").focus();
    } else review(i, true);
  };
}
el("replace").onclick = () => review(1, true);
el("save").onclick = () => {
  if (pendingInput()) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([save(doc)], { type: "application/json" }));
  a.download = `harbor-r${doc.revision}.folio.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  el("status").textContent = "Download requested. Check the file before leaving or opening another copy.";
};
el("open").onclick = () => el("file").click();
el("file").onchange = async event => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    if (file.size > 250000) throw new Error();
    const bytes = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
    const next = reopen(bytes);
    if (pendingInput()) return;
    if (dirty && !confirm("Replace this briefing? Changes without a downloaded copy will be lost.")) return;
    doc = next;
    dirty = false;
    render();
    el("status").textContent = "Reopened the briefing and checked its contents against the recorded edits.";
  } catch {
    el("status").textContent = "Could not open this file. Use an unchanged Harbor clinic download. Your briefing is still here.";
  }
};
render();
