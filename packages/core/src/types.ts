export type CellErrorCode = "#CYCLE!" | "#REF!" | "#UNSUPPORTED!" | "#DIV/0!" | "#PARSE!";

export type CellValue = number | string | boolean | null;

export interface CellRef {
  sheetId: string;
  coord: string;
}

export interface Cell {
  coord: string;
  kind: "literal" | "formula";
  raw: string;
  value: CellValue;
  error?: CellErrorCode;
}

export interface Sheet {
  id: string;
  name: string;
  cells: Record<string, Cell>;
}

export type MemoSegment =
  | { kind: "text"; text: string; id?: string }
  | { kind: "cell_ref"; id: string; target: CellRef; format?: string };

export interface MemoParagraph {
  id: string;
  segments: MemoSegment[];
}

export interface Memo {
  id: string;
  title: string;
  paragraphs: MemoParagraph[];
}

export interface SlideChartSeries {
  id: string;
  label: string;
  sourceCells: CellRef[];
}

export interface SlideChart {
  id: string;
  title: string;
  chartType: "bar" | "line" | "pie";
  series: SlideChartSeries[];
}

export interface SlideTextBlock {
  id: string;
  segments: MemoSegment[];
}

export interface Slide {
  id: string;
  title: string;
  charts: SlideChart[];
  textBlocks: SlideTextBlock[];
}

export type ActorRole = "human" | "agent";

export interface Actor {
  id: string;
  role: ActorRole;
}

export interface SetCellOpPayload {
  opId: string;
  kind: "set_cell";
  target: CellRef;
  nextKind: "literal" | "formula";
  nextRaw: string;
  nextValue: CellValue;
}

export interface UpdateSlidePresentationOpPayload {
  opId: string;
  kind: "update_slide_presentation";
  slideId: string;
  chartId: string;
  nextTitle?: string;
  nextChartType?: "bar" | "line" | "pie";
}

export interface UpdateMemoTextOpPayload {
  opId: string;
  kind: "update_memo_text";
  memoId: string;
  paragraphId: string;
  segmentId: string;
  nextText: string;
}

export type OperationPayload = SetCellOpPayload | UpdateSlidePresentationOpPayload | UpdateMemoTextOpPayload;

export type TypedOperation = OperationPayload & {
  actor: Actor;
  baseRevision: number;
};

export type ProposalItemStatus = "pending" | "accepted" | "rejected";

export interface ProposalItem {
  operation: OperationPayload;
  status: ProposalItemStatus;
  reviewedBy?: string;
}

export interface ChangeProposal {
  proposalId: string;
  summary: string;
  actor: Actor;
  baseRevision: number;
  items: ProposalItem[];
}

export interface FolioDocument {
  schemaVersion: "1.0";
  id: string;
  title: string;
  license: string;
  revision: number;
  sheets: Record<string, Sheet>;
  memos: Record<string, Memo>;
  slides: Record<string, Slide>;
  proposals: ChangeProposal[];
}

export interface ForwardMemoRef {
  memoId: string;
  paragraphId: string;
  segmentId: string;
  via: CellRef;
}

export interface ForwardSlideChartRef {
  slideId: string;
  chartId: string;
  seriesId: string;
  via: CellRef;
}

export interface ForwardSlideTextRef {
  slideId: string;
  blockId: string;
  segmentId: string;
  via: CellRef;
}

export interface ForwardTrace {
  source: CellRef;
  dependentCells: CellRef[];
  memoRefs: ForwardMemoRef[];
  slideChartSeries: ForwardSlideChartRef[];
  slideTextRefs: ForwardSlideTextRef[];
  cycles: CellRef[][];
}

export type BackwardTarget =
  | { kind: "cell"; ref: CellRef }
  | { kind: "memo_ref"; memoId: string; paragraphId: string; segmentId: string }
  | { kind: "slide_chart_series"; slideId: string; chartId: string; seriesId: string }
  | { kind: "slide_text_ref"; slideId: string; blockId: string; segmentId: string };

/** A reference parsed from a formula; `start === end` for a single cell. Coordinates are uppercase without `$`. */
export interface FormulaReference {
  sheetId: string;
  start: string;
  end: string;
}

export interface UnresolvedReference {
  owner: CellRef;
  text: string;
  reason: "invalid_coordinate" | "missing_sheet";
}

export interface BackwardTrace {
  target: BackwardTarget;
  rootCells: CellRef[];
  intermediateCells: CellRef[];
  missingTargets: CellRef[];
  unresolvedReferences: UnresolvedReference[];
  cycles: CellRef[][];
}

export function createEmptyDocument(id: string, title: string): FolioDocument {
  return {
    schemaVersion: "1.0",
    id,
    title,
    license: "AGPL-3.0",
    revision: 0,
    sheets: {},
    memos: {},
    slides: {},
    proposals: [],
  };
}
