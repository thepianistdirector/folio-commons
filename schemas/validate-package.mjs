import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import assert from "node:assert/strict";

const read = file => JSON.parse(readFileSync(file, "utf8"));
const schema = read(new URL("folio-package.v1.schema.json", import.meta.url));

// Only the vocabulary used by this local schema. Never resolve remote schemas.
function shape(value, rule, path) {
  if (rule.$ref) return shape(value, schema.$defs[rule.$ref.split("/").pop()], path);
  if (rule.oneOf) {
    const matches = rule.oneOf.filter(option => !shape(value, option, path));
    return matches.length === 1 ? null : path;
  }
  if (rule.enum && !rule.enum.includes(value)) return path;
  if (Object.hasOwn(rule, "const") && rule.const !== value) return path;
  switch (rule.type) {
    case "integer": return Number.isSafeInteger(value) && value >= rule.minimum ? null : path;
    case "number": return Number.isFinite(value) ? null : path;
    case "boolean": return typeof value === "boolean" ? null : path;
    case "null": return value === null ? null : path;
    case "string":
      if (typeof value !== "string" || value.length < (rule.minLength ?? 0)) return path;
      return rule.pattern && !new RegExp(rule.pattern).test(value) ? path : null;
    case "array":
      if (!Array.isArray(value) || value.length < rule.minItems) return path;
      for (const [index, child] of value.entries()) {
        const error = shape(child, rule.items, path + "/" + index);
        if (error) return error;
      }
      break;
    case "object":
      if (!value || typeof value !== "object" || Array.isArray(value)) return path;
      for (const key of rule.required ?? []) if (!Object.hasOwn(value, key)) return path + "/" + key;
      for (const [key, child] of Object.entries(value)) {
        const field = Object.hasOwn(rule.properties ?? {}, key) ? rule.properties[key] : rule.additionalProperties;
        if (!field) return path + "/" + key;
        const error = shape(child, field, path + "/" + key);
        if (error) return error;
      }
  }
  return null;
}

function integrity(doc) {
  const unique = ids => new Set(ids).size === ids.length;
  if (!unique(doc.proposals.map(p => p.proposalId))) return "/proposals";
  const own = (map, key) => Object.hasOwn(map, key) && map[key];
  const resolves = ref => {
    const sheet = own(doc.sheets, ref.sheetId);
    return sheet && own(sheet.cells, ref.coord.toUpperCase());
  };
  const operation = op => {
    if (op.kind === "set_cell") return own(doc.sheets, op.target.sheetId) && inGrid(op.target.coord.toUpperCase());
    if (op.kind === "update_slide_presentation") {
      return own(doc.slides, op.slideId)?.charts?.some(c => c.id === op.chartId);
    }
    const paragraphs = own(doc.memos, op.memoId)?.paragraphs?.filter(p => p.id === op.paragraphId);
    if (paragraphs?.length !== 1) return false;
    const matches = paragraphs[0].segments.filter(s => s.id === op.segmentId);
    return matches.length === 1 && matches[0].kind === "text";
  };
  const inGrid = coord => {
    const [, col, row] = /^([A-Z]{1,3})([1-9][0-9]{0,6})$/.exec(coord) ?? [];
    return col && Number(row) <= 1048576 && (col.length < 3 || col <= "XFD");
  };
  for (const [name, range] of Object.entries(doc.names ?? {})) {
    if (!own(doc.sheets, range.sheetId) || !inGrid(range.start) || !inGrid(range.end)) return "/names/" + name;
  }
  for (const group of [doc.sheets, doc.memos, doc.slides]) {
    for (const [key, node] of Object.entries(group)) if (key !== node.id) return key;
  }
  for (const sheet of Object.values(doc.sheets)) {
    for (const [key, cell] of Object.entries(sheet.cells)) {
      if (key !== cell.coord || !inGrid(key)) return sheet.id + "!" + key;
    }
  }
  function checkBlocks(blocks) {
    return !unique(blocks.map(b => b.id)) || blocks.some(b =>
      !unique(b.segments.filter(s => s.id !== undefined).map(s => s.id)) ||
      b.segments.some(s => s.kind === "cell_ref" && !resolves(s.target)));
  }
  for (const memo of Object.values(doc.memos)) if (checkBlocks(memo.paragraphs)) return "/memos/" + memo.id;
  for (const slide of Object.values(doc.slides)) {
    if (!unique(slide.charts.map(c => c.id)) || checkBlocks(slide.textBlocks)) return "/slides/" + slide.id;
    for (const chart of slide.charts) {
      if (!unique(chart.series.map(s => s.id)) || chart.series.some(s => s.sourceCells.some(ref => !resolves(ref)))) return "/slides/" + slide.id + "/" + chart.id;
    }
  }
  for (const proposal of doc.proposals) {
    if (proposal.baseRevision > doc.revision || !unique(proposal.items.map(i => i.operation.opId))) {
      return "/proposals/" + proposal.proposalId;
    }
    for (const item of proposal.items) {
      const decided = ["accepted", "rejected"].includes(item.status);
      if (!operation(item.operation) || decided !== !!item.reviewedBy ||
          (item.status === "conflicted") !== !!item.conflict) return "/proposals/" + proposal.proposalId;
    }
  }
  let last = -1;
  for (const change of doc.history ?? []) {
    if (change.revision <= last || change.revision > doc.revision || !operation(change.operation) ||
        (change.inverse && !operation(change.inverse))) return "/history/" + change.revision;
    last = change.revision;
  }
  const seen = new Set();
  last = -1;
  for (const d of doc.decisions ?? []) {
    const proposal = doc.proposals.find(p => p.proposalId === d.proposalId);
    // The earlier clinic export identifies the same item by its unique operation ID.
    const index = d.itemIndex ?? proposal?.items.findIndex(i => i.operation.opId === d.opId);
    const item = proposal?.items[index];
    if (!item || seen.has(item) || d.revision < last || d.revision < proposal.baseRevision ||
        (item.status === "accepted" && d.revision === proposal.baseRevision) ||
        d.revision > doc.revision || item.status !== (d.decision ?? d.status) || item.reviewedBy !== (d.reviewer ?? d.reviewedBy)) {
      return "/decisions/" + d.proposalId + "/" + index;
    }
    if (doc.history && item.status === "accepted") {
      const change = doc.history.find(h => h.revision === d.revision);
      if (change?.actor.role !== "human" || change.actor.id !== item.reviewedBy ||
          !isDeepStrictEqual(change.operation, item.operation)) return "/decisions/" + d.proposalId + "/" + index;
    }
    seen.add(item);
    last = d.revision;
  }
  if (doc.history || doc.decisions) {
    for (const p of doc.proposals) for (const [i, item] of p.items.entries()) {
      if (item.reviewedBy && !seen.has(item)) return "/decisions/" + p.proposalId + "/" + i;
    }
  }
  return null;
}

