"use client";

import { Bell, ChevronDown, ChevronUp, Globe, ListChecks, Plus, Smartphone, Target } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { ExportData } from "@/components/ExportData";
import { PageHeader } from "@/components/PageHeader";
import { RowsSaveBar, useRows, useSaver, useToday } from "@/components/Rows";
import { SectionTitle } from "@/components/SectionTitle";
import { formatDay, isDay, type Day } from "@/lib/dates";
import { HabitIcon } from "@/lib/habitIcons";
import { HABIT_AREAS, habitId, type Habit } from "@/lib/habits";
import { eurosText, parseEuros } from "@/lib/money";
import { REMINDERS, type ReminderSetting } from "@/lib/reminders";
import { AREA_COLOURS } from "@/lib/theme";

export type Settings = {
  user_id: string; timezone: string; starting_savings_cents: number; minimum_target_cents: number; stretch_target_cents: number;
  savings_deadline: Day; internship_deadline: Day; weekly_applications_target: number; internship_hosts_target: number; updated_at?: string;
};
const settingsId = (s: Settings) => s.user_id;
const kindOf = (r: ReminderSetting) => r.kind;

export function SettingsBoard(props: {
  today: Day; settings: Settings; habits: Habit[]; timezones: string[];
  /** Null until part 2 of the database setup has been pasted into Supabase. */
  reminders: ReminderSetting[] | null; lastSent: Record<string, Day>;
}) {
  const saver = useSaver();
  const settings = useRows("settings", [props.settings], settingsId)[0];
  const today = useToday(settings.timezone, props.today);
  const change = (part: Partial<Settings>, delay = 0) => saver.put("settings", settings.user_id, { ...settings, ...part }, delay);

  return (
    <>
      <PageHeader of="settings" title={<>My <em>Settings</em></>}>
        <p className="mt-2 italic">Changes save by themselves.</p>
      </PageHeader>
      <RowsSaveBar />
      <div className="space-y-5 px-4 pt-3 lg:px-0">
        <Habits habits={props.habits} ready={props.reminders !== null} />

        <section aria-labelledby="targets" className="card">
          <SectionTitle id="targets" icon={Target} colour="#9E1B50">My <em>targets</em></SectionTitle>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Box label="Starting savings (€)" value={eurosText(settings.starting_savings_cents)} read={money(0)} onChange={(v) => change({ starting_savings_cents: v }, 700)} />
            <Box label="Minimum savings target (€)" value={eurosText(settings.minimum_target_cents)} read={money(1)} onChange={(v) => change({ minimum_target_cents: v }, 700)} />
            <Box label="Stretch savings target (€)" value={eurosText(settings.stretch_target_cents)} read={money(1)} onChange={(v) => change({ stretch_target_cents: v }, 700)} />
            <Box label="Savings deadline" type="date" value={settings.savings_deadline} read={date} onChange={(v) => change({ savings_deadline: v })} />
            <Box label="Internship deadline" type="date" value={settings.internship_deadline} read={date} onChange={(v) => change({ internship_deadline: v })} />
            <Box label="Applications each week" value={String(settings.weekly_applications_target)} read={count} onChange={(v) => change({ weekly_applications_target: v }, 700)} />
            <Box label="Internship hosts to contact" value={String(settings.internship_hosts_target)} read={count} onChange={(v) => change({ internship_hosts_target: v }, 700)} />
          </div>
        </section>

        <section aria-labelledby="zone" className="card">
          <SectionTitle id="zone" icon={Globe} colour="#1F3F9E">My <em>timezone</em></SectionTitle>
          <p className="mt-3">This decides when a new day starts and when reminders arrive. Summer time is handled for you.</p>
          <select aria-label="My timezone" value={settings.timezone} onChange={(e) => change({ timezone: e.target.value })} className="field mt-3 min-h-12">
            {[...new Set(["Europe/Athens", "Europe/Madrid", settings.timezone, ...props.timezones])].map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}
          </select>
        </section>

        <Reminders initial={props.reminders} lastSent={props.lastSent} />
        <ExportData today={today} />

        <section aria-labelledby="phone" className="card">
          <SectionTitle id="phone" icon={Smartphone} colour="#8A6000">On my <em>home screen</em></SectionTitle>
          <p className="mt-3"><strong>iPhone:</strong> open the board in Safari, tap Share, then <strong>Add to Home Screen</strong>.</p>
          <p className="mt-2"><strong>Android:</strong> open it in Chrome, tap the three dots, then <strong>Add to home screen</strong> or <strong>Install app</strong>.</p>
          <p className="mt-2 italic">On an iPhone the app asks you to log in once more. Type the code from the email instead of tapping its link.</p>
        </section>
      </div>
    </>
  );
}

