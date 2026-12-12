import { cellKey, getOwn, normalizeRef } from "../provenance.js";
import type { FolioDocument } from "../types.js";
import { formatValue } from "./format.js";

function escapeHtml(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

export interface FormatWarning {
  paragraphId: string;
  segmentId: string;
  source: string;
  format: string;
}

/** Render the supplied snapshot. This does not refresh cached formula results. */
export function renderMemo(doc: FolioDocument, memoId: string) {
  const memo = getOwn(doc.memos, memoId);
  if (!memo) throw new Error(`Unknown memo "${memoId}"`);
  const warnings: FormatWarning[] = [];
  const paragraphs = memo.paragraphs.map(({ id, segments }) => {
    let text = "";
    let html = "";
    for (const segment of segments) {
      if (segment.kind === "text") {
        text += segment.text;
        html += escapeHtml(segment.text);
        continue;
      }

      const ref = normalizeRef(segment.target);
      const source = cellKey(ref);
      const sheet = getOwn(doc.sheets, ref.sheetId);
      const cell = sheet && getOwn(sheet.cells, ref.coord);
      const error = cell ? cell.error : "#REF!";
      const result = formatValue(error ?? cell?.value ?? null, segment.format);
      const marker = error ? ' class="error"' : "";
      text += result.text;
      html += `<span data-segment-id="${escapeHtml(segment.id)}" data-source="${escapeHtml(source)}"${marker}>${escapeHtml(result.text)}</span>`;
      if (result.warning && segment.format) {
        warnings.push({ paragraphId: id, segmentId: segment.id, source, format: segment.format });
        text += " [unsupported format]";
        html += ' <small class="warning">[unsupported format]</small>';
      }
    }
    return { id, text, html: `<p>${html}</p>` };
  });
  return {
    paragraphs, warnings,
    text: paragraphs.map(p => p.text).join("\n"),
    html: paragraphs.map(p => p.html).join("\n"),
  };
}
