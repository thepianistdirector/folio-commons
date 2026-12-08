import { describe, expect, it } from "vitest";
import {
  PermissionError,
  StaleRevisionError,
  applyHumanOperation,
  createEmptyDocument,
  parseFormulaReferences,
  submitProposal,
  traceBackward,
  traceForward,
  type FolioDocument,
} from "../src/index.js";

function buildQuarterlyReportFixture(): FolioDocument {
  const doc = createEmptyDocument("doc-q4", "Q4 Financial Review");
  doc.sheets["revenue"] = {
    id: "revenue",
    name: "Revenue",
    cells: {
      B2: { coord: "B2", kind: "literal", raw: "1200", value: 1200 },
      B3: { coord: "B3", kind: "literal", raw: "800", value: 800 },
      B4: { coord: "B4", kind: "formula", raw: "=SUM(B2:B3)", value: 2000 },
    },
  };
  doc.memos["exec-memo"] = {
    id: "exec-memo",
    title: "Executive Summary",
    paragraphs: [
      {
        id: "p1",
        segments: [
          { kind: "text", text: "Total Q4 revenue reached " },
          { kind: "cell_ref", id: "ref-total", target: { sheetId: "revenue", coord: "B4" } },
          { kind: "text", text: " across all regions." },
        ],
      },
      {
        id: "p2",
        segments: [{ kind: "text", text: "Methodology remains unchanged." }],
      },
    ],
  };
  doc.slides["board-deck"] = {
    id: "board-deck",
    title: "Q4 Highlights",
    charts: [
      {
        id: "chart-rev",
        title: "Revenue Breakdown",
        chartType: "bar",
        series: [
          {
            id: "s-regions",
            label: "Regions",
            sourceCells: [
              { sheetId: "revenue", coord: "B2" },
              { sheetId: "revenue", coord: "B3" },
            ],
          },
          {
            id: "s-total",
            label: "Total",
            sourceCells: [{ sheetId: "revenue", coord: "B4" }],
          },
        ],
      },
    ],
    textBlocks: [
      {
        id: "tb1",
        segments: [
          { kind: "text", text: "Headline total: " },
          { kind: "cell_ref", id: "slide-ref-total", target: { sheetId: "revenue", coord: "B4" } },
        ],
      },
    ],
  };
  return doc;
}