type Reading<T> = (text: string) => { value: T } | { problem: string };
const money = (least: number): Reading<number> => (text) => {
  const cents = parseEuros(text);
  return cents === null || cents < least ? { problem: "Type an amount, for example 6500 or 6500.50." } : { value: cents };
};
const date: Reading<Day> = (text) => (isDay(text) ? { value: text } : { problem: "Choose a date." });
const count: Reading<number> = (text) =>
  /^\d{1,4}$/.test(text.trim()) && Number(text) > 0 ? { value: Number(text) } : { problem: "Type a whole number, 1 or more." };

/** A box that saves itself once what I typed makes sense. */
function Box<T>({ label, value, type = "text", read, onChange }: {
  label: string; value: string; type?: "text" | "date"; read: Reading<T>; onChange: (value: T) => void;
}) {
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  const shown = typed ?? value;
  const result = read(shown);
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="font-semibold">{label}</label>
      <input id={id} type={type} inputMode={type === "text" ? "decimal" : undefined} value={shown} aria-describedby={`${id}p`}
        onChange={(e) => {
          setTyped(e.target.value);
          const next = read(e.target.value);
          if ("value" in next) onChange(next.value);
        }}
        onBlur={() => { if ("value" in result) setTyped(null); }}
        className="field mt-2 min-h-12 min-w-0 appearance-none" />
      <p id={`${id}p`} role="alert" className="text-sm font-semibold text-[#A3122A]">{"problem" in result && `Not saved yet. ${result.problem}`}</p>
    </div>
  );
}

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className="flex min-h-12 shrink-0 items-center gap-2">
      <span className="w-7 text-right text-sm font-bold">{on ? "On" : "Off"}</span>
      <span aria-hidden className={`flex h-8 w-14 items-center rounded-full border border-plum p-1 ${on ? "justify-end bg-plum" : "bg-white"}`}>
        <span className={`size-6 rounded-full ${on ? "bg-white" : "bg-plum"}`} />
      </span>
    </button>
  );
}

