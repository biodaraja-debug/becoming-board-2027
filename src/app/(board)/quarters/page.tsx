import { QuartersBoard } from "@/components/QuartersBoard";
import type { Application } from "@/lib/career";
import { BOARD_START, todayIn } from "@/lib/dates";
import type { Goal, GoalHistory, QuarterReview } from "@/lib/goals";
import type { Transaction } from "@/lib/money";
import { fetchRows, fetchTicks } from "@/lib/rows";
import { requireUser } from "@/lib/supabase/server";

export default async function Quarters() {
  const { supabase } = await requireUser();
  const [settings, habits, goals, history, reviews, transactions, applications] = await Promise.all([
    supabase.from("settings").select("timezone, starting_savings_cents").single(),
    supabase.from("habits").select("id").eq("is_essential", true).is("archived_at", null),
    fetchRows<Goal>(supabase, "goals"),
    fetchRows<GoalHistory>(supabase, "goal_history"),
    fetchRows<QuarterReview>(supabase, "quarter_reviews"),
    fetchRows<Transaction>(supabase, "transactions"),
    fetchRows<Application>(supabase, "applications"),
  ]);
  if (settings.error || habits.error) throw new Error("The board could not be loaded.");
  const essentialIds = habits.data.map((h) => h.id as string);
  const ticks = await fetchTicks(supabase, essentialIds, BOARD_START);
  const { timezone, starting_savings_cents: startingCents } = settings.data;
  return (
    <QuartersBoard {...{ timezone, startingCents, goals, history, reviews, transactions, applications, ticks, essentialIds }}
      today={todayIn(timezone)} />
  );
}
