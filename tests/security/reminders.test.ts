// Runs against the practice database. Checks when reminders go out, and that none goes out twice.
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { beforeEach, expect, test } from "vitest";

const sql = (query: string) =>
  execFileSync("docker", ["exec", "-e", "PGPASSWORD=practice-only", "bb-db", "psql", "-h", "127.0.0.1", "-U",
    "supabase_admin", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-qAtc", query], { encoding: "utf8" }).trim();
const guest = createClient("http://localhost:54321", "practice-key", { auth: { persistSession: false } });

/** What is due at an exact moment, given in UTC. */
const due = (utc: string) => sql(`select string_agg(kind || ' ' || local_day, ', ' order by kind) from private.reminders_due('${utc}Z')`);
/** Every quarter of an hour between two moments at which something is due for the first time. */
const schedule = (from: string, to: string) => sql(`
  select string_agg(kind || ' ' || to_char(first at time zone 'UTC', 'MM-DD HH24:MI'), ', ' order by first, kind) from (
    select d.kind, d.local_day, min(t) as first from generate_series('${from}Z'::timestamptz, '${to}Z', '15 minutes') t
    cross join lateral private.reminders_due(t) d group by 1, 2) x`);

beforeEach(() => {
  sql(`delete from auth.users; insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'owner@example.com', now(), now(), now(), '', '', '', '')`);
});

test("a winter weekday: 6:15 am and 8:30 pm in Athens", () => {
  expect(schedule("2027-01-05 00:00", "2027-01-05 21:45")).toBe("priorities 01-05 04:15, reflection 01-05 18:30");
});

test("Sunday adds the weekly review at 7 pm", () => {
  expect(schedule("2027-01-03 00:00", "2027-01-03 21:45")).toBe("priorities 01-03 04:15, weekly 01-03 17:00, reflection 01-03 18:30");
});

test("the clocks change, and reminders stay at the same time on my clock", () => {
  // Athens goes to summer time on 28 March 2027 and back on 31 October 2027.
  expect(schedule("2027-03-27 03:00", "2027-03-29 03:45")).toBe(
    "priorities 03-27 04:15, reflection 03-27 18:30, priorities 03-28 03:15, weekly 03-28 16:00, reflection 03-28 17:30, priorities 03-29 03:15");
  expect(schedule("2027-10-30 03:00", "2027-11-01 04:45")).toBe(
    "priorities 10-30 03:15, reflection 10-30 17:30, priorities 10-31 04:15, weekly 10-31 17:00, reflection 10-31 18:30, priorities 11-01 04:15");
});

test("a time that the clock skips or repeats is still one reminder", () => {
  sql("update public.reminder_settings set send_at = '03:30' where kind = 'priorities'; update public.reminder_settings set enabled = false where kind <> 'priorities'");
  expect(schedule("2027-03-27 21:00", "2027-03-28 21:00")).toBe("priorities 03-28 01:00"); // 3:30 does not exist that night
  expect(schedule("2027-10-30 21:00", "2027-10-31 20:00")).toBe("priorities 10-31 00:30"); // 3:30 happens twice
});

test("moving to Madrid moves the reminders", () => {
  sql("update public.settings set timezone = 'Europe/Madrid'");
  expect(schedule("2027-07-06 00:00", "2027-07-06 21:45")).toBe("priorities 07-06 04:15, reflection 07-06 18:30");
});

test("the 1st: monthly from February, quarterly from April, and the last ones on 1 January 2028", () => {
  expect(schedule("2026-12-31 22:00", "2027-01-01 21:45")).toBe("priorities 01-01 04:15, reflection 01-01 18:30");
  expect(schedule("2027-02-01 06:00", "2027-02-01 12:00")).toBe("monthly 02-01 07:00");
  expect(schedule("2027-04-01 05:00", "2027-04-01 12:00")).toBe("monthly 04-01 06:00, quarterly 04-01 06:00");
  expect(schedule("2027-12-31 22:00", "2028-01-31 22:00")).toBe("monthly 01-01 07:00, quarterly 01-01 07:00, weekly 01-02 17:00");
});

test("a reminder just before midnight still has time to arrive", () => {
  sql("update public.reminder_settings set send_at = '23:45' where kind = 'reflection'");
  expect(due("2027-01-05 21:45")).toBe("reflection 2027-01-05");
  expect(due("2027-01-05 22:30")).toBe("reflection 2027-01-05"); // half past midnight, for the day before
  expect(due("2027-01-05 22:45")).toBe("");
});

test("switched off means off", () => {
  sql("update public.reminder_settings set enabled = false where kind = 'priorities'");
  expect(due("2027-01-05 04:15")).toBe("");
});

test("each reminder is handed out once, even to two callers at the same moment", async () => {
  sql(`update public.reminder_settings set enabled = (kind = 'priorities'),
    send_at = date_bin('15 minutes', now() at time zone 'Europe/Athens', '2000-01-01')::time`);
  const token = sql("select token from private.reminder_setup");
  const ask = async () => {
    const { data, error } = await guest.rpc("claim_reminders", { token });
    if (error) throw error;
    return data as { id: string; kind: string; email: string }[];
  };
  const both = (await Promise.all([ask(), ask(), ask()])).flat();
  expect(both).toHaveLength(1);
  expect(both[0]).toMatchObject({ kind: "priorities", email: "owner@example.com" });
  expect(await ask()).toHaveLength(0);

  // The email failed: ten minutes later it is handed out again, as the same reminder.
  sql("update public.reminder_log set claimed_at = now() - interval '11 minutes'");
  const again = await ask();
  expect(again.map((r) => r.id)).toEqual([both[0].id]);

  // Once it is confirmed, never again.
  expect((await guest.rpc("reminder_sent", { token, reminder: both[0].id })).error).toBeNull();
  sql("update public.reminder_log set claimed_at = now() - interval '11 minutes'");
  expect(await ask()).toHaveLength(0);
});

test("changing essentials keeps the history, and only valid timezones are accepted", () => {
  const periods = () => sql("select string_agg(h.sort_order || ' ' || p.from_day || ' ' || coalesce(p.until_day::text, 'now'), ', ' order by h.sort_order, p.from_day) from public.essential_periods p join public.habits h on h.id = p.habit_id where h.sort_order in (1, 6)");
  const today = sql("select greatest((now() at time zone 'Europe/Athens')::date, '2027-01-01')");
  const before = sql(`select '${today}'::date - 1`);
  sql("update public.essential_periods set from_day = '2026-12-01'"); // as if they had been essential for a while
  expect(periods()).toBe("1 2026-12-01 now");
  sql("update public.habits set is_essential = not is_essential where sort_order in (1, 6)");
  expect(periods()).toBe(`1 2026-12-01 ${before}, 6 ${today} now`);
  sql("update public.habits set is_essential = not is_essential where sort_order in (1, 6)"); // changed my mind the same day
  expect(periods()).toBe("1 2026-12-01 now");
  sql("update public.habits set archived_at = now() where sort_order = 1");
  expect(periods()).toBe(`1 2026-12-01 ${before}`);
  expect(() => sql("update public.settings set timezone = 'Europe/Nowhere'")).toThrow();
});
