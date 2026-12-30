import { addDays, type Day } from "./dates";

export const TYPES = ["Internship", "Graduate job", "Remote / part-time", "Networking"] as const;
export const STATUSES = ["To apply", "Applied", "Followed up", "Interview", "Offer", "Rejected"] as const;
export type Status = (typeof STATUSES)[number];

export type Application = {
  id: string; organisation: string; country: string; type: string; status: Status;
  sent_on: Day | null; follow_up_on: Day | null; link: string; notes: string;
  created_at: string; updated_at?: string;
};

/** The Monday of the week that `day` is in. */
export function weekStart(day: Day): Day {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

export const followUpDue = (a: Application, today: Day) =>
  a.follow_up_on !== null && a.follow_up_on <= today && a.status !== "Offer" && a.status !== "Rejected";

export function careerSummary(rows: Application[], today: Day) {
  const monday = weekStart(today);
  return {
    sentThisWeek: rows.filter((a) => a.status !== "To apply" && a.sent_on && a.sent_on >= monday && a.sent_on <= today).length,
    hosts: rows.filter((a) => a.type === "Internship").length,
    followUpsDue: rows.filter((a) => followUpDue(a, today)).length,
  };
}

/** Changing "To apply" to anything else fills in today as the date sent, if it is empty. */
export function withStatus<T extends { status: Status; sent_on: Day | null }>(row: T, status: Status, today: Day): T {
  return { ...row, status, sent_on: status !== "To apply" && !row.sent_on ? today : row.sent_on };
}

/** A safe address for the "contact or link" box, or null if it is just words. */
export function linkFor(text: string): string | null {
  const value = text.trim();
  if (/^https?:\/\/\S+$/i.test(value)) return value;
  if (/^[^\s@/:]+@[^\s@/:]+\.[a-z]{2,}$/i.test(value)) return `mailto:${value}`;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(value)) return `https://${value}`;
  return null;
}
