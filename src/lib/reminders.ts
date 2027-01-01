/** The five email reminders. Nothing private is ever put in an email, only the nudge and a link. */
export const REMINDERS = [
  { kind: "priorities", label: "Morning priorities", when: "Every day", path: "/",
    subject: "Good morning: write your three priorities", text: "A new day is yours. Write the three things that matter most today, before anything else asks for you.", button: "Write my priorities" },
  { kind: "reflection", label: "Evening reflection", when: "Every day", path: "/",
    subject: "Your evening reflection", text: "Tick what you kept today, then write what required courage and what you learned about yourself. Whatever the day was, it counts.", button: "Reflect on today" },
  { kind: "weekly", label: "Sunday review", when: "Every Sunday", path: "/weekly",
    subject: "Your Sunday review", text: "Take 30 minutes for honest answers: your wins, what did not happen and why, and three priorities for next week.", button: "Open my review" },
  { kind: "monthly", label: "Monthly scorecard", when: "On the 1st of each month", path: "/monthly",
    subject: "Your monthly scorecard", text: "Rate the month that just ended from 1 to 5. A low score is a signal to investigate, not an excuse to punish yourself.", button: "Rate my month" },
  { kind: "quarterly", label: "Quarterly look-back", when: "On 1 April, 1 July, 1 October and 1 January", path: "/quarters",
    subject: "Your quarterly look-back", text: "Three months have passed. What have you achieved, how near are you to your final goal, and what will you restrategise?", button: "Look back on my quarter" },
] as const;
export type ReminderKind = (typeof REMINDERS)[number]["kind"];
export type ReminderSetting = { kind: ReminderKind; enabled: boolean; send_at: string; updated_at?: string };

export type Email = { subject: string; text: string; html: string };

export function reminderEmail(kind: ReminderKind, site: string): Email {
  const { subject, text, button, path } = REMINDERS.find((r) => r.kind === kind)!;
  return makeEmail(subject, text, button, site + path, site);
}

export const testEmail = (site: string): Email =>
  makeEmail("Your reminders are working", "This is the test you asked for. Your Becoming Board can now reach you.", "Open my board", site, site);

function makeEmail(subject: string, text: string, button: string, link: string, site: string): Email {
  return {
    subject,
    text: `${text}\n\n${button}: ${link}\n\nTo change or switch off reminders: ${site}/settings`,
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#fdfaf6;color:#2a1035;font-family:Figtree,Helvetica,Arial,sans-serif">
<div style="max-width:480px;margin:0 auto;padding:32px 20px">
<p style="margin:0 0 20px;font-family:'Bodoni Moda',Didot,Georgia,serif;font-size:20px">The 2027 <em>Becoming</em> Board</p>
<div style="background:#ffffff;border:1px solid #d8c8d6;border-radius:20px;padding:28px 24px">
<h1 style="margin:0 0 12px;font-family:'Playfair Display',Georgia,serif;font-size:26px;line-height:1.25">${subject}</h1>
<p style="margin:0 0 24px;font-size:17px;line-height:1.6">${text}</p>
<a href="${link}" style="display:inline-block;background:#2a1035;color:#ffffff;text-decoration:none;font-weight:600;font-size:17px;padding:14px 26px;border-radius:999px">${button}</a>
</div>
<p style="margin:20px 0 0;font-size:14px"><a href="${site}/settings" style="color:#2a1035">Change or switch off reminders</a></p>
</div></body></html>`,
  };
}
