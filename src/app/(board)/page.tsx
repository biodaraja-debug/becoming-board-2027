import { TodayBoard, type Habit } from "@/components/TodayBoard";
import { requireUser } from "@/lib/supabase/server";

export default async function Today() {
  const { supabase, userId } = await requireUser();
  const [settings, habits] = await Promise.all([
    supabase.from("settings").select("timezone").single(),
    supabase.from("habits").select("id, emoji, name, area, is_essential").is("archived_at", null)
      .order("sort_order").returns<Habit[]>(),
  ]);
  if (settings.error || habits.error) throw new Error("The board could not be loaded.");
  return <TodayBoard userId={userId} timezone={settings.data.timezone} habits={habits.data} />;
}
