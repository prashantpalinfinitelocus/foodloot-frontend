/** Date inputs hold IST calendar days; the API wants instants. Start is 00:00 IST, end is 23:59:59 IST. */
export function istDateToStartIso(day: string): string {
  return day ? new Date(`${day}T00:00:00+05:30`).toISOString() : "";
}

export function istDateToEndIso(day: string): string {
  return day ? new Date(`${day}T23:59:59+05:30`).toISOString() : "";
}

export function isoToIstDate(iso: string | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}
