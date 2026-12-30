/** A plain calendar date, "2027-01-31". It has no time or timezone, so it can never shift. */
export type Day = string;

export const BOARD_START: Day = "2027-01-01";
export const BOARD_END: Day = "2027-12-31";

/** Today's calendar date in the given timezone. */
export function todayIn(timezone: string, now: Date = new Date()): Day {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

// UTC is used only as a neutral calculator here; no local time is involved.
const toUtc = (day: Day) => new Date(`${day}T00:00:00Z`);

export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toUtc(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function addDays(day: Day, count: number): Day {
  const date = toUtc(day);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to`; negative if `to` is earlier. */
export function daysBetween(from: Day, to: Day): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);
}

export function monthStart(day: Day): Day {
  return `${day.slice(0, 7)}-01`;
}

export function formatDay(day: Day, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(toUtc(day));
}
