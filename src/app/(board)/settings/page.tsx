import { SettingsBoard, type Settings } from "@/components/SettingsBoard";
import { SignOut } from "@/components/SignOut";
import { todayIn, type Day } from "@/lib/dates";
import type { Habit } from "@/lib/habits";
import type { ReminderSetting } from "@/lib/reminders";
import { fetchRows, isMissingTable } from "@/lib/rows";
import { requireUser } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const { supabase, userId } = await requireUser();
  const [[settings], habits, reminders, log] = await Promise.all([
    fetchRows<Settings>(supabase, "settings"),
    fetchRows<Habit>(supabase, "habits"),
    fetchRows<ReminderSetting>(supabase, "reminder_settings").catch((error) => {
      if (isMissingTable(error)) return null;
      throw error;
    }),
    supabase.from("reminder_log").select("kind, local_day").not("sent_at", "is", null).order("local_day", { ascending: false }).limit(200),
  ]);
  if (!settings) throw new Error("The board could not be loaded.");
  const lastSent: Record<string, Day> = {};
  for (const { kind, local_day } of log.data ?? []) lastSent[kind] ??= local_day;
  return (
    <>
      <SettingsBoard {...{ settings, habits, reminders, lastSent }} today={todayIn(settings.timezone)} timezones={Intl.supportedValuesOf("timeZone")} />
      <div className="px-4 lg:px-0"><SignOut userId={userId} /></div>
    </>
  );
}
