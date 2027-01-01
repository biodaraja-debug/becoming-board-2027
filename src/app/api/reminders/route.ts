import { createClient } from "@supabase/supabase-js";
import { reminderEmail, type ReminderKind } from "@/lib/reminders";
import { sendEmail } from "@/lib/sendEmail";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

type Due = { id: string; kind: ReminderKind; local_day: string; email: string };

/** The database calls this when a reminder is due. Anyone without its password gets nothing. */
export async function POST(request: Request) {
  const token = request.headers.get("x-reminder-token");
  if (!token) return new Response(null, { status: 404 });

  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.rpc("claim_reminders", { token });
  if (error) return new Response(null, { status: error.code === "42501" ? 404 : 502 });

  const { origin } = new URL(request.url);
  const results = await Promise.all((data as Due[]).map(async ({ id, kind, local_day, email }) => {
    const result = await sendEmail(email, reminderEmail(kind, origin), `${id}-${local_day}`);
    // Not confirmed as sent: the database hands it out again at the next quarter of an hour.
    if (result === "sent") await supabase.rpc("reminder_sent", { token, reminder: id });
    return result;
  }));
  return Response.json({ sent: results.filter((r) => r === "sent").length, failed: results.filter((r) => r !== "sent").length });
}
