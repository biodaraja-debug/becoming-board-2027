import { expect, test } from "vitest";
import type { Application } from "@/lib/career";
import { byMonth, currentQuarter, isOverdue, monthFor, quarterFacts, restrategise, type Goal } from "@/lib/goals";
import type { Transaction } from "@/lib/money";

const goal = (part: Partial<Goal>): Goal => ({ id: "g", quarter: 1, month: 1, area: "Career", title: "Old words",
  deadline: "2027-01-31", status: "Not started", notes: "", sort_order: 1, ...part });

test("a goal is overdue the day after its deadline, unless it is done", () => {
  expect(isOverdue(goal({}), "2027-01-31")).toBe(false);
  expect(isOverdue(goal({}), "2027-02-01")).toBe(true);
  expect(isOverdue(goal({ status: "Done" }), "2027-02-01")).toBe(false);
  expect(isOverdue(goal({ deadline: null }), "2027-12-31")).toBe(false);
});

test("the right quarter opens first", () => {
  expect(["2026-12-30", "2027-03-31", "2027-04-01", "2027-12-31", "2028-01-05"].map(currentQuarter)).toEqual([1, 1, 2, 4, 4]);
});

test("restrategising keeps the original wording, quarter and deadline", () => {
  const before = goal({ status: "Restrategise", notes: "keep me" });
  const { goal: after, history } = restrategise(before, { title: " New words ", quarter: 2, deadline: "2027-05-15" }, "h", "now");
  expect(after).toEqual({ ...before, title: "New words", quarter: 2, month: 5, deadline: "2027-05-15", status: "Not started" });
  expect(history).toEqual({ id: "h", goal_id: "g", title: "Old words", quarter: 1, deadline: "2027-01-31", changed_at: "now" });
  expect(restrategise(goal({ status: "In progress" }), { title: "x", quarter: 1, deadline: "2027-01-31" }, "h", "now").goal).toMatchObject({ status: "In progress", month: 1 });
});

test("goals are listed by month, then deadline", () => {
  expect(monthFor(1, "2026-12-31")).toBeNull();
  const list = byMonth([goal({ id: "a", month: null }), goal({ id: "b", month: 2 }), goal({ id: "c", sort_order: 2 }), goal({ id: "d", deadline: "2027-01-15", sort_order: 9 })]);
  expect(list.map((m) => [m.month, m.goals.map((g) => g.id)])).toEqual([[1, ["d", "c"]], [2, ["b"]], [null, ["a"]]]);
});

test("quarter numbers only use that quarter, and savings carry forward", () => {
  const money = (day: string, direction: "In" | "Out", amount_cents: number) => ({ day, direction, amount_cents }) as Transaction;
  const sent = (sent_on: string, status = "Applied") => ({ sent_on, status }) as Application;
  const data = {
    goals: [goal({ status: "Done" }), goal({}), goal({ quarter: 2 })], startingCents: 280000,
    transactions: [money("2027-01-05", "In", 1000), money("2027-03-31", "Out", 300), money("2027-04-01", "In", 50)],
    applications: [sent("2027-03-31"), sent("2027-04-01"), sent("2027-02-01", "To apply"), sent("2026-12-30")],
    ticks: [{ habit_id: "e", day: "2027-04-01" }], essentials: [{ habit_id: "e", from_day: "2027-01-01", until_day: null }],
  };
  expect(quarterFacts(1, "2027-04-02", data)).toEqual({ begun: true, finished: true, total: 2, done: 1, savings: 280700, sent: 1, essentials: 0 });
  expect(quarterFacts(2, "2027-04-02", data)).toEqual({ begun: true, finished: false, total: 1, done: 0, savings: 280750, sent: 1, essentials: 1 });
  expect(quarterFacts(3, "2027-04-02", data)).toMatchObject({ begun: false, savings: null, essentials: null });
});
