import {
  AlarmClock, BookOpenText, BriefcaseBusiness, Clapperboard, Coffee, Coins, Dumbbell, Footprints,
  Hourglass, LibraryBig, MoonStar, PenLine, Sparkles, Sunrise, Target,
  type LucideIcon, type LucideProps,
} from "lucide-react";
import { createElement } from "react";

// Habits are stored with the symbol from the Google Sheet. The board only ever shows these icons.
const ICONS: Record<string, LucideIcon> = {
  "🙏": Sunrise, "✍️": PenLine, "🎯": Target, "🌙": MoonStar, "📵": Hourglass,
  "⏰": AlarmClock, "🍳": Coffee, "📖": BookOpenText, "💼": BriefcaseBusiness, "💶": Coins,
  "📚": LibraryBig, "🚶🏾‍♀️": Footprints, "💪🏾": Dumbbell, "🎥": Clapperboard,
};

export const HabitIcon = ({ stored, ...props }: LucideProps & { stored: string }) =>
  createElement(ICONS[stored] ?? Sparkles, props);
