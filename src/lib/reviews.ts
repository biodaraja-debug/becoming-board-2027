import { weekStart } from "./career";
import { addDays, BOARD_END, BOARD_START, monthStart, type Day } from "./dates";

/** The Sunday review. Questions are in the same order as the Google Sheet. */
export const WEEK_QUESTIONS = [
  { field: "savings", question: "Progress to my savings target" },
  { field: "internship", question: "Steps towards my internship" },
  { field: "european_jobs", question: "Looked for European jobs" },
  { field: "extra_income", question: "Worked on extra income" },
  { field: "spiritual", question: "Kept my spiritual routine" },
  { field: "self_care", question: "Exercised & cared for myself" },
  { field: "learning", question: "Imaging, coding or reading" },
  { field: "visible", question: "Created content & was visible" },
  { field: "fun", question: "Friends or something fun" },
  { field: "social_media", question: "Social media under control" },
] as const;
type WeekQuestion = (typeof WEEK_QUESTIONS)[number]["field"];
type WeekText = "win_1" | "win_2" | "win_3" | "failed" | "next_1" | "next_2" | "next_3";
export type WeekReview = { sunday: Day; updated_at?: string } & Record<WeekQuestion, boolean> & Record<WeekText, string>;

export const emptyWeek = (sunday: Day): WeekReview => ({
  sunday, savings: false, internship: false, european_jobs: false, extra_income: false, spiritual: false,
  self_care: false, learning: false, visible: false, fun: false, social_media: false,
  win_1: "", win_2: "", win_3: "", failed: "", next_1: "", next_2: "", next_3: "",
});
export const weekScore = (week: WeekReview) => WEEK_QUESTIONS.filter(({ field }) => week[field]).length;

export const FIRST_SUNDAY: Day = "2027-01-03";
const LAST_SUNDAY: Day = "2028-01-02"; // The week that holds 31 December 2027.
const within = (day: Day, first: Day, last: Day) => (day < first ? first : day > last ? last : day);

/** The Sunday that ends the week `day` is in: the newest review I can open. */
export const comingSunday = (day: Day) => within(addDays(weekStart(day), 6), FIRST_SUNDAY, LAST_SUNDAY);
/** The review to open first: today on a Sunday, otherwise the Sunday just gone. */
export const reviewSunday = (today: Day) => within(addDays(weekStart(addDays(today, 1)), -1), FIRST_SUNDAY, LAST_SUNDAY);

/** The monthly scorecard. */
export const MONTH_AREAS = [
  { field: "financial", area: "Financial", look: "Savings balance & extra income" },
  { field: "career", area: "Career", look: "Applications, interviews, internship" },
  { field: "immigration", area: "Immigration", look: "Documents & requirements" },
  { field: "technical", area: "Technical", look: "Projects & skills shown" },
  { field: "spiritual", area: "Spiritual", look: "Prayer, Bible, journaling" },
  { field: "health", area: "Health", look: "Exercise & wellbeing" },
  { field: "personal", area: "Personal", look: "Books & language learning" },
  { field: "social", area: "Social", look: "Friendships & new experiences" },
  { field: "confidence", area: "Confidence", look: "Content & uncomfortable situations" },
] as const;
export const RATINGS = [
  { rating: 5, meaning: "Excellent progress" },
  { rating: 4, meaning: "Good progress" },
  { rating: 3, meaning: "Inconsistent but moving forward" },
  { rating: 2, meaning: "Significant avoidance" },
  { rating: 1, meaning: "Almost no meaningful progress" },
];
export type MonthArea = (typeof MONTH_AREAS)[number]["field"];
export type MonthScore = { month: Day; notes: string; updated_at?: string } & Record<MonthArea, number | null>;

export const emptyMonth = (month: Day): MonthScore => ({
  month, notes: "", financial: null, career: null, immigration: null, technical: null, spiritual: null,
  health: null, personal: null, social: null, confidence: null,
});

/** The average of the areas I have rated, or null if there are none. */
export function monthAverage(month: MonthScore): number | null {
  const rated = MONTH_AREAS.map(({ field }) => month[field]).filter((r) => r !== null);
  return rated.length ? rated.reduce((sum, r) => sum + r, 0) / rated.length : null;
}

export const newestMonth = (today: Day) => within(monthStart(today), BOARD_START, monthStart(BOARD_END));
/** The scorecard to open first: the month that just ended. */
export const reviewMonth = (today: Day) => within(monthStart(addDays(monthStart(today), -1)), BOARD_START, monthStart(BOARD_END));
export const MONTHS = Array.from({ length: 12 }, (_, i): Day => `2027-${String(i + 1).padStart(2, "0")}-01`);
