import { GoalsBoard } from "@/components/GoalsBoard";
import { todayIn } from "@/lib/dates";
import type { Goal, GoalHistory } from "@/lib/goals";
import { fetchRows } from "@/lib/rows";
import { requireUser } from "@/lib/supabase/server";

export default async function Goals() {
  const { supabase } = await requireUser();
  const [settings, goals, history] = await Promise.all([
    supabase.from("settings").select("timezone").single(),
    fetchRows<Goal>(supabase, "goals"),
    fetchRows<GoalHistory>(supabase, "goal_history"),
  ]);
  if (settings.error) throw new Error("The board could not be loaded.");
  const { timezone } = settings.data;
  return <GoalsBoard timezone={timezone} today={todayIn(timezone)} goals={goals} history={history} />;
}
