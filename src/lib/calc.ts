import { addDays, BOARD_START, daysBetween, type Day } from "./dates";

export type Tick = { habit_id: string; day: Day };
export type PlannedMonth = { month: Day; planned_in_cents: number; planned_out_cents: number };

/** Essentials ticked on one day. Bonus habits are never part of this. */
export function essentialsDone(essentialIds: string[], ticked: ReadonlySet<string>): number {
  return essentialIds.filter((id) => ticked.has(id)).length;
}

/** A stretch of days on which a habit was one of my essentials. No last day means it still is. */
export type EssentialPeriod = { habit_id: string; from_day: Day; until_day: Day | null };

export const wasEssential = (periods: EssentialPeriod[], habitId: string, day: Day) =>
  periods.some((p) => p.habit_id === habitId && p.from_day <= day && (p.until_day === null || p.until_day >= day));

/**
 * Essentials kept, out of those possible, between two dates.
 * Finished days count in full. Today counts only what is already ticked, so an
 * unfinished day never lowers the score. Each day is judged by the essentials I had then.
 */
export function countEssentials(ticks: Tick[], periods: EssentialPeriod[], from: Day, to: Day, today: Day) {
  const start = from < BOARD_START ? BOARD_START : from;
  const end = to > today ? today : to;
  const counted = ticks.filter((t) => t.day >= start && t.day <= end && wasEssential(periods, t.habit_id, t.day));

  let possible = counted.filter((t) => t.day === today).length;
  const lastFinished = end === today ? addDays(today, -1) : end;
  for (const p of periods) {
    const first = p.from_day > start ? p.from_day : start;
    const last = p.until_day && p.until_day < lastFinished ? p.until_day : lastFinished;
    possible += Math.max(0, daysBetween(first, last) + 1);
  }
  return { kept: counted.length, possible };
}

/** Share of essentials kept, from 0 to 1, or null if there is nothing to count yet. */
export function essentialsKept(...args: Parameters<typeof countEssentials>): number | null {
  const { kept, possible } = countEssentials(...args);
  return possible === 0 ? null : kept / possible;
}

/** Planned balance at the end of each month, in cents. */
export function plannedBalances(startingCents: number, months: PlannedMonth[]) {
  let balance = startingCents;
  return [...months]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => {
      balance += m.planned_in_cents - m.planned_out_cents;
      return { month: m.month, balance_cents: balance };
    });
}

export function stillToGo(targetCents: number, savedCents: number): number {
  return Math.max(0, targetCents - savedCents);
}

export function formatEuros(cents: number): string {
  return new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(cents / 100);
}
