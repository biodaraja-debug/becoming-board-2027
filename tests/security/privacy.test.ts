// Runs against the practice database (scripts/practice-stack.sh), never your real one.
import { execFileSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, expect, test } from "vitest";

const URL = "http://localhost:54321";
const MAIL = "http://localhost:54324";
const sql = (query: string) =>
  execFileSync("docker", ["exec", "-e", "PGPASSWORD=practice-only", "bb-db", "psql", "-h", "127.0.0.1", "-U",
    "supabase_admin", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-qAtc", query], { encoding: "utf8" }).trim();
const guest = () => createClient(URL, "practice-key", { auth: { persistSession: false } });

const TABLES = {
  settings: { timezone: "Europe/Paris" },
  habits: { name: "x", area: "Health" },
  daily_entries: { day: "2027-01-05", courage: "x" },
  habit_ticks: { day: "2027-01-05" },
  weekly_reviews: { sunday: "2027-01-03" },
  monthly_scores: { month: "2027-01-01" },
  goals: { quarter: 1, area: "Career", title: "x" },
  goal_history: { quarter: 1, title: "x" },
  quarter_reviews: { quarter: 1 },
  transactions: { day: "2027-01-05", category: "Stipend", direction: "In", amount_cents: 100 },
  planned_months: { month: "2027-06-01", planned_in_cents: 1, planned_out_cents: 1 },
  applications: { organisation: "x", type: "Internship" },
  essential_periods: { from_day: "2027-02-01" },
  reminder_settings: { kind: "weekly", send_at: "10:00" },
  reminder_log: { kind: "weekly", local_day: "2027-01-03" },
} as const;

async function login(email: string): Promise<SupabaseClient> {
  await fetch(`${MAIL}/api/v1/messages`, { method: "DELETE" });
  const client = guest();
  const sent = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  if (sent.error) throw sent.error;
  const list = await (await fetch(`${MAIL}/api/v1/messages`)).json();
  const mail = await (await fetch(`${MAIL}/api/v1/message/${list.messages[0].ID}`)).json();
  const token = mail.HTML.match(/<strong>(\d+)<\/strong>/)[1];
  const { error } = await client.auth.verifyOtp({ email, token, type: "email" });
  if (error) throw error;
  return client;
}

const addUser = (email: string) =>
  sql(`insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', '${email}', now(), now(), now(), '', '', '', '')`);

let owner: SupabaseClient, stranger: SupabaseClient, ownerId: string;

beforeAll(async () => {
  sql("delete from auth.users");
  addUser("owner@example.com");
  owner = await login("owner@example.com");
  ownerId = (await owner.auth.getUser()).data.user!.id;

  // One row in every table that does not start with content.
  const habit = (await owner.from("habits").select("id").limit(1).single()).data!.id;
  const goal = (await owner.from("goals").select("id").limit(1).single()).data!.id;
  for (const [table, row] of Object.entries(TABLES)) {
    if (["settings", "habits", "goals", "planned_months", "essential_periods", "reminder_settings", "reminder_log"].includes(table)) continue;
    const extra = table === "habit_ticks" ? { habit_id: habit } : table === "goal_history" ? { goal_id: goal } : {};
    const { error } = await owner.from(table).insert({ ...row, ...extra });
    if (error) throw new Error(`${table}: ${error.message}`);
  }

  sql(`insert into public.reminder_log (user_id, kind, local_day) values ('${ownerId}', 'weekly', '2027-01-03')`);

  // The real site refuses a second account, so the guard is lifted briefly to make a stranger.
  sql("alter table auth.users disable trigger becoming_board_only_one_owner");
  addUser("stranger@example.com");
  sql("alter table auth.users enable trigger becoming_board_only_one_owner");
  stranger = await login("stranger@example.com");
}, 30_000);

test("every table in the database is covered by these tests and locked", () => {
  const rows = sql("select relname || ':' || relrowsecurity || ':' || relforcerowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1").split("\n");
  expect(rows).toEqual(Object.keys(TABLES).sort().map((t) => `${t}:true:true`));
});

test("the starting content is copied in exactly once", async () => {
  const count = async (t: string) => (await owner.from(t).select("*", { count: "exact", head: true })).count;
  expect(await count("goals")).toBe(48);
  expect(await count("habits")).toBe(14);
  expect(await count("planned_months")).toBe(5);
  const { data } = await owner.from("habits").select("name").eq("is_essential", true).order("sort_order");
  expect(data!.map((h) => h.name)).toEqual(["Morning prayer & gratitude", "Write my 3 priorities",
    "Do my most important task", "Evening prayer & journaling", "Scrolling under 2 hours"]);
  const quarters = await Promise.all([1, 2, 3, 4].map(async (q) =>
    (await owner.from("goals").select("*", { count: "exact", head: true }).eq("quarter", q)).count));
  expect(quarters).toEqual([28, 10, 6, 4]); // same as the sheet
});

test.each(Object.entries(TABLES))("%s: a second user cannot read, change, delete or plant rows", async (table, row) => {
  const before = sql(`select md5(string_agg(t::text, '|' order by t::text)) from public.${table} t where user_id = '${ownerId}'`);
  expect(before).not.toBe("");

  const read = await stranger.from(table).select("*").eq("user_id", ownerId);
  expect(read.error).toBeNull();
  expect(read.data).toEqual([]);

  const column = Object.keys(row)[0];
  const change = await stranger.from(table).update({ [column]: Object.values(row)[0] }).eq("user_id", ownerId).select();
  expect(change.data ?? []).toEqual([]);
  await stranger.from(table).delete().eq("user_id", ownerId);

  const plant = await stranger.from(table).insert({ ...row, user_id: ownerId });
  expect(plant.error).not.toBeNull();

  expect(sql(`select md5(string_agg(t::text, '|' order by t::text)) from public.${table} t where user_id = '${ownerId}'`)).toBe(before);
});

test.each(Object.keys(TABLES))("%s: someone who is not logged in gets nothing", async (table) => {
  const { data, error } = await guest().from(table).select("*");
  expect(data).toBeNull();
  expect(error?.code).toBe("42501");
});

test("the scores' history and the reminder log are written only by the database", async () => {
  const habit = sql(`select id from public.habits where user_id = '${ownerId}' limit 1`);
  expect((await owner.from("essential_periods").insert({ user_id: ownerId, habit_id: habit, from_day: "2027-03-01" })).error?.code).toBe("42501");
  expect((await owner.from("reminder_log").update({ sent_at: null }).eq("user_id", ownerId)).error?.code).toBe("42501");
});

test("nobody can ask for reminders without the database's own password", async () => {
  for (const client of [guest(), owner, stranger]) {
    for (const call of [client.rpc("claim_reminders", { token: "guess" }), client.rpc("reminder_sent", { token: "guess", reminder: crypto.randomUUID() })]) {
      const { data, error } = await call;
      expect(data).toBeNull();
      expect(error?.code).toBe("42501");
    }
  }
  const hidden = await guest().schema("private" as "public").from("reminder_setup").select("*");
  expect(hidden.error).not.toBeNull();
});

test("a second user cannot attach a tick to my habit or take over my rows", async () => {
  const habit = sql(`select id from public.habits where user_id = '${ownerId}' limit 1`);
  expect((await stranger.from("habit_ticks").insert({ day: "2027-01-06", habit_id: habit })).error).not.toBeNull();
  const strangerId = (await stranger.auth.getUser()).data.user!.id;
  const give = await stranger.from("goals").update({ user_id: ownerId }).eq("user_id", strangerId);
  expect(give.error?.code).toBe("42501");
});

test("new sign-ups are refused once the owner exists", async () => {
  const viaLogin = await guest().auth.signInWithOtp({ email: "new@example.com" });
  expect(viaLogin.error).not.toBeNull();
  const viaPassword = await guest().auth.signUp({ email: "new2@example.com", password: "long-password-123" });
  expect(viaPassword.error).not.toBeNull();
  expect(sql("select count(*) from auth.users")).toBe("2");
});
