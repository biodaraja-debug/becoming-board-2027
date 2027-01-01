import { MonthlyBoard } from "@/components/MonthlyBoard";
import { todayIn } from "@/lib/dates";
import type { MonthScore } from "@/lib/reviews";
import { fetchRows } from "@/lib/rows";
import { requireUser } from "@/lib/supabase/server";

export default async function Monthly() {
  const { supabase } = await requireUser();
  const [settings, months] = await Promise.all([
    supabase.from("settings").select("timezone").single(),
    fetchRows<MonthScore>(supabase, "monthly_scores"),
  ]);
  if (settings.error) throw new Error("The board could not be loaded.");
  const { timezone } = settings.data;
  return <MonthlyBoard timezone={timezone} today={todayIn(timezone)} months={months} />;
}
