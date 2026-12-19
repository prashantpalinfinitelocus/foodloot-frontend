const IST = "Asia/Kolkata";

export const formatNumber = (n: number): string => new Intl.NumberFormat("en-IN").format(n);

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "–";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: IST }).format(d);
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "–";
  const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: IST }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: IST }).format(d);
  return `${date}, ${time}`;
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: IST }).format(new Date(iso));
}

/** The IST calendar day of an instant as YYYY-MM-DD. */
export function istDay(iso: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

export function daysBetween(from: Date, toIso: string): number {
  return Math.ceil((Date.parse(toIso) - from.getTime()) / 86_400_000);
}

export const plural = (n: number, one: string, many = `${one}s`): string => `${formatNumber(n)} ${n === 1 ? one : many}`;
