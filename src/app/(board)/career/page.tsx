import { CareerBoard } from "@/components/CareerBoard";
import type { Application } from "@/lib/career";
import { todayIn } from "@/lib/dates";
import { fetchRows } from "@/lib/rows";
import { requireUser } from "@/lib/supabase/server";

export default async function Career() {
  const { supabase } = await requireUser();
  const [settings, applications] = await Promise.all([
    supabase.from("settings").select("timezone, weekly_applications_target, internship_hosts_target").single(),
    fetchRows<Application>(supabase, "applications"),
  ]);
  if (settings.error) throw new Error("The board could not be loaded.");
  return <CareerBoard settings={settings.data} today={todayIn(settings.data.timezone)} applications={applications} />;
}
