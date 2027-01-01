import { expect, test } from "vitest";
import { countEssentials, essentialsDone, essentialsKept, formatEuros, plannedBalances, stillToGo, type EssentialPeriod, type Tick } from "@/lib/calc";

const PLAN = [
  { month: "2027-01-01", planned_in_cents: 140000, planned_out_cents: 81163 },
  { month: "2027-02-01", planned_in_cents: 140000, planned_out_cents: 60500 },
  { month: "2027-03-01", planned_in_cents: 140000, planned_out_cents: 60500 },
  { month: "2027-04-01", planned_in_cents: 140000, planned_out_cents: 60500 },
  { month: "2027-05-01", planned_in_cents: 140000, planned_out_cents: 60500 },
];

const always = (ids: string[]): EssentialPeriod[] => ids.map((habit_id) => ({ habit_id, from_day: "2027-01-01", until_day: null }));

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
  expect(essentialsKept(ticks, always(five), "2027-01-01", "2027-01-31", "2027-01-02")).toBe(1);
});

test("an unfinished today never lowers the score, but finished days count in full", () => {
  const ticks = [...tick("2027-01-01", five), ...tick("2027-01-02", ["a"])];
  const kept = (today: string) => essentialsKept(ticks, always(five), "2027-01-01", "2027-01-31", today);
  expect(kept("2027-01-02")).toBe(1);
  expect(kept("2027-01-03")).toBe(6 / 10);
});

test("nothing to count yet", () => {
  expect(essentialsKept([], always(five), "2027-01-01", "2027-01-31", "2027-01-01")).toBeNull();
  expect(essentialsKept(tick("2026-12-30", five), always(five), "2026-12-01", "2026-12-31", "2026-12-30")).toBeNull();
  expect(essentialsKept([], [], "2027-01-01", "2027-01-31", "2027-01-09")).toBeNull();
});

test("a past month is counted to its last day", () => {
  expect(essentialsKept(tick("2027-01-31", five), always(five), "2027-01-01", "2027-01-31", "2027-02-10")).toBe(5 / 155);
});

test("changing my essentials never rewrites past scores", () => {
  // "a" was essential until 10 January, then "b" took its place.
  const periods: EssentialPeriod[] = [
    { habit_id: "a", from_day: "2027-01-01", until_day: "2027-01-10" },
    { habit_id: "b", from_day: "2027-01-11", until_day: null },
  ];
  const ticks = [..."123456789"].map((d) => ({ habit_id: "a", day: `2027-01-0${d}` }));
  const kept = (today: string, extra: Tick[] = []) => countEssentials([...ticks, ...extra], periods, "2027-01-01", "2027-01-31", today);
  expect(kept("2027-01-11")).toEqual({ kept: 9, possible: 10 });
  // Ticks from when a habit was only a bonus do not count.
  expect(kept("2027-01-13", [{ habit_id: "b", day: "2027-01-05" }, { habit_id: "a", day: "2027-01-12" }])).toEqual({ kept: 9, possible: 12 });
  expect(kept("2027-01-13", [{ habit_id: "b", day: "2027-01-12" }, { habit_id: "b", day: "2027-01-13" }])).toEqual({ kept: 11, possible: 13 });
});
