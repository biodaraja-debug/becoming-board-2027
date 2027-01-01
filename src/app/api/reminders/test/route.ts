import { testEmail } from "@/lib/reminders";
import { sendEmail } from "@/lib/sendEmail";
import { createClient } from "@/lib/supabase/server";

/** The "Send me a test email" button. It can only ever write to my own login email. */
export async function POST(request: Request) {
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user?.email) return Response.json({ result: "failed" }, { status: 401 });
  const result = await sendEmail(user.email, testEmail(new URL(request.url).origin), crypto.randomUUID());
  return Response.json({ result });
}
