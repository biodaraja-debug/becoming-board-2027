import { WeeklyBoard } from "@/components/WeeklyBoard";
import { todayIn } from "@/lib/dates";
import type { WeekReview } from "@/lib/reviews";
import { fetchRows } from "@/lib/rows";
import { requireUser } from "@/lib/supabase/server";

export default async function Weekly() {
  const { supabase } = await requireUser();
  const [settings, weeks] = await Promise.all([
    supabase.from("settings").select("timezone").single(),
    fetchRows<WeekReview>(supabase, "weekly_reviews"),
  ]);
  if (settings.error) throw new Error("The board could not be loaded.");
  const { timezone } = settings.data;
  return <WeeklyBoard timezone={timezone} today={todayIn(timezone)} weeks={weeks} />;
}