describe("memo-sheet-slide provenance model (W1-T1)", () => {
  it("traces a single source cell forward to formula dependents, memo spans, and slide chart/text uses", () => {
    const doc = buildQuarterlyReportFixture();
    const trace = traceForward(doc, { sheetId: "revenue", coord: "B2" });

    expect(trace.source).toEqual({ sheetId: "revenue", coord: "B2" });
    expect(trace.dependentCells).toEqual([{ sheetId: "revenue", coord: "B4" }]);
    expect(trace.memoRefs).toEqual([
      {
        memoId: "exec-memo",
        paragraphId: "p1",
        segmentId: "ref-total",
        via: { sheetId: "revenue", coord: "B4" },
      },
    ]);
    expect(trace.slideChartSeries).toEqual([
      {
        slideId: "board-deck",
        chartId: "chart-rev",
        seriesId: "s-regions",
        via: { sheetId: "revenue", coord: "B2" },
      },
      {
        slideId: "board-deck",
        chartId: "chart-rev",
        seriesId: "s-total",
        via: { sheetId: "revenue", coord: "B4" },
      },
    ]);
    expect(trace.slideTextRefs).toEqual([
      {
        slideId: "board-deck",
        blockId: "tb1",
        segmentId: "slide-ref-total",
        via: { sheetId: "revenue", coord: "B4" },
      },
    ]);
    expect(trace.cycles).toEqual([]);
  });

  it("traces backward from memo and slide claims to root source cells", () => {
    const doc = buildQuarterlyReportFixture();
    const fromMemo = traceBackward(doc, {
      kind: "memo_ref",
      memoId: "exec-memo",
      paragraphId: "p1",
      segmentId: "ref-total",
    });

    expect(fromMemo.rootCells).toEqual([
      { sheetId: "revenue", coord: "B2" },
      { sheetId: "revenue", coord: "B3" },
    ]);
    expect(fromMemo.missingTargets).toEqual([]);
    expect(fromMemo.cycles).toEqual([]);

    const fromSlide = traceBackward(doc, {
      kind: "slide_chart_series",
      slideId: "board-deck",
      chartId: "chart-rev",
      seriesId: "s-total",
    });
    expect(fromSlide.rootCells).toEqual([
      { sheetId: "revenue", coord: "B2" },
      { sheetId: "revenue", coord: "B3" },
    ]);
  });

  it("reports stale/missing references and formula cycles explicitly without hanging", () => {
    const doc = buildQuarterlyReportFixture();
    doc.sheets["revenue"]!.cells["C1"] = { coord: "C1", kind: "formula", raw: "=C2+1", value: null };
    doc.sheets["revenue"]!.cells["C2"] = { coord: "C2", kind: "formula", raw: "=C1+1", value: null };
    doc.memos["exec-memo"]!.paragraphs.push({
      id: "p-stale",
      segments: [
        { kind: "cell_ref", id: "ref-broken", target: { sheetId: "revenue", coord: "Z99" } },
      ],
    });

    const cycleTrace = traceForward(doc, { sheetId: "revenue", coord: "C1" });
    expect(cycleTrace.cycles.length).toBeGreaterThan(0);

    const staleBack = traceBackward(doc, {
      kind: "memo_ref",
      memoId: "exec-memo",
      paragraphId: "p-stale",
      segmentId: "ref-broken",
    });
    expect(staleBack.missingTargets).toEqual([{ sheetId: "revenue", coord: "Z99" }]);
    expect(staleBack.rootCells).toEqual([]);
  });

  it("ignores function names like LOG10() and quoted strings when parsing formula references", () => {
    const { references, invalid } = parseFormulaReferences('=LOG10(B2) + IF(B3 > 0, "C9", Sheet2!D4)', "revenue");
    expect(references).toEqual([
      { sheetId: "revenue", start: "B2", end: "B2" },
      { sheetId: "revenue", start: "B3", end: "B3" },
      { sheetId: "Sheet2", start: "D4", end: "D4" },
    ]);
    expect(invalid).toEqual([]);
  });

  it("treats absolute and mixed references ($B$2, B$3, $C4:$C5) as dependencies", () => {
    const { references } = parseFormulaReferences("=$B$2*B$3+SUM($C4:$C5)+Sheet2!$D$4", "revenue");
    expect(references).toEqual([
      { sheetId: "revenue", start: "B2", end: "B2" },
      { sheetId: "revenue", start: "B3", end: "B3" },
      { sheetId: "revenue", start: "C4", end: "C5" },
      { sheetId: "Sheet2", start: "D4", end: "D4" },
    ]);
  });

  it("keeps subtraction apart from sheet prefixes and reads quoted sheet names", () => {
    const { references } = parseFormulaReferences("=A1-Sheet2!B2+'Q4 Plan'!C3*'It''s'!D4", "revenue");
    expect(references).toEqual([
      { sheetId: "revenue", start: "A1", end: "A1" },
      { sheetId: "Sheet2", start: "B2", end: "B2" },
      { sheetId: "Q4 Plan", start: "C3", end: "C3" },
      { sheetId: "It's", start: "D4", end: "D4" },
    ]);
  });

  it("does not let quotes inside a sheet name or a string literal hide references", () => {
    const { references } = parseFormulaReferences(`='Q4 "Actual"'!B2+IF(C1="It's",D1,0)`, "revenue");
    expect(references).toEqual([
      { sheetId: 'Q4 "Actual"', start: "B2", end: "B2" },
      { sheetId: "revenue", start: "C1", end: "C1" },
      { sheetId: "revenue", start: "D1", end: "D1" },
    ]);
  });

  it("traces backward through a densely populated 200,000-cell range", () => {
    const doc = createEmptyDocument("doc-dense", "Dense range");
    const cells: Record<string, { coord: string; kind: "literal" | "formula"; raw: string; value: number }> = {
      B1: { coord: "B1", kind: "formula", raw: "=SUM(A1:A200000)", value: 200_000 },
    };
    for (let r = 1; r <= 200_000; r++) {
      cells[`A${r}`] = { coord: `A${r}`, kind: "literal", raw: "1", value: 1 };
    }
    doc.sheets["dense"] = { id: "dense", name: "Dense", cells };
    const back = traceBackward(doc, { kind: "cell", ref: { sheetId: "dense", coord: "B1" } });
    expect(back.rootCells).toHaveLength(200_000);
    expect(back.rootCells[199_999]).toEqual({ sheetId: "dense", coord: "A200000" });
  });

  it("traces through ranges of any size without expanding them", () => {
    const doc = createEmptyDocument("doc-big", "Big range");
    doc.sheets["big"] = {
      id: "big",
      name: "Big",
      cells: {
        A1: { coord: "A1", kind: "literal", raw: "5", value: 5 },
        A15000: { coord: "A15000", kind: "literal", raw: "7", value: 7 },
        B1: { coord: "B1", kind: "formula", raw: "=SUM(A1:A1048576)", value: 12 },
      },
    };
    expect(traceForward(doc, { sheetId: "big", coord: "A15000" }).dependentCells).toEqual([
      { sheetId: "big", coord: "B1" },
    ]);
    const back = traceBackward(doc, { kind: "cell", ref: { sheetId: "big", coord: "B1" } });
    expect(back.rootCells).toEqual([
      { sheetId: "big", coord: "A1" },
      { sheetId: "big", coord: "A15000" },
    ]);
    expect(back.missingTargets).toEqual([]);
  });

  it("reports out-of-grid references and ranges on missing sheets instead of hanging or dropping them", () => {
    const doc = createEmptyDocument("doc-bad", "Bad refs");
    doc.sheets["s"] = {
      id: "s",
      name: "S",
      cells: {
        A1: {
          coord: "A1",
          kind: "formula",
          raw: "=SUM(A1:A9007199254740992)+B0+SUM(Gone!A1:A3)+SUM(Gone!B1:B1)+Gone!C1",
          value: null,
        },
      },
    };
    const back = traceBackward(doc, { kind: "cell", ref: { sheetId: "s", coord: "A1" } });
    expect(back.unresolvedReferences).toEqual([
      { owner: { sheetId: "s", coord: "A1" }, text: "A1:A9007199254740992", reason: "invalid_coordinate" },
      { owner: { sheetId: "s", coord: "A1" }, text: "B0", reason: "invalid_coordinate" },
      { owner: { sheetId: "s", coord: "A1" }, text: "Gone!A1:A3", reason: "missing_sheet" },
      { owner: { sheetId: "s", coord: "A1" }, text: "Gone!B1", reason: "missing_sheet" },
      { owner: { sheetId: "s", coord: "A1" }, text: "Gone!C1", reason: "missing_sheet" },
    ]);
    expect(back.rootCells).toEqual([]);
    expect(back.missingTargets).toEqual([]);
  });

  it("does not mistake inherited object members for sheets, memos or slides", () => {
    const doc = buildQuarterlyReportFixture();
    doc.sheets["revenue"]!.cells["D1"] = {
      coord: "D1",
      kind: "formula",
      raw: "=SUM(constructor!A1:A2)+constructor!B1+toString!C1",
      value: null,
    };
    const back = traceBackward(doc, { kind: "cell", ref: { sheetId: "revenue", coord: "D1" } });
    expect(back.unresolvedReferences.map((u) => [u.text, u.reason])).toEqual([
      ["constructor!A1:A2", "missing_sheet"],
      ["constructor!B1", "missing_sheet"],
      ["toString!C1", "missing_sheet"],
    ]);
    expect(traceBackward(doc, { kind: "cell", ref: { sheetId: "constructor", coord: "A1" } }).missingTargets).toEqual([
      { sheetId: "constructor", coord: "A1" },
    ]);
    expect(
      traceBackward(doc, { kind: "memo_ref", memoId: "constructor", paragraphId: "p1", segmentId: "x" }).rootCells,
    ).toEqual([]);
    expect(
      traceBackward(doc, { kind: "slide_chart_series", slideId: "__proto__", chartId: "c", seriesId: "s" }).rootCells,
    ).toEqual([]);
    expect(() =>
      applyHumanOperation(doc, {
        opId: "op-proto",
        actor: { id: "alice", role: "human" },
        baseRevision: doc.revision,
        kind: "set_cell",
        target: { sheetId: "constructor", coord: "A1" },
        nextKind: "literal",
        nextRaw: "1",
        nextValue: 1,
      }),
    ).toThrow(/Unknown sheet/);
  });

  it("walks a 20,000-cell dependency chain in both directions without overflowing the stack", () => {
    const doc = createEmptyDocument("doc-chain", "Chain");
    const cells: Record<string, { coord: string; kind: "literal" | "formula"; raw: string; value: number }> = {
      C1: { coord: "C1", kind: "literal", raw: "1", value: 1 },
    };
    for (let r = 2; r <= 20_000; r++) {
      cells[`C${r}`] = { coord: `C${r}`, kind: "formula", raw: `=C${r - 1}`, value: 1 };
    }
    doc.sheets["chain"] = { id: "chain", name: "Chain", cells };
    const fwd = traceForward(doc, { sheetId: "chain", coord: "C1" });
    expect(fwd.dependentCells).toHaveLength(19_999);
    expect(fwd.dependentCells.at(-1)).toEqual({ sheetId: "chain", coord: "C20000" });
    const back = traceBackward(doc, { kind: "cell", ref: { sheetId: "chain", coord: "C20000" } });
    expect(back.rootCells).toEqual([{ sheetId: "chain", coord: "C1" }]);
    expect(back.intermediateCells).toHaveLength(19_999);
  });
});

