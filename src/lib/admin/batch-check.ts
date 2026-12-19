import type { RowError } from "@/types/admin";

export interface ErrorGroup {
  key: string;
  title: string;
  help: string;
  count: number;
  /** "Rows 112–135" or "Rows 401, 402, 980 and 6 more". */
  rows: string;
  /** The short word the sample table shows in its Check column ("Duplicate", "No expiry"). */
  check: string;
}

interface Kind {
  key: string;
  test: RegExp;
  title: string;
  help: string;
  check: string;
}

const KINDS: Kind[] = [
  { key: "unknown-reward", test: /unknown reward/i, title: "Reward not found", help: "The reward name in the file isn't one of this partner's rewards", check: "No reward" },
  { key: "duplicate", test: /duplicate|already/i, title: "Duplicate codes", help: "Already used in this file or an earlier upload", check: "Duplicate" },
  { key: "no-expiry", test: /missing.*expir|expir.*missing|no expir/i, title: "Missing expiry date", help: "Every voucher needs a date", check: "No expiry" },
  { key: "expires-soon", test: /within 7 days/i, title: "Expires within 7 days", help: "Vouchers need at least 7 days of validity left", check: "Expires soon" },
  { key: "expiry", test: /expir/i, title: "Expiry date can't be used", help: "Use a date in the future", check: "Bad expiry" },
  { key: "length", test: /8 to 12|short|too long|characters/i, title: "Code length", help: "Codes need 8 to 12 characters", check: "Bad code" },
];

const kindOf = (reason: string): Kind =>
  KINDS.find((k) => k.test.test(reason)) ?? { key: reason.toLowerCase(), test: /./, title: reason.charAt(0).toUpperCase() + reason.slice(1), help: "", check: "Rejected" };

/** Rows as ranges: [112,113,114,200] becomes "112–114, 200". */
export function rowRanges(rows: number[]): string[] {
  const sorted = [...new Set(rows)].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === (sorted[j] as number) + 1) j += 1;
    out.push(j > i ? `${sorted[i]}–${sorted[j]}` : String(sorted[i]));
    i = j + 1;
  }
  return out;
}

/** Rejected rows grouped by what is wrong with them, biggest group first (Figma 08 "What needs fixing"). */
export function groupErrors(errors: RowError[]): ErrorGroup[] {
  const groups = new Map<string, { kind: Kind; rows: number[] }>();
  for (const error of errors) {
    const kind = kindOf(error.reason);
    const entry = groups.get(kind.key) ?? { kind, rows: [] };
    entry.rows.push(error.row);
    groups.set(kind.key, entry);
  }
  return [...groups.values()]
    .map(({ kind, rows }) => {
      const parts = rowRanges(rows);
      const shown = parts.slice(0, 3);
      const more = rows.length - shown.reduce((n, part) => n + (part.includes("–") ? Number(part.split("–")[1]) - Number(part.split("–")[0]) + 1 : 1), 0);
      return {
        key: kind.key,
        title: kind.title,
        help: kind.help,
        check: kind.check,
        count: rows.length,
        rows: `Rows ${shown.join(", ")}${parts.length > 3 && more > 0 ? ` and ${more} more` : ""}`,
      };
    })
    .sort((a, b) => b.count - a.count);
}

export const checkWord = (reason: string): string => kindOf(reason).check;

const count = (n: number, noun: string) => `${n.toLocaleString("en-IN")} ${noun}${n === 1 ? "" : "s"}`;

/** The one sentence under the page title: a file is either all ready, partly ready, or has nothing to add (never "ready" and "0" at once). */
export function batchSummary(batch: { validRows: number; errorRows: number }, hasMissingReward: boolean): string {
  const { validRows, errorRows } = batch;
  if (errorRows === 0) return validRows === 0 ? "This file has no vouchers." : `${count(validRows, "voucher")} ${validRows === 1 ? "is" : "are"} ready.`;
  const fix = `${count(errorRows, "row")} ${errorRows === 1 ? "needs" : "need"} fixing`;
  if (validRows === 0) return `Nothing can be added yet. ${fix}.${hasMissingReward ? " Create the missing reward, then upload the file again." : ""}`;
  return `${count(validRows, "voucher")} ${validRows === 1 ? "is" : "are"} ready. ${fix} and will be skipped.`;
}

/** "6 months from today" for the Valid till figure. */
export function monthsFromNow(iso: string, now: Date): string {
  const to = new Date(iso);
  if (Number.isNaN(to.getTime())) return "";
  const months = (to.getFullYear() - now.getFullYear()) * 12 + (to.getMonth() - now.getMonth());
  if (months <= 0) return "less than a month from today";
  return `${months} month${months === 1 ? "" : "s"} from today`;
}

/** Rewards the file names that the partner does not have yet, from "unknown reward 'X' for this partner" row errors, with how many rows name each. */
export function unknownRewards(errors: RowError[]): { name: string; rows: number }[] {
  const counts = new Map<string, number>();
  for (const { reason } of errors) {
    const name = /unknown reward '(.+)'(?: for this partner)?$/i.exec(reason.trim())?.[1]?.trim();
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].map(([name, rows]) => ({ name, rows }));
}
