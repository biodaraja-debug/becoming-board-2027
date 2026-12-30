import {
  BriefcaseBusiness, CalendarDays, Compass, Gem, House, SlidersHorizontal, Sun, Target, WalletMinimal,
  type LucideIcon,
} from "lucide-react";

/** Deep versions of the Google Sheet's colours. White text is easy to read on every `main`. */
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

const WHITE = "#FFFFFF";

export const PAGES: Page[] = [
  { key: "today", href: "/", label: "Today", icon: Sun, main: "#B23A12", ink: WHITE, tint: "#FBDCCB" },
  { key: "dashboard", href: "/dashboard", label: "Dashboard", icon: House, main: "#9E1B50", ink: WHITE, tint: "#F8CFDE", stage: 4 },
  { key: "weekly", href: "/weekly", label: "Weekly", icon: CalendarDays, main: "#8A6000", ink: WHITE, tint: "#FBE6AE", stage: 4 },
  { key: "monthly", href: "/monthly", label: "Monthly", icon: Gem, main: "#0B6B50", ink: WHITE, tint: "#BFE8DA", stage: 4 },
  { key: "goals", href: "/goals", label: "Goals", icon: Target, main: "#0A6570", ink: WHITE, tint: "#C3E8EC", stage: 3 },
  { key: "quarters", href: "/quarters", label: "Quarters", icon: Compass, main: "#1F3F9E", ink: WHITE, tint: "#C9D6FA", stage: 3 },
  { key: "money", href: "/money", label: "Money", icon: WalletMinimal, main: "#55198A", ink: WHITE, tint: "#E0CDF5", stage: 2 },
  { key: "career", href: "/career", label: "Career", icon: BriefcaseBusiness, main: "#9B1628", ink: WHITE, tint: "#F8D0CE", stage: 2 },
  { key: "settings", href: "/settings", label: "Settings", icon: SlidersHorizontal, main: "#5A4A66", ink: WHITE, tint: "#E2DAE8", stage: 5 },
];

export const page = (key: PageKey) => PAGES.find((p) => p.key === key)!;

export const AREA_COLOURS: Record<string, { main: string; tint: string }> = {
  Morning: { main: "#8A6000", tint: "#FBE6AE" },
  Spiritual: { main: "#6236A6", tint: "#E0CDF5" },
  Discipline: { main: "#B23A12", tint: "#FBDCCB" },
  Career: { main: "#2A50B0", tint: "#C9D6FA" },
  Finance: { main: "#0F6E54", tint: "#BFE8DA" },
  Intellectual: { main: "#0A6570", tint: "#C3E8EC" },
  Health: { main: "#4C6E10", tint: "#DCEBBB" },
  Confidence: { main: "#A62A60", tint: "#F8CFDE" },
  Digital: { main: "#70492C", tint: "#EAD8C8" },
};
