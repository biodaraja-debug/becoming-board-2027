import { DashboardBoard } from "@/components/DashboardBoard";
import type { Application } from "@/lib/career";
import { BOARD_START, todayIn } from "@/lib/dates";
import type { Goal } from "@/lib/goals";
import type { Habit } from "@/lib/habits";
import type { Transaction } from "@/lib/money";
import { fetchEssentials, fetchRows, fetchTicks } from "@/lib/rows";
import { requireUser } from "@/lib/supabase/server";

export default async function Dashboard() {
  const { supabase } = await requireUser();
  const [settings, goals, habits, transactions, applications, ticks, essentials] = await Promise.all([
    supabase.from("settings").select("timezone, starting_savings_cents, minimum_target_cents, stretch_target_cents, savings_deadline, internship_deadline").single(),
    fetchRows<Goal>(supabase, "goals"),
    fetchRows<Habit>(supabase, "habits"),
    fetchRows<Transaction>(supabase, "transactions"),
    fetchRows<Application>(supabase, "applications"),
    fetchTicks(supabase, BOARD_START),
    fetchEssentials(supabase),
  ]);
  if (settings.error) throw new Error("The board could not be loaded.");
  return <DashboardBoard {...{ settings: settings.data, goals, habits, transactions, applications, ticks, essentials }} today={todayIn(settings.data.timezone)} />;
}
