import { essentialsKept, type EssentialPeriod, type Tick } from "./calc";
import type { Application } from "./career";
import type { Day } from "./dates";
import type { Transaction } from "./money";

export const AREAS = ["Immigration", "Career", "Finance", "Income", "Personal"] as const;
export const GOAL_STATUSES = ["Not started", "In progress", "Done", "Restrategise"] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

export type Goal = {
  id: string; quarter: number; month: number | null; area: string; title: string; deadline: Day | null;
  status: GoalStatus; notes: string; sort_order: number; updated_at?: string;
};
export type GoalHistory = {
  id: string; goal_id: string; title: string; quarter: number; deadline: Day | null; changed_at: string; updated_at?: string;
};
export type QuarterReview = { quarter: number; achieved: string; how_near: string; restrategise: string; updated_at?: string };

export const QUARTERS = [
  { quarter: 1, months: "January to March", from: "2027-01-01", to: "2027-03-31", colour: "#9E1B50",
    name: "Build & Explore", focus: "Greece, financial discipline, networking, extra income, internship applications." },
  { quarter: 2, months: "April to June", from: "2027-04-01", to: "2027-06-30", colour: "#8A6000",
    name: "Secure & Start", focus: "written placement by 30 April, savings target by 31 May, internship begins." },
  { quarter: 3, months: "July to September", from: "2027-07-01", to: "2027-09-30", colour: "#0B6B50",
    name: "Position Yourself", focus: "internship, references, job applications, finish the programme." },
  { quarter: 4, months: "October to December", from: "2027-10-01", to: "2027-12-31", colour: "#1F3F9E",
    name: "Establish Independence", focus: "paid position, stronger finances, the woman I have become." },
];

/** The quarter to open first: the one we are in, or the nearest one. */
export const currentQuarter = (today: Day) =>
  QUARTERS.find((q) => today <= q.to)?.quarter ?? 4;

export const isOverdue = (goal: Goal, today: Day) =>
  goal.deadline !== null && goal.deadline < today && goal.status !== "Done";

/** The month a goal is listed under: its deadline's month, when that falls in its quarter. */
export function monthFor(quarter: number, deadline: Day | null): number | null {
  const { from, to } = QUARTERS[quarter - 1];
  return deadline && deadline >= from && deadline <= to ? Number(deadline.slice(5, 7)) : null;
}

const byDeadline = (a: Goal, b: Goal) =>
  (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999") || a.sort_order - b.sort_order;

/** A quarter's goals in month order. Goals without a month come last. */
export function byMonth(goals: Goal[]): { month: number | null; goals: Goal[] }[] {
  const months = [...new Set(goals.map((g) => g.month))].sort((a, b) => (a ?? 13) - (b ?? 13));
  return months.map((month) => ({ month, goals: goals.filter((g) => g.month === month).sort(byDeadline) }));
}

export const countStatuses = (goals: Goal[]) =>
  GOAL_STATUSES.map((status) => ({ status, count: goals.filter((g) => g.status === status).length }));

/** Rewrites or moves a goal. The old wording, quarter and deadline go into its history. */
export function restrategise(
  goal: Goal, plan: { title: string; quarter: number; deadline: Day | null }, historyId: string, now: string,
): { goal: Goal; history: GoalHistory } {
  return {
    goal: {
      ...goal, ...plan, title: plan.title.trim(),
      month: plan.quarter === goal.quarter && plan.deadline === goal.deadline ? goal.month : monthFor(plan.quarter, plan.deadline),
      status: goal.status === "In progress" ? "In progress" : "Not started",
    },
    history: { id: historyId, goal_id: goal.id, title: goal.title, quarter: goal.quarter, deadline: goal.deadline, changed_at: now },
  };
}

/** The automatic numbers for one quarter. Null means the quarter has not begun, or there is nothing to count. */
export function quarterFacts(quarter: number, today: Day, data: {
  goals: Goal[]; startingCents: number; transactions: Transaction[]; applications: Application[]; ticks: Tick[]; essentials: EssentialPeriod[];
}) {
  const { from, to } = QUARTERS[quarter - 1];
  const goals = data.goals.filter((g) => g.quarter === quarter);
  const begun = today >= from;
  return {
    begun,
    finished: today > to,
    total: goals.length,
    done: goals.filter((g) => g.status === "Done").length,
    savings: begun ? data.transactions.filter((t) => t.day <= to)
      .reduce((sum, t) => sum + (t.direction === "In" ? t.amount_cents : -t.amount_cents), data.startingCents) : null,
    sent: data.applications.filter((a) => a.status !== "To apply" && a.sent_on && a.sent_on >= from && a.sent_on <= to).length,
    essentials: begun ? essentialsKept(data.ticks, data.essentials, from, to, today) : null,
  };
}
