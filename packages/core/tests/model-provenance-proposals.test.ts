import { describe, expect, it } from "vitest";
import {
  PermissionError,
  StaleRevisionError,
  applyHumanOperation,
  createEmptyDocument,
  extractFormulaReferences,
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

  it("ignores function names like LOG10() and quoted strings when extracting formula references", () => {
    const refs = extractFormulaReferences('=LOG10(B2) + IF(B3 > 0, "C9", Sheet2!D4)', "revenue");
    expect(refs).toEqual([
      { sheetId: "revenue", coord: "B2" },
      { sheetId: "revenue", coord: "B3" },
      { sheetId: "Sheet2", coord: "D4" },
    ]);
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