describe("proposed vs accepted document state isolation (W1-T1)", () => {
  it("stores agent change proposals separately without mutating accepted document state", () => {
    const doc = buildQuarterlyReportFixture();
    const beforeSnapshot = structuredClone(doc.sheets);

    const updated = submitProposal(doc, {
      proposalId: "prop-1",
      summary: "Update Q4 North America actuals",
      actor: { id: "agent-analyst", role: "agent" },
      baseRevision: doc.revision,
      operations: [
        {
          opId: "op-1",
          kind: "set_cell",
          target: { sheetId: "revenue", coord: "B2" },
          nextKind: "literal",
          nextRaw: "1350",
          nextValue: 1350,
        },
      ],
    });

    expect(updated.sheets).toEqual(beforeSnapshot);
    expect(updated.revision).toBe(doc.revision);
    expect(updated.proposals).toHaveLength(1);
    expect(updated.proposals[0]!.items[0]!.status).toBe("pending");
  });

  it("forbids agents from directly mutating accepted state while allowing human edits", () => {
    const doc = buildQuarterlyReportFixture();

    expect(() =>
      applyHumanOperation(doc, {
        opId: "op-illegal",
        actor: { id: "agent-analyst", role: "agent" },
        baseRevision: doc.revision,
        kind: "set_cell",
        target: { sheetId: "revenue", coord: "B2" },
        nextKind: "literal",
        nextRaw: "9999",
        nextValue: 9999,
      }),
    ).toThrow(PermissionError);

    expect(doc.sheets["revenue"]!.cells["B2"]!.value).toBe(1200);

    const afterHuman = applyHumanOperation(doc, {
      opId: "op-human-1",
      actor: { id: "alice", role: "human" },
      baseRevision: doc.revision,
      kind: "set_cell",
      target: { sheetId: "revenue", coord: "B2" },
      nextKind: "literal",
      nextRaw: "1300",
      nextValue: 1300,
    });

    expect(afterHuman.sheets["revenue"]!.cells["B2"]!.value).toBe(1300);
    expect(afterHuman.revision).toBe(doc.revision + 1);
    // Original doc remains immutable
    expect(doc.sheets["revenue"]!.cells["B2"]!.value).toBe(1200);
  });

  it("rejects a human edit made against a stale revision instead of silently overwriting", () => {
    const doc = buildQuarterlyReportFixture();
    const edit = (baseRevision: number, value: number) => ({
      opId: `op-${value}`,
      actor: { id: "alice", role: "human" as const },
      baseRevision,
      kind: "set_cell" as const,
      target: { sheetId: "revenue", coord: "B2" },
      nextKind: "literal" as const,
      nextRaw: String(value),
      nextValue: value,
    });

    const afterBob = applyHumanOperation(doc, edit(0, 1300));
    expect(() => applyHumanOperation(afterBob, edit(0, 1400))).toThrow(StaleRevisionError);
    expect(afterBob.sheets["revenue"]!.cells["B2"]!.value).toBe(1300);
  });

  it("rejects a second proposal that reuses an existing proposalId", () => {
    const doc = buildQuarterlyReportFixture();
    const input = {
      proposalId: "prop-dup",
      summary: "Retitle chart",
      actor: { id: "agent-analyst", role: "agent" as const },
      baseRevision: doc.revision,
      operations: [
        {
          opId: "op-1",
          kind: "update_slide_presentation" as const,
          slideId: "board-deck",
          chartId: "chart-rev",
          nextTitle: "Revenue by Region",
        },
      ],
    };
    const once = submitProposal(doc, input);
    expect(() => submitProposal(once, input)).toThrow(/already exists/);
    expect(once.proposals).toHaveLength(1);
  });
});
