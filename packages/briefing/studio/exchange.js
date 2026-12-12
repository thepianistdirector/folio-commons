import { availableEvents, decide, issue, preview } from "../src/review.js";
import { readCopy, readReply } from "../src/reader.js";
import { execute } from "../src/operations.js";
import { officePack, officeLimits } from "../src/office.js";

const node = (tag, text) => {
  const child = document.createElement(tag);
  child.textContent = text;
  return child;
};

export function describe(e) {
  if (e.kind === "amend") return e.change.field + ("row" in e.change ? " · row " + (e.change.row + 2) : "");
  if (e.kind === "issue") return "Approved copy " + e.id.slice(0, 8);
  const item = e.reply.items[e.index];
  const label = item.field === "title" ? "title" : "rent " + "ABC"[item.index];
  return (e.accept ? "Accepted " : "Refused ") + label + " · " + item.value + " · " + e.reply.edition.slice(0, 8);
}

const amounts = rows => rows.map((row, i) => `${"ABC"[i]} · rent ${row.rent}, income ${row.income}`).join(" / ");

export function exchange({ el, say, download, commit, current }) {
  const send = copy => download("reader.json", JSON.stringify(copy, null, 2));
  const approved = () => current().editions[el("editions").value].copy;
  el("editions").onchange = () => {
    el("priorRows").textContent = amounts(approved().rows) + " · " + approved().units;
  };
  el("again").onclick = () => send(approved());
  function history() {
    const list = current().editions;
    el("previous").hidden = !list.length;
    el("editions").replaceChildren(...list.map(({ copy, book }, i) =>
      new Option(`Revision ${book.revision} · ${copy.edition.slice(0, 8)}`, i)).reverse());
    if (list.length) el("editions").onchange();
  }

  const selected = () => [...el("selection").querySelectorAll("input")].flatMap((box, i) => box.checked ? [i] : []);
  function disclose() {
    const { rows, units } = current().book;
    const picks = selected();
    const full = availableEvents(current()) < picks.length + 2;
    el("issue").disabled = picks.length < 2 || full;
    el("disclosure").textContent = amounts(picks.map(i => rows[i])) + " · " + units;
    el("shareState").textContent = full
      ? "Leave room for decisions. Save and continue in a new archive before sharing." : "";
  }
  el("share").onclick = () => {
    el("selection").replaceChildren(...current().book.rows.map(({ name }, i) => {
      const label = node("label", name);
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = i < 2;
      check.onchange = disclose;
      label.prepend(check);
      return label;
    }));
    disclose();
    history();
    el("sharing").showModal();
  };
  el("issue").onclick = () => {
    try {
      commit(issue(current(), selected(), "Editor"), "Save your private project to keep the edition for future replies.");
      history();
      disclose();
      send(approved());
      el("shareState").textContent = "Save your private project too. Send only reader.json. Open it in a separate tab to try a challenge.";
    } catch (error) { el("shareState").textContent = error.message; }
  };
  el("closeShare").onclick = () => el("sharing").close();

  function load(button, input, open) {
    el(button).onclick = () => el(input).click();
    el(input).onchange = async e => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      try {
        if (file.size > 8192) throw new Error("Choose a small reader file or proposal.");
        const bytes = await file.arrayBuffer();
        let text;
        try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
        catch { throw new Error("Invalid UTF-8. Use the original reader file or proposal."); }
        open(text);
      } catch (error) {
        say(error instanceof SyntaxError ? "Invalid JSON. Choose a reader file or proposal." : error.message);
      }
    };
  }
  load("read", "readerFile", text => {
    const copy = readCopy(text);
    const analysis = execute(copy, { operation: "analyze" }, "read");
    el("edition").textContent = `Edition ${copy.edition.slice(0, 8)} · ${copy.units} · Selected sites only`;
    el("readerState").textContent = "";
    el("suggestTitle").value = "";
    const rents = () => copy.rows.map((_, i) => {
      const value = el("try" + i).value.trim();
      return /^\d+$/.test(value) ? Number(value) : NaN;
    });
    function update() {
      el("readerState").textContent = "";
      try {
        const { margins, leader } = execute(copy, { operation: "simulate", rents: rents() }, "read");
        const winner = leader === "None" ? "No positive margin" : leader.includes("+") ? leader + " tie" : leader + " leads";
        el("outcome").textContent = winner + " · Margins " + margins.join(" / ");
      } catch (error) { el("outcome").textContent = error.message; }
    }
    function reset(stress) {
      copy.rows.forEach(({ rent }, i) => {
        el("try" + i).value = stress?.index === i ? stress.rent : rent;
      });
      update();
    }
    el("options").replaceChildren(...copy.rows.map((row, i) => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.id = "try" + i;
      input.inputMode = "numeric";
      input.oninput = update;
      label.append(node("span", `${"ABC"[i]} · Income ${row.income} · Rent`), input);
      return label;
    }));
    reset();
    el("testCase").textContent = analysis.explanation;
    el("stress").disabled = !analysis.stress;
    el("stress").onclick = () => reset(analysis.stress);
    el("resetRents").onclick = () => reset();
    el("reply").onclick = () => {
      try {
        const reply = execute(copy, { operation: "propose", rents: rents(), title: el("suggestTitle").value }, "propose");
        download("proposal.json", JSON.stringify(reply, null, 2));
        el("readerState").textContent = "Return proposal.json to the editor. Nothing has been applied.";
      } catch (error) { el("readerState").textContent = error.message; }
    };
    const files = execute(copy, { operation: "export" }, "read");
    el("portable").replaceChildren(...Object.entries(files).map(([name, data]) => {
      const button = node("button", name);
      button.onclick = () => download(name, data, name.endsWith("json") ? "application/json" : "text/plain");
      return button;
    }));
    el("officeLimits").textContent = officeLimits;
    el("office").onclick = () => {
      try {
        download("location-review.zip", officePack(copy), "application/zip");
      } catch {
        el("officeLimits").textContent = "Could not build the ZIP. Save reader.json to keep this edition.";
      }
    };
    el("reader").showModal();
  });
  el("closeReader").onclick = () => el("reader").close();

  load("reviewFile", "replyFile", text => {
    const reply = readReply(text);
    el("basis").textContent = "Edition " + reply.edition.slice(0, 8);
    el("reviewState").textContent = "";
    function draw() {
      const changes = preview(current(), reply);
      el("changes").replaceChildren(...changes.map((candidate, i) => {
        const { change, before, proposed, stale, decided, sentence, margins } = candidate;
        const item = document.createElement("article");
        const field = change.field === "title" ? "Slide title" : current().book.rows[change.row].name + " rent";
        if (decided) {
          item.append(node("strong", field + " · Closed. See revision history."));
          return item;
        }
        item.append(node("strong", field), node("p", before + " → " + proposed));
        item.append(node("p", sentence + " Margins in sheet order · " + margins.join(" / ")));
        if (stale) item.append(node("p", "Changed since approval. Keep the correction and issue a new copy."));
        for (const accept of [true, false]) {
          const action = node("button", accept ? "Accept" : "Refuse");
          action.id = (accept ? "accept" : "refuse") + i;
          action.disabled = stale && accept;
          action.className = accept ? "primary" : "";
          action.onclick = () => {
            try {
              const message = field + (accept ? " accepted." : " refused.");
              commit(decide(current(), reply, i, accept, "Reviewer"), message);
              el("reviewState").textContent = message;
              draw();
              (el("changes").querySelector("button:enabled") || el("closeReview")).focus();
            } catch (error) { el("reviewState").textContent = error.message; }
          };
          item.append(action);
        }
        return item;
      }));
    }
    draw();
    el("review").showModal();
  });
  el("closeReview").onclick = () => el("review").close();
}
