import { monthStart, type Day } from "./dates";

export const INCOME = ["Stipend", "Scientific support", "Remote work", "Biodaraja", "Other income"] as const;
export const EXPENSES = [
  "Rent & utilities", "Food & transport", "Phone bill", "iPhone payment", "Clothing",
  "Personal care", "Leisure & social", "Visa & documents", "Emergency", "Other expense",
] as const;

export type Direction = "In" | "Out";
export type Transaction = {
  id: string; day: Day; description: string; category: string; direction: Direction;
  amount_cents: number; created_at: string; updated_at?: string;
};
export type PlannedMonth = { month: Day; planned_in_cents: number; planned_out_cents: number; updated_at?: string };
export type MoneySettings = {
  starting_savings_cents: number; minimum_target_cents: number; stretch_target_cents: number; savings_deadline: Day;
};

const total = (rows: Transaction[], direction: Direction) =>
  rows.reduce((sum, t) => (t.direction === direction ? sum + t.amount_cents : sum), 0);

const monthNumber = (day: Day) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));

/** The numbers at the top of the Money page, worked out the same way as the Google Sheet. */
export function moneySummary(settings: MoneySettings, rows: Transaction[], today: Day) {
  const saved = settings.starting_savings_cents + total(rows, "In") - total(rows, "Out");
  const toGo = Math.max(0, settings.stretch_target_cents - saved);
  // The plan starts in January 2027, so December 2026 is not counted as a saving month.
  const from = today < "2027-01-01" ? "2027-01-01" : today;
  const monthsLeft = monthNumber(settings.savings_deadline) - monthNumber(from) + 1;
  return {
    saved,
    toGo,
    toMinimum: Math.max(0, settings.minimum_target_cents - saved),
    extraIncome: total(rows.filter((t) => t.category !== "Stipend"), "In"),
    neededPerMonth: today > settings.savings_deadline ? null : Math.ceil(toGo / monthsLeft),
  };
}

export type MonthRow = {
  month: Day;
  plan: { in: number; out: number; balance: number } | null;
  /** Empty until the month begins. */
  actual: { in: number; out: number; balance: number } | null;
};

/** Planned and actual balance for each month of 2027. */
export function monthRows(startingCents: number, plans: PlannedMonth[], rows: Transaction[], today: Day): MonthRow[] {
  let planned = startingCents;
  return Array.from({ length: 12 }, (_, i) => {
    const month = `2027-${String(i + 1).padStart(2, "0")}-01`;
    const plan = plans.find((p) => p.month === month);
    if (plan) planned += plan.planned_in_cents - plan.planned_out_cents;
    const within = rows.filter((t) => monthStart(t.day) === month);
    const soFar = rows.filter((t) => monthStart(t.day) <= month);
    return {
      month,
      plan: plan ? { in: plan.planned_in_cents, out: plan.planned_out_cents, balance: planned } : null,
      actual: month > today ? null : {
        in: total(within, "In"),
        out: total(within, "Out"),
        balance: startingCents + total(soFar, "In") - total(soFar, "Out"),
      },
    };
  });
}

/** Turns "12,50", "€1,400" or "1.400,00" into whole cents. Null means it is not a clear amount. */
export function parseEuros(text: string): number | null {
  const clean = text.replace(/[€\s]/g, "");
  if (!/^\d[\d.,]*$/.test(clean)) return null;
  const last = Math.max(clean.lastIndexOf("."), clean.lastIndexOf(","));
  const decimals = last === -1 ? 0 : clean.length - last - 1;
  // One or two digits after the last mark are cents. Three are thousands.
  const hasCents = last !== -1 && decimals <= 2;
  const whole = hasCents ? clean.slice(0, last) : clean;
  if (!/^\d+$/.test(whole) && !/^\d{1,3}([.,])\d{3}(\1\d{3})*$/.test(whole)) return null;
  if (hasCents && whole.includes(clean[last])) return null;
  const cents = Number(whole.replace(/[.,]/g, "")) * 100 + (hasCents ? Number(clean.slice(last + 1).padEnd(2, "0")) : 0);
  return cents <= 100_000_000 ? cents : null;
}

/** Cents as plain text for an amount box, for example "12.50". */
export const eurosText = (cents: number) => (cents / 100).toFixed(2);
