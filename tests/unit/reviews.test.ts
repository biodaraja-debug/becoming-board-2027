import { expect, test } from "vitest";
import { applicationSlices, dashboardNumbers, energySlices, goalSlices, spendingSlices, upNext } from "@/lib/dashboard";
import type { Application } from "@/lib/career";
import type { Goal } from "@/lib/goals";
import type { Habit } from "@/lib/habits";
import type { Transaction } from "@/lib/money";
import { comingSunday, emptyMonth, emptyWeek, monthAverage, newestMonth, reviewMonth, reviewSunday, weekScore } from "@/lib/reviews";

test("a week is scored out of its ten questions", () => {
  expect(weekScore(emptyWeek("2027-01-03"))).toBe(0);
  expect(weekScore({ ...emptyWeek("2027-01-03"), savings: true, fun: true, win_1: "x" })).toBe(2);
});

test("the review opens on Sunday itself, and on the Sunday just gone for the rest of the week", () => {
  expect(reviewSunday("2027-01-01")).toBe("2027-01-03"); // nothing earlier to review
  expect(reviewSunday("2027-01-10")).toBe("2027-01-10");
  expect(reviewSunday("2027-01-11")).toBe("2027-01-10");
  expect(reviewSunday("2027-01-16")).toBe("2027-01-10");
  expect(reviewSunday("2028-03-01")).toBe("2028-01-02");
  expect(comingSunday("2027-01-11")).toBe("2027-01-17");
  expect(comingSunday("2027-01-17")).toBe("2027-01-17");
});

test("the scorecard opens on the month that just ended", () => {
  expect(reviewMonth("2027-01-20")).toBe("2027-01-01");
  expect(reviewMonth("2027-02-01")).toBe("2027-01-01");
  expect(reviewMonth("2027-12-31")).toBe("2027-11-01");
  expect(reviewMonth("2028-01-01")).toBe("2027-12-01");
  expect(newestMonth("2027-03-15")).toBe("2027-03-01");
  expect(newestMonth("2028-02-01")).toBe("2027-12-01");
});

test("the monthly average only counts areas I have rated", () => {
  expect(monthAverage(emptyMonth("2027-01-01"))).toBeNull();
  expect(monthAverage({ ...emptyMonth("2027-01-01"), financial: 5, health: 2 })).toBe(3.5);
});

const settings = { starting_savings_cents: 280000, minimum_target_cents: 650000, stretch_target_cents: 800000, savings_deadline: "2027-05-31", internship_deadline: "2027-04-30" };
const spend = (category: string, amount_cents: number, direction: "In" | "Out" = "Out") => ({ id: category, day: "2027-01-05", description: "", category, direction, amount_cents, created_at: "" }) as Transaction;
const app = (status: string) => ({ id: status, status, type: "Internship" }) as Application;

test("the Dashboard starts with the same numbers as the sheet", () => {
  const empty = { settings, transactions: [], applications: [], ticks: [], essentials: [] };
  expect(dashboardNumbers("2027-01-01", empty)).toMatchObject({ saved: 280000, toGo: 520000, extraIncome: 0, sent: 0, daysLeft: 119, savedPart: 280000 });
  expect(dashboardNumbers("2027-05-02", empty).daysLeft).toBe(0);
});

test("the savings chart never goes below zero or past the target", () => {
  const part = (...transactions: Transaction[]) => dashboardNumbers("2027-01-09", { settings, transactions, applications: [], ticks: [], essentials: [] }).savedPart;
  expect(part(spend("Emergency", 900000))).toBe(0);
  expect(part(spend("Stipend", 900000, "In"))).toBe(800000);
});

test("every chart adds up to what was logged", () => {
  const total = (slices: { value: number }[]) => slices.reduce((sum, s) => sum + s.value, 0);
  const apps = [app("To apply"), app("Applied"), app("Applied"), app("Offer")];
  expect(total(applicationSlices(apps))).toBe(4);
  expect(dashboardNumbers("2027-01-09", { settings, transactions: [], applications: apps, ticks: [], essentials: [] }).sent).toBe(3);
  const spending = spendingSlices([spend("Clothing", 1000), spend("Phone bill", 250), spend("Clothing", 5), spend("Stipend", 9999, "In")]);
  expect(spending.map((s) => [s.name, s.value])).toEqual([["Phone bill", 250], ["Clothing", 1005]]);
  const habits = [{ id: "a", area: "Health" }, { id: "b", area: "Spiritual" }] as Habit[];
  const ticks = [{ habit_id: "a", day: "2027-01-01" }, { habit_id: "a", day: "2027-01-02" }, { habit_id: "b", day: "2027-01-02" }];
  expect(energySlices(habits, ticks).map((s) => [s.name, s.value])).toEqual([["Spiritual", 1], ["Health", 2]]);
});

test("up next shows the earliest unfinished goals", () => {
  const goal = (id: string, deadline: string | null, status = "Not started") => ({ id, deadline, status, sort_order: 0 }) as Goal;
  const goals = [goal("c", "2027-03-01"), goal("done", "2027-01-01", "Done"), goal("none", null), goal("a", "2026-12-31"), goal("b", "2027-01-15")];
  expect(upNext(goals, 2).map((g) => g.id)).toEqual(["a", "b"]);
  expect(total4(goalSlices(goals))).toBe(5);
});
const total4 = (slices: { value: number }[]) => slices.reduce((sum, s) => sum + s.value, 0);
