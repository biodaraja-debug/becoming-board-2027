import { countEssentials, type EssentialPeriod, type Tick } from "./calc";
import { STATUSES, type Application, type Status } from "./career";
import { BOARD_END, daysBetween, monthStart, type Day } from "./dates";
import { countStatuses, type Goal, type GoalStatus } from "./goals";
import { HABIT_AREAS, type Habit } from "./habits";
import { EXPENSES, moneySummary, type MoneySettings, type Transaction } from "./money";

// Neighbouring colours were checked so that people with colour blindness can tell them apart.
// Every slice also has its name and number written beside it. Grey means "waiting".
export const WAITING = "#8E7F9B";
export const KEPT = "#0F7A5C";
const RING = ["#3457C4", "#B07A00", "#8B3FA8", "#0F7A5C", "#C4501F", "#7A4BC9", "#C2347F", "#5E7D12", "#A3122A", "#5B8DEF"];

export const GOAL_STATUS_COLOUR: Record<GoalStatus, string> = {
  "Done": KEPT, "In progress": RING[0], "Restrategise": RING[4], "Not started": WAITING,
};
const GOAL_ORDER: GoalStatus[] = ["Done", "In progress", "Restrategise", "Not started"];
const APPLICATION_COLOUR: Record<Status, string> = {
  "To apply": WAITING, "Applied": RING[0], "Followed up": RING[1], "Interview": RING[2], "Offer": RING[3], "Rejected": RING[4],
};
const AREA_ORDER: (typeof HABIT_AREAS)[number][] =
  ["Career", "Morning", "Spiritual", "Finance", "Discipline", "Intellectual", "Confidence", "Health", "Digital"];

export function goalSlices(goals: Goal[]) {
  const counts = countStatuses(goals);
  return GOAL_ORDER.map((name) => ({ name, colour: GOAL_STATUS_COLOUR[name], value: counts.find((c) => c.status === name)!.count }));
}

export const applicationSlices = (rows: Application[]) =>
  STATUSES.map((name) => ({ name, colour: APPLICATION_COLOUR[name], value: rows.filter((a) => a.status === name).length }));

/** Money spent in each category, in cents. Categories with nothing spent are left out. */
export const spendingSlices = (rows: Transaction[]) =>
  EXPENSES.map((name, i) => ({
    name: name as string, colour: RING[i],
    value: rows.reduce((sum, t) => (t.direction === "Out" && t.category === name ? sum + t.amount_cents : sum), 0),
  })).filter((s) => s.value > 0);

/** Where my energy goes: every habit ticked, essential or bonus, by life area. */
export function energySlices(habits: Habit[], ticks: Tick[]) {
  const areaOf = new Map(habits.map((h) => [h.id, h.area]));
  return AREA_ORDER.map((name, i) => ({
    name: name as string, colour: RING[i], value: ticks.filter((t) => areaOf.get(t.habit_id) === name).length,
  })).filter((s) => s.value > 0);
}

/** The next goals to finish, earliest deadline first. */
export const upNext = (goals: Goal[], count = 5) =>
  goals.filter((g) => g.status !== "Done" && g.deadline)
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!) || a.sort_order - b.sort_order).slice(0, count);

export function dashboardNumbers(today: Day, data: {
  settings: MoneySettings & { internship_deadline: Day }; transactions: Transaction[]; applications: Application[];
  ticks: Tick[]; essentials: EssentialPeriod[];
}) {
  const { settings } = data;
  const money = moneySummary(settings, data.transactions, today);
  const day = today > BOARD_END ? BOARD_END : today;
  return {
    ...money,
    essentials: countEssentials(data.ticks, data.essentials, monthStart(day), day, today),
    sent: data.applications.filter((a) => a.status !== "To apply").length,
    daysLeft: Math.max(0, daysBetween(today, settings.internship_deadline)),
    /** What the savings donut shows: never below zero or above the target. */
    savedPart: Math.min(settings.stretch_target_cents, Math.max(0, money.saved)),
  };
}
