export interface FilePeek {
  rows?: number;
  columns?: number;
  /** How many different rewards the file's reward column names (undefined when it has no such column). */
  rewards?: number;
}

const REWARD_COLUMN = /^(reward|reward[ _]?name|offer|offer[ _]?text)$/i;

/** Splits one CSV line on commas outside double quotes. */
function csvCells(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) {
      cells.push(current);
      current = "";
    } else current += char;
  }
  cells.push(current);
  return cells;
}

/** Row and column counts of a CSV or JSON voucher file text, for the chip under the drop zone (Excel files are not read in the browser). */
export function peekVoucherText(name: string, text: string): FilePeek {
  if (/\.json$/i.test(name)) {
    try {
      const data: unknown = JSON.parse(text);
      const list = Array.isArray(data) ? data : Array.isArray((data as { vouchers?: unknown })?.vouchers) ? (data as { vouchers: unknown[] }).vouchers : undefined;
      if (!list) return {};
      const first = list[0];
      const key = first && typeof first === "object" ? Object.keys(first).find((k) => REWARD_COLUMN.test(k)) : undefined;
      const names = key ? new Set(list.map((row) => String((row as Record<string, unknown>)[key] ?? "").trim()).filter(Boolean)) : undefined;
      return { rows: list.length, columns: first && typeof first === "object" ? Object.keys(first).length : undefined, rewards: names?.size };
    } catch {
      return {};
    }
  }
  if (/\.csv$/i.test(name)) {
    const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
    if (lines.length === 0) return {};
    const header = csvCells(lines[0] ?? "");
    const at = header.findIndex((h) => REWARD_COLUMN.test(h.trim()));
    const names = at >= 0 ? new Set(lines.slice(1).map((line) => (csvCells(line)[at] ?? "").trim()).filter(Boolean)) : undefined;
    return { rows: Math.max(0, lines.length - 1), columns: header.length, rewards: names?.size };
  }
  return {};
}

const TEMPLATE_VALID_DAYS = 180;

/**
 * The template the "Download template" button hands out: just code and expiry, which the reward chosen on the upload form
 * completes, so the file passes the check as it is. Its example expiry is about six months out, well past the 7-day minimum.
 */
export function voucherTemplateCsv(now: Date = new Date()): string {
  const expiry = new Date(now.getTime() + TEMPLATE_VALID_DAYS * 86_400_000).toISOString().slice(0, 10);
  return `code,expiry\nFLSAMPLE01,${expiry}\nFLSAMPLE02,${expiry}\n`;
}
