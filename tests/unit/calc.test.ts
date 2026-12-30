import { expect, test } from "vitest";
import { essentialsDone, essentialsKept, formatEuros, plannedBalances, stillToGo, type Tick } from "@/lib/calc";

const PLAN = [
  { month: "2027-01-01", planned_in_cents: 140000, planned_out_cents: 81163 },
  { month: "2027-02-01", planned_in_cents: 140000, planned_out_cents: 60500 },
  { month: "2027-03-01", planned_in_cents: 140000, planned_out_cents: 60500 },
  { month: "2027-04-01", planned_in_cents: 140000, planned_out_cents: 60500 },
  { month: "2027-05-01", planned_in_cents: 140000, planned_out_cents: 60500 },
];

test("the planned budget reaches €6,568.37 on 31 May, €1,431.63 short of €8,000", () => {
  const balances = plannedBalances(280000, PLAN).map((m) => m.balance_cents);
  expect(balances).toEqual([338837, 418337, 497837, 577337, 656837]); // same as the sheet
  expect(formatEuros(balances[4])).toBe("€6,568.37");
  expect(formatEuros(stillToGo(800000, balances[4]))).toBe("€1,431.63");
  expect(stillToGo(650000, balances[4])).toBe(0);
});

const five = ["a", "b", "c", "d", "e"];
const tick = (day: string, ids: string[]): Tick[] => ids.map((habit_id) => ({ habit_id, day }));

test("only essentials are scored", () => {
  expect(essentialsDone(five, new Set(["a", "b", "bonus1", "bonus2"]))).toBe(2);
  const ticks = [...tick("2027-01-01", five), ...tick("2027-01-01", ["bonus1", "bonus2"])];
  expect(essentialsKept(ticks, five, "2027-01-01", "2027-01-31", "2027-01-02")).toBe(1);
});

test("an unfinished today never lowers the score, but finished days count in full", () => {
  const ticks = [...tick("2027-01-01", five), ...tick("2027-01-02", ["a"])];
  const kept = (today: string) => essentialsKept(ticks, five, "2027-01-01", "2027-01-31", today);
  expect(kept("2027-01-02")).toBe(1);
  expect(kept("2027-01-03")).toBe(6 / 10);
});

test("nothing to count yet", () => {
  expect(essentialsKept([], five, "2027-01-01", "2027-01-31", "2027-01-01")).toBeNull();
  expect(essentialsKept(tick("2026-12-30", five), five, "2026-12-01", "2026-12-31", "2026-12-30")).toBeNull();
  expect(essentialsKept([], [], "2027-01-01", "2027-01-31", "2027-01-09")).toBeNull();
});

test("a past month is counted to its last day", () => {
  expect(essentialsKept(tick("2027-01-31", five), five, "2027-01-01", "2027-01-31", "2027-02-10")).toBe(5 / 155);
});
