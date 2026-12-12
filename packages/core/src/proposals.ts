import type {
  Actor,
  ChangeProposal,
  FolioDocument,
  OperationPayload,
  TypedOperation,
} from "./types.js";
import { getOwn } from "./provenance.js";

export class PermissionError extends Error {
  readonly code: "AGENT_DIRECT_MUTATION_FORBIDDEN";

  constructor(actor: Actor, message?: string) {
    super(
      message ??
        `Actor "${actor.id}" (role: ${actor.role}) cannot mutate accepted document state directly; submit a ChangeProposal instead.`,
    );
    this.name = "PermissionError";
    this.code = "AGENT_DIRECT_MUTATION_FORBIDDEN";
  }
}

export class MemoTextTargetError extends Error {
  readonly code = "INVALID_MEMO_TEXT_TARGET";

  constructor() {
    super("Choose a single text segment with a unique ID in this paragraph.");
    this.name = "MemoTextTargetError";
  }
}

export class StaleRevisionError extends Error {
  readonly code: "STALE_BASE_REVISION";

  constructor(
    readonly baseRevision: number,
    readonly currentRevision: number,
  ) {
    super(
      `Operation was made against revision ${baseRevision} but the document is at revision ${currentRevision}; rebase it before applying.`,
    );
    this.name = "StaleRevisionError";
    this.code = "STALE_BASE_REVISION";
  }
}

export interface SubmitProposalInput {
  proposalId: string;
  summary: string;
  actor: Actor;
  baseRevision: number;
  operations: OperationPayload[];
}

/**
 * Queues a typed ChangeProposal without modifying accepted sheets, memos, slides, or revision.
 */
export function submitProposal(doc: FolioDocument, input: SubmitProposalInput): FolioDocument {
  if (input.operations.length === 0) {
    throw new Error("ChangeProposal must contain at least one typed operation");
  }
  if (doc.proposals.some((p) => p.proposalId === input.proposalId)) {
    throw new Error(`ChangeProposal "${input.proposalId}" already exists`);
  }
  const next = structuredClone(doc);
  const proposal: ChangeProposal = {
    proposalId: input.proposalId,
    summary: input.summary,
    actor: { ...input.actor },
    baseRevision: input.baseRevision,
    items: input.operations.map((op) => ({
      operation: structuredClone(op),
      status: "pending",
    })),
  };
  next.proposals.push(proposal);
  return next;
}

/**
 * Applies a single typed operation directly to accepted state.
 * Enforces the permission boundary: actors with role "agent" are rejected.
 */
export function applyHumanOperation(doc: FolioDocument, op: TypedOperation): FolioDocument {
  if (op.actor.role !== "human") {
    throw new PermissionError(op.actor);
  }
  if (op.baseRevision !== doc.revision) {
    throw new StaleRevisionError(op.baseRevision, doc.revision);
  }

  const next = structuredClone(doc);

  if (op.kind === "set_cell") {
    const sheet = getOwn(next.sheets, op.target.sheetId);
    if (!sheet) {
      throw new Error(`Unknown sheet "${op.target.sheetId}"`);
    }
    const coord = op.target.coord.toUpperCase();
    sheet.cells[coord] = {
      coord,
      kind: op.nextKind,
      raw: op.nextRaw,
      value: op.nextValue,
    };
  } else if (op.kind === "update_memo_text") {
    const memo = getOwn(next.memos, op.memoId);
    const paragraphs = memo?.paragraphs.filter(p => p.id === op.paragraphId);
    if (!memo || paragraphs?.length !== 1 || !op.segmentId) throw new MemoTextTargetError();
    const matches = paragraphs[0]!.segments.filter(s => s.id === op.segmentId);
    const segment = matches[0];
    if (matches.length !== 1 || segment?.kind !== "text") throw new MemoTextTargetError();
    if (typeof op.nextText !== "string") throw new MemoTextTargetError();
    const paragraph = paragraphs[0]!;
    const segments = paragraph.segments.map(s => s === segment ? { ...segment, text: op.nextText } : s);
    next.memos[op.memoId] = {
      ...memo, paragraphs: memo.paragraphs.map(p => p === paragraph ? { ...paragraph, segments } : p),
    };
  } else if (op.kind === "update_slide_presentation") {
    const slide = getOwn(next.slides, op.slideId);
    const chart = slide?.charts.find((c) => c.id === op.chartId);
    if (!chart) {
      throw new Error(`Unknown chart "${op.chartId}" on slide "${op.slideId}"`);
    }
    if (op.nextTitle !== undefined) chart.title = op.nextTitle;
    if (op.nextChartType !== undefined) chart.chartType = op.nextChartType;
  }

  next.revision += 1;
  return next;
}
