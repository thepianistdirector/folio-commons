import { readFileSync } from "node:fs";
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
    return sheet && own(sheet.cells, ref.coord);
  };
  const operation = op => {
    if (op.kind === "set_cell") return resolves(op.target);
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
    return blocks.some(b => b.segments.some(s => s.kind === "cell_ref" && !resolves(s.target)));
  }
  for (const memo of Object.values(doc.memos)) if (checkBlocks(memo.paragraphs)) return "/memos/" + memo.id;
  for (const slide of Object.values(doc.slides)) {
    if (!unique(slide.charts.map(c => c.id)) || checkBlocks(slide.textBlocks)) return "/slides/" + slide.id;
    for (const chart of slide.charts) {
      if (chart.series.some(s => s.sourceCells.some(ref => !resolves(ref)))) return "/slides/" + slide.id + "/" + chart.id;
    }
  }
  for (const proposal of doc.proposals) {
    if (!unique(proposal.items.map(i => i.operation.opId))) return "/proposals/" + proposal.proposalId;
    if (proposal.items.some(item => !operation(item.operation))) return "/proposals/" + proposal.proposalId;
  }
  for (const change of doc.history ?? []) if (!operation(change.operation)) return "/history/" + change.revision;
  for (const d of doc.decisions ?? []) {
    const proposal = doc.proposals.find(p => p.proposalId === d.proposalId);
    if (!proposal?.items.some(i => i.operation.opId === d.opId && i.status === d.status &&
        i.reviewedBy === d.reviewedBy)) return "/decisions/" + d.opId;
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
for (const path of process.argv.slice(2)) {
  const result = validate(read(path));
  console.log(path, result);
  if (result !== "valid") process.exitCode = 1;
}
