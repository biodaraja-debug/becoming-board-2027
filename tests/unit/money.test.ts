import { expect, test } from "vitest";
import { formatEuros } from "@/lib/calc";
import { eurosText, monthRows, moneySummary, parseEuros, type Transaction } from "@/lib/money";

const SETTINGS = { starting_savings_cents: 280000, minimum_target_cents: 650000, stretch_target_cents: 800000, savings_deadline: "2027-05-31" };
const PLAN = [81163, 60500, 60500, 60500, 60500].map((out, i) => (
  { month: `2027-0${i + 1}-01`, planned_in_cents: 140000, planned_out_cents: out }));
const row = (day: string, category: string, direction: "In" | "Out", amount_cents: number): Transaction =>
  ({ id: day + category, day, category, direction, amount_cents, description: "", created_at: day });

test("with nothing logged, the numbers match the sheet", () => {
  expect(moneySummary(SETTINGS, [], "2026-12-30")).toEqual({
    saved: 280000, toGo: 520000, toMinimum: 370000, extraIncome: 0, neededPerMonth: 104000 });
});

test("the planned months match the sheet, and reach €6,568.37 on 31 May, €1,431.63 short of €8,000", () => {
  const months = monthRows(280000, PLAN, [], "2026-12-30");
  expect(months.map((m) => m.plan?.balance ?? null)).toEqual(
    [338837, 418337, 497837, 577337, 656837, null, null, null, null, null, null, null]);
  expect(formatEuros(months[4].plan!.balance)).toBe("€6,568.37");
  expect(formatEuros(800000 - months[4].plan!.balance)).toBe("€1,431.63");
  expect(months.every((m) => m.actual === null)).toBe(true);
});

const ROWS = [
  row("2026-12-31", "Clothing", "Out", 1000),
  row("2027-01-05", "Stipend", "In", 140000),
  row("2027-01-06", "Biodaraja", "In", 5050),
  row("2027-02-01", "Rent & utilities", "Out", 30025),
];

test("saved, extra income and needed per month follow what I log", () => {
  const now = moneySummary(SETTINGS, ROWS, "2027-02-10");
  expect(now.saved).toBe(280000 - 1000 + 140000 + 5050 - 30025);
  expect(now.extraIncome).toBe(5050); // the stipend is not extra
  expect(now.neededPerMonth).toBe(Math.ceil((800000 - now.saved) / 4)); // February to May
  expect(moneySummary(SETTINGS, ROWS, "2027-05-31").neededPerMonth).toBe(800000 - now.saved);
  expect(moneySummary(SETTINGS, ROWS, "2027-06-01").neededPerMonth).toBeNull();
  expect(moneySummary(SETTINGS, [row("2027-01-01", "Stipend", "In", 900000)], "2027-01-02").toGo).toBe(0);
});

test("actual balances carry forward, agree with saved now, and wait for the month to begin", () => {
  const months = monthRows(280000, PLAN, ROWS, "2027-02-10");
  expect(months[0].actual).toEqual({ in: 145050, out: 0, balance: 424050 });
  expect(months[1].actual).toEqual({ in: 0, out: 30025, balance: 394025 });
  expect(months[1].actual!.balance).toBe(moneySummary(SETTINGS, ROWS, "2027-02-10").saved);
  expect(months[2].actual).toBeNull();
});

test("a plan added from June continues from May", () => {
  const june = { month: "2027-06-01", planned_in_cents: 100000, planned_out_cents: 50000 };
  expect(monthRows(280000, [june, ...PLAN], [], "2027-01-01")[5].plan!.balance).toBe(706837);
});

test.each([
  ["12", 1200], ["12.5", 1250], ["12,50", 1250], ["€ 1,400", 140000], ["1.400", 140000], ["1.400,05", 140005],
  ["1,400.05", 140005], ["1400", 140000], ["0.1", 10], ["19.99", 1999], ["1,234,567", 123456700 > 100000000 ? null : 0],
])("%s is read correctly", (text, cents) => expect(parseEuros(text)).toBe(cents));
test.each(["", "abc", "-5", "1.2.3", "1,40,0", "12.3456", "5 or 6"])("%j is refused, not guessed", (text) =>
  expect(parseEuros(text)).toBeNull());
test("amounts go back into the box unchanged", () => expect(parseEuros(eurosText(81163))).toBe(81163));