function Habits({ habits: initial, ready }: { habits: Habit[]; ready: boolean }) {
  const saver = useSaver();
  const habits = useRows("habits", initial, habitId).sort((a, b) => a.sort_order - b.sort_order);
  const [open, setOpen] = useState<string | null>(null);
  const active = habits.filter((h) => !h.archived_at);
  const stopped = habits.filter((h) => h.archived_at);
  const put = (habit: Habit, delay = 0) => saver.put("habits", habit.id, habit, delay);
  const essentials = active.filter((h) => h.is_essential);
  const groups = [
    { name: "Essentials", list: essentials, empty: "No essentials chosen, so no days are being scored." },
    { name: "Bonus habits", list: active.filter((h) => !h.is_essential), empty: "No bonus habits." },
  ];

  return (
    <section aria-labelledby="habits" className="card">
      <SectionTitle id="habits" icon={ListChecks} colour="#B23A12">My <em>habits</em></SectionTitle>
      <p className="mt-3">
        Only essentials are scored.{" "}
        {ready ? "If you change them, past days keep the essentials you had then." : <strong>Until you finish the reminders setup below, changing an essential also changes past scores.</strong>}
      </p>
      {groups.map(({ name, list, empty }) => (
        <div key={name} className="mt-5">
          <h3 className="font-head text-lg font-semibold italic">{name} ({list.length})</h3>
          {list.length === 0 && <p className="mt-2">{empty}</p>}
          <ul className="divide-y divide-line">
            {list.map((h) => (
              <li key={h.id} className="py-1">
                <button aria-expanded={open === h.id} onClick={() => setOpen(open === h.id ? null : h.id)} className="flex min-h-14 w-full items-center gap-3 text-left">
                  <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full text-white" style={{ background: AREA_COLOURS[h.area].main }}>
                    <HabitIcon stored={h.emoji} strokeWidth={1.5} className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1"><span className="block leading-snug font-semibold">{h.name}</span><span className="text-sm italic">{h.area}</span></span>
                  {open === h.id ? <ChevronUp aria-hidden className="size-5" /> : <ChevronDown aria-hidden className="size-5" />}
                </button>
                {open === h.id && (
                  <div className="my-2 rounded-2xl border border-line bg-cream p-4">
                    <HabitFields habit={h} onChange={(part) => put({ ...h, ...part }, "name" in part ? 700 : 0)} />
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button onClick={() => setOpen(null)} className="min-h-12 rounded-full bg-plum px-6 font-semibold text-white">Done</button>
                      <button onClick={() => { put({ ...h, archived_at: new Date().toISOString() }); setOpen(null); }}
                        className="min-h-12 rounded-full border border-plum bg-white px-5 font-semibold">Stop tracking</button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {stopped.length > 0 && (
        <div className="mt-5">
          <h3 className="font-head text-lg font-semibold italic">No longer tracked ({stopped.length})</h3>
          <p className="text-sm">Everything you ticked is kept.</p>
          <ul className="divide-y divide-line">
            {stopped.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0">{h.name}</span>
                <button onClick={() => put({ ...h, archived_at: null })} aria-label={`Bring back ${h.name}`} className="min-h-11 shrink-0 rounded-full border border-plum px-4 font-semibold">Bring back</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <AddHabit onAdd={(habit) => put({ ...habit, sort_order: habits.reduce((max, h) => Math.max(max, h.sort_order), 0) + 1 })} />
    </section>
  );
}

type Fields = Pick<Habit, "name" | "area" | "is_essential">;

function HabitFields({ habit, onChange }: { habit: Fields; onChange: (part: Partial<Fields>) => void }) {
  const id = useId();
  const [name, setName] = useState(habit.name);
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={`${id}n`} className="font-semibold">Habit</label>
        <input id={`${id}n`} value={name} onChange={(e) => { setName(e.target.value); if (e.target.value.trim()) onChange({ name: e.target.value }); }} className="field mt-2 min-h-12" />
        <p role="alert" className="text-sm font-semibold text-[#A3122A]">{!name.trim() && "Write the habit first."}</p>
      </div>
      <div>
        <label htmlFor={`${id}a`} className="font-semibold">Life area</label>
        <select id={`${id}a`} value={habit.area} onChange={(e) => onChange({ area: e.target.value })} className="field mt-2 min-h-12">
          {HABIT_AREAS.map((a) => <option key={a}>{a}</option>)}
        </select>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span aria-hidden className="font-semibold">Essential</span>
        <Switch label="Essential" on={habit.is_essential} onChange={(is_essential) => onChange({ is_essential })} />
      </div>
    </div>
  );
}

const BLANK: Fields = { name: "", area: "Morning", is_essential: false };

function AddHabit({ onAdd }: { onAdd: (habit: Habit) => void }) {
  const [draft, setDraft] = useState<Fields | null>(null);
  function add(event: FormEvent) {
    event.preventDefault();
    if (!draft?.name.trim()) return;
    onAdd({ ...draft, name: draft.name.trim(), id: crypto.randomUUID(), emoji: "", sort_order: 0, archived_at: null });
    setDraft(null);
  }
  if (!draft) return (
    <button onClick={() => setDraft(BLANK)} className="mt-5 flex min-h-12 items-center gap-2 rounded-full border border-plum px-5 font-semibold">
      <Plus aria-hidden strokeWidth={1.75} className="size-5" />Add a habit
    </button>
  );
  return (
    <form onSubmit={add} aria-label="Add a habit" className="mt-5 rounded-2xl border border-line bg-cream p-4">
      <HabitFields habit={draft} onChange={(part) => setDraft({ ...draft, ...part })} />
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="min-h-12 rounded-full bg-plum px-6 font-semibold text-white">Add habit</button>
        <button type="button" onClick={() => setDraft(null)} className="min-h-12 rounded-full border border-plum bg-white px-5 font-semibold">Not now</button>
      </div>
    </form>
  );
}

const TIMES = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`);
const clock = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
};
const RESULTS: Record<string, string> = {
  "sent": "Sent. Look in your inbox, and in spam if it isn't there.",
  "no-key": "Your email key isn't on the site yet. Add RESEND_API_KEY in Vercel, then redeploy.",
  "bad-key": "Resend did not accept the key. Check RESEND_API_KEY in Vercel, then redeploy.",
  "wrong-address": "Resend only writes to the address you signed up with. Your Resend account must use the same email as this board.",
  "failed": "That didn't work. Check your internet and try again in a minute.",
};

function Reminders({ initial, lastSent }: { initial: ReminderSetting[] | null; lastSent: Record<string, Day> }) {
  const saver = useSaver();
  const rows = useRows("reminder_settings", initial ?? [], kindOf);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function test() {
    setBusy(true);
    setMessage("Sending…");
    const result = await fetch("/api/reminders/test", { method: "POST" }).then((r) => r.json()).then((r) => r.result as string).catch(() => "failed");
    setMessage(RESULTS[result] ?? RESULTS.failed);
    setBusy(false);
  }

  return (
    <section aria-labelledby="reminders" className="card">
      <SectionTitle id="reminders" icon={Bell} colour="#55198A">Email <em>reminders</em></SectionTitle>
      {!initial ? (
        <p className="mt-3"><strong>One step left:</strong> paste the file <em>setup-2.sql</em> into Supabase to switch reminders on. The README explains how.</p>
      ) : (
        <>
          <p className="mt-3">They only ever go to your own login email.</p>
          <ul className="mt-2 divide-y divide-line">
            {REMINDERS.map(({ kind, label, when }) => {
              const row = rows.find((r) => r.kind === kind);
              if (!row) return null;
              return (
                <li key={kind} className="py-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="min-w-0"><span className="block font-semibold">{label}</span><span className="text-sm italic">{when}</span></p>
                    <Switch label={label} on={row.enabled} onChange={(enabled) => saver.put("reminder_settings", kind, { ...row, enabled })} />
                  </div>
                  {row.enabled && (
                    <select aria-label={`Time for ${label}`} value={row.send_at.slice(0, 5)} className="field mt-2 min-h-12"
                      onChange={(e) => saver.put("reminder_settings", kind, { ...row, send_at: e.target.value })}>
                      {TIMES.map((t) => <option key={t} value={t}>{clock(t)}</option>)}
                    </select>
                  )}
                  {lastSent[kind] && <p className="mt-2 text-sm italic">Last sent {formatDay(lastSent[kind], { weekday: "long", day: "numeric", month: "long" })}</p>}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <button disabled={busy} onClick={() => void test()} className="mt-3 min-h-12 rounded-full border border-plum px-5 font-semibold disabled:opacity-60">Send me a test email</button>
      <p role="status" className="mt-3 font-semibold">{message}</p>
    </section>
  );
}
