import { BOARD_START, daysBetween, type Day } from "./dates";

export type Tick = { habit_id: string; day: Day };
export type PlannedMonth = { month: Day; planned_in_cents: number; planned_out_cents: number };

/** Essentials ticked on one day. Bonus habits are never part of this. */
export function essentialsDone(essentialIds: string[], ticked: ReadonlySet<string>): number {
  return essentialIds.filter((id) => ticked.has(id)).length;
}

/**
 * Share of essentials kept between two dates, from 0 to 1, or null if there is nothing to count.
 * Finished days count in full. Today counts only what is already ticked, so an
 * unfinished day never lowers the score.
 */
export function essentialsKept(
  ticks: Tick[],
  essentialIds: string[],
  from: Day,
  to: Day,
  today: Day,
): number | null {
  const start = from < BOARD_START ? BOARD_START : from;
  const end = to > today ? today : to;
  if (end < start || essentialIds.length === 0) return null;

  const ids = new Set(essentialIds);
  const counted = ticks.filter((t) => ids.has(t.habit_id) && t.day >= start && t.day <= end);
  const keptToday = counted.filter((t) => t.day === today).length;
  const keptBefore = counted.length - keptToday;
  const finishedDays = daysBetween(start, end) + (end === today ? 0 : 1);

  const possible = finishedDays * ids.size + keptToday;
  return possible === 0 ? null : (keptBefore + keptToday) / possible;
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
