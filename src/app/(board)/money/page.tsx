import { MoneyBoard } from "@/components/MoneyBoard";
import { todayIn } from "@/lib/dates";
import type { PlannedMonth, Transaction } from "@/lib/money";
import { fetchRows } from "@/lib/rows";
import { requireUser } from "@/lib/supabase/server";

export default async function Money() {
  const { supabase } = await requireUser();
  const [settings, transactions, plans] = await Promise.all([
    supabase.from("settings")
      .select("timezone, starting_savings_cents, minimum_target_cents, stretch_target_cents, savings_deadline").single(),
    fetchRows<Transaction>(supabase, "transactions"),
    fetchRows<PlannedMonth>(supabase, "planned_months"),
  ]);
  if (settings.error) throw new Error("The board could not be loaded.");
  return <MoneyBoard settings={settings.data} today={todayIn(settings.data.timezone)} transactions={transactions} plans={plans} />;
}