function validate(doc) {
  const error = shape(doc, schema, "$");
  if (error) return "schema " + error;
  const missing = integrity(doc);
  return missing === null ? "valid" : "reference " + missing;
}

const sample = name => read(new URL("../fixtures/packages/" + name + ".folio.json", import.meta.url));
for (const [name, expected] of [
  ["valid", "valid"], ["missing-version", "schema $/schemaVersion"], ["broken-reference", "reference /memos/note"],
]) {
  const result = validate(sample(name));
  assert.equal(result, expected);
  console.log(name, result);
}
const reviewed = sample("reviewed");
assert.equal(validate(reviewed), "valid");
assert.deepEqual(JSON.parse(JSON.stringify(reviewed)), reviewed);
assert.equal(validate(sample("duplicate-link")), "reference /memos/note");
const legacy = structuredClone(reviewed);
delete legacy.history;
assert.equal(validate(legacy), "valid");
delete legacy.decisions;
assert.equal(validate(legacy), "valid");
for (const corrupt of [
  d => d.decisions.shift(),
  d => d.decisions.pop(),
  d => { d.decisions = []; d.history[1].actor.id = "Nora"; },
  d => delete d.decisions,
  d => d.proposals[0].baseRevision = 2,
  d => d.decisions[0].revision = 1,
  d => d.history[1].actor.id = "Nora",
  d => d.history[1].actor.role = "agent",
  d => d.history[1].operation.nextTitle = "Different title",
  d => d.history = [],
  d => d.history[0].revision = 99,
  d => d.history.reverse(),
  d => d.decisions.push(d.decisions[1]),
  d => d.decisions[0].revision = 99,
  d => d.slides.board.charts[0].series.push(d.slides.board.charts[0].series[0]),
  d => d.memos.note.paragraphs.push(d.memos.note.paragraphs[0]),
  d => d.slides.board.textBlocks = [d.memos.note.paragraphs[0], d.memos.note.paragraphs[0]],
]) {
  const invalid = structuredClone(reviewed);
  corrupt(invalid);
  assert.match(validate(invalid), /^reference /);
}
const fill = sample("valid");
fill.proposals[0].items[0].operation = { ...fill.history[0].operation, target: { sheetId: "rounds", coord: "b5" } };
fill.memos.note.paragraphs[0].segments[1].target.coord = "b2";
assert.equal(validate(fill), "valid");
fill.proposals[0].items[0].operation.target.coord = "XFE1";
assert.match(validate(fill), /^reference /);

for (const path of process.argv.slice(2)) {
  const result = validate(read(path));
  console.log(path, result);
  if (result !== "valid") process.exitCode = 1;
}
