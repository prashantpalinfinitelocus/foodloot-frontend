import { siteConfig } from "@/config/site";

const numberFormat = new Intl.NumberFormat(siteConfig.numberLocale);

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function formatRupees(value: number): string {
  return `₹${formatNumber(value)}`;
}

export function formatMobile(digits: string): string {
  const clean = digits.replace(/\D/g, "").slice(0, 10);
  return clean.length > 5 ? `${clean.slice(0, 5)} ${clean.slice(5)}` : clean;
}

export function maskMobile(digits: string): string {
  if (digits.length < 10) return digits;
  return `${siteConfig.dialCode} ${digits.slice(0, 2)}••• ••${digits.slice(7)}`;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = String(Math.floor(safe / 60)).padStart(2, "0");
  const seconds = String(safe % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

/** "2 hours", "1 hour 58 minutes", "45 minutes", "30 seconds": long waits read better in words than as mm:ss. */
export function formatWait(totalSeconds: number): string {
  const seconds = Math.max(1, Math.ceil(totalSeconds));
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const minutes = Math.ceil(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  if (hours === 0) return plural(minutes, "minute");
  return rest === 0 ? plural(hours, "hour") : `${plural(hours, "hour")} ${plural(rest, "minute")}`;
}

const TIME_ZONE = "Asia/Kolkata";

const dayKeyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const dayMonthFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "short",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
});

export function dayKey(date: Date | string): string {
  return dayKeyFormat.format(new Date(date));
}

export function dayLabel(date: Date | string, now: Date = new Date()): string {
  const key = dayKey(date);
  if (key === dayKey(now)) return "TODAY";
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (key === dayKey(yesterday)) return "YESTERDAY";
  return dayMonthFormat.format(new Date(date)).toUpperCase();
}

export function formatTime(date: Date | string): string {
  return timeFormat.format(new Date(date));
}

export function formatShortDate(date: string): string {
  const value = new Date(date.length === 10 ? `${date}T00:00:00+05:30` : date);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "2-digit",
  }).formatToParts(value);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("day")} ${get("month")} '${get("year")}`;
}

/** Free text typed in the admin ("Rs 249 before taxes", "Rs. 399", "INR 100") shown with the rupee sign. */
export function withRupeeSign(text: string): string {
  return text.replace(/\b(?:Rs\.?|INR)\s*(?=\d)/gi, "₹");
}

/** "31 Dec 2027": the full date, in IST, as the validity line on the wallet reads. */
export function formatFullDate(date: string): string {
  const value = new Date(date.length === 10 ? `${date}T00:00:00+05:30` : date);
  if (Number.isNaN(value.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(value);
}
