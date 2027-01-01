import { TodayBoard } from "@/components/TodayBoard";
import type { Habit } from "@/lib/habits";
import { fetchEssentials, fetchRows } from "@/lib/rows";
import { requireUser } from "@/lib/supabase/server";

export default async function Today() {
  const { supabase, userId } = await requireUser();
  const [settings, habits, periods] = await Promise.all([
    supabase.from("settings").select("timezone").single(),
    fetchRows<Habit>(supabase, "habits"),
    fetchEssentials(supabase),
  ]);
  if (settings.error) throw new Error("The board could not be loaded.");
  return <TodayBoard userId={userId} timezone={settings.data.timezone} habits={habits} periods={periods} />;
}
