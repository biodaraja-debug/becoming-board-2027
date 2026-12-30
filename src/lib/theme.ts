import {
  BriefcaseBusiness, CalendarDays, Compass, Gem, House, SlidersHorizontal, Sun, Target, WalletMinimal,
  type LucideIcon,
} from "lucide-react";

/** Colours come from the Google Sheet. Dashboard, Quarters and Spiritual are a touch adjusted so text is easy to read. */
export type PageKey =
  | "today" | "dashboard" | "weekly" | "monthly" | "goals" | "quarters" | "money" | "career" | "settings";

type Page = {
  key: PageKey;
  href: string;
  label: string;
  icon: LucideIcon;
  main: string;
  /** Text colour that is easy to read on `main`. */
  ink: string;
  tint: string;
  /** The build stage that adds the page, until it is ready. */
  stage?: number;
};

const PLUM = "#3B1C4A";
const WHITE = "#FFFFFF";

export const PAGES: Page[] = [
  { key: "today", href: "/", label: "Today", icon: Sun, main: "#F9703E", ink: PLUM, tint: "#FFF1E9" },
  { key: "dashboard", href: "/dashboard", label: "Dashboard", icon: House, main: "#D62C71", ink: WHITE, tint: "#FFE3EE", stage: 4 },
  { key: "weekly", href: "/weekly", label: "Weekly", icon: CalendarDays, main: "#FFC93C", ink: PLUM, tint: "#FFF4D1", stage: 4 },
  { key: "monthly", href: "/monthly", label: "Monthly", icon: Gem, main: "#12A67C", ink: PLUM, tint: "#D3F4E8", stage: 4 },
  { key: "goals", href: "/goals", label: "Goals", icon: Target, main: "#0FA3B1", ink: PLUM, tint: "#DDF5F7", stage: 3 },
  { key: "quarters", href: "/quarters", label: "Quarters", icon: Compass, main: "#3366EC", ink: WHITE, tint: "#DCE6FF", stage: 3 },
  { key: "money", href: "/money", label: "Money", icon: WalletMinimal, main: "#7B2CBF", ink: WHITE, tint: "#F0E6FC", stage: 2 },
  { key: "career", href: "/career", label: "Career", icon: BriefcaseBusiness, main: "#D7263D", ink: WHITE, tint: "#FFE8DD", stage: 2 },
  { key: "settings", href: "/settings", label: "Settings", icon: SlidersHorizontal, main: "#D9D3DE", ink: PLUM, tint: "#F3F0F5", stage: 5 },
];

export const page = (key: PageKey) => PAGES.find((p) => p.key === key)!;

export const AREA_COLOURS: Record<string, { main: string; tint: string }> = {
  Morning: { main: "#FFC93C", tint: "#FFF4D1" },
  Spiritual: { main: "#AC82E6", tint: "#F0E6FC" },
  Discipline: { main: "#F58A5C", tint: "#FFE8DD" },
  Career: { main: "#6C95FA", tint: "#E2EAFF" },
  Finance: { main: "#4CC9A0", tint: "#DBF6EC" },
  Intellectual: { main: "#45BFCB", tint: "#DDF5F7" },
  Health: { main: "#A9D65B", tint: "#EFF8DD" },
  Confidence: { main: "#F178A8", tint: "#FDE3EE" },
  Digital: { main: "#C09A7A", tint: "#F4EAE1" },
};
