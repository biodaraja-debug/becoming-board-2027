"use client";

import {
  Check, ChevronDown, ChevronLeft, ChevronRight, Flower2, NotebookPen, PenLine, Sprout, Star, TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Butterfly } from "@/components/Butterfly";
import { Celebration } from "@/components/Celebration";
import { PageHeader } from "@/components/PageHeader";
import { essentialsDone } from "@/lib/calc";
import { addDays, BOARD_START, formatDay, isDay, todayIn, type Day } from "@/lib/dates";
import {
  DaySaver, EMPTY_TEXTS, unsavedKey,
  type DayBackend, type DayData, type SaveStatus, type TextField,
} from "@/lib/daySaver";
import { HabitIcon } from "@/lib/habitIcons";
import { createClient } from "@/lib/supabase/client";
import { AREA_COLOURS } from "@/lib/theme";

export type Habit = { id: string; emoji: string; name: string; area: string; is_essential: boolean };

const FIRST_DAY: Day = "2026-12-01"; // December 2026 is open for practice; it never counts.
const JOURNAL: { field: TextField; question: string }[] = [
  { field: "courage", question: "What did I do today that required courage?" },
  { field: "learned", question: "What did I learn about myself today?" },
];

type Client = ReturnType<typeof createClient>;

function backendFor(supabase: Client): DayBackend {
  const check = ({ error }: { error: unknown }) => {
    if (error) throw error;
  };
  return {
    saveTexts: async (day, texts) =>
      check(await supabase.from("daily_entries").upsert({ day, ...texts }, { onConflict: "user_id,day" })),
    addTicks: async (day, ids) =>
      check(await supabase.from("habit_ticks").upsert(
        ids.map((habit_id) => ({ day, habit_id })),
        { onConflict: "user_id,day,habit_id", ignoreDuplicates: true },
      )),
    removeTicks: async (day, ids) =>
      check(await supabase.from("habit_ticks").delete().eq("day", day).in("habit_id", ids)),
  };
}

async function fetchDay(supabase: Client, day: Day): Promise<DayData> {
  const [entry, ticks] = await Promise.all([
    supabase.from("daily_entries").select("priority_1, priority_2, priority_3, courage, learned").eq("day", day).maybeSingle(),
    supabase.from("habit_ticks").select("habit_id").eq("day", day),
  ]);
  if (entry.error || ticks.error) throw entry.error ?? ticks.error;
  return { texts: entry.data ?? EMPTY_TEXTS, ticked: ticks.data.map((t) => t.habit_id as string) };
}

export function TodayBoard({ userId, timezone, habits }: { userId: string; timezone: string; habits: Habit[] }) {
  const [today, setToday] = useState(() => todayIn(timezone));
  const [day, setDay] = useState(today);
  const [data, setData] = useState<DayData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [celebrating, setCelebrating] = useState(0);
  const [supabase] = useState(createClient);
  const saver = useRef<DaySaver | null>(null);
  const shown = useRef(day);

  const load = useCallback(async (target: Day) => {
    const edits = saver.current?.edits;
    try {
      const fresh = await fetchDay(supabase, target);
      // Ignore the answer if I have since moved to another day or typed something.
      if (shown.current !== target || saver.current?.edits !== edits) return;
      setData(saver.current?.overlay(target, fresh) ?? fresh);
      setLoadFailed(false);
    } catch {
      if (shown.current === target) setLoadFailed(true);
    }
  }, [supabase]);

  const goTo = useCallback((target: Day) => {
    if (target === shown.current) return;
    void saver.current?.flush();
    shown.current = target;
    setDay(target);
    setData(null);
    setLoadFailed(false);
    setCelebrating(0);
    void load(target);
  }, [load]);

  useEffect(() => {
    let store: Storage | null = null;
    try { store = window.localStorage; } catch { /* storage blocked */ }
    const current = new DaySaver(backendFor(supabase), store, unsavedKey(userId), setStatus);
    saver.current = current;
    void current.flush();
    void load(shown.current);

    const save = () => void current.flush();
    const onVisible = () => {
      save();
      if (document.visibilityState !== "visible") return;
      // Coming back the next morning should open the new day.
      const now = todayIn(timezone);
      setToday((before) => {
        if (before !== now && shown.current === before) queueMicrotask(() => goTo(now));
        return now;
      });
      void load(shown.current);
    };
    window.addEventListener("online", save);
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", save);
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", onVisible);
      void current.flush();
      current.stop();
    };
  }, [supabase, userId, timezone, load, goTo]);

  const essentials = habits.filter((h) => h.is_essential);
  const bonuses = habits.filter((h) => !h.is_essential);
  const ticked = new Set(data?.ticked);
  const done = essentialsDone(essentials.map((h) => h.id), ticked);
  const extras = bonuses.filter((h) => ticked.has(h.id)).length;
  const isToday = day === today;

  function toggle(habit: Habit) {
    if (!data) return;
    const on = !ticked.has(habit.id);
    saver.current?.setTick(day, habit.id, on);
    setData({ ...data, ticked: on ? [...data.ticked, habit.id] : data.ticked.filter((id) => id !== habit.id) });
    if (on && habit.is_essential && done + 1 === essentials.length) setCelebrating((n) => n + 1);
  }

  function write(field: TextField, value: string) {
    if (!data) return;
    saver.current?.setText(day, field, value);
    setData({ ...data, texts: { ...data.texts, [field]: value } });
  }

  return (
    <>
      <PageHeader of="today" title={<>My Daily <em>Becoming</em></>}>
        <div className="mt-4 flex items-center gap-2">
          <DayButton label="Previous day" onClick={() => goTo(addDays(day, -1))} disabled={day <= FIRST_DAY} icon={ChevronLeft} />
          <div className="min-w-0 flex-1 text-center">
            <p className="font-head text-xl leading-tight font-semibold">{formatDay(day, { weekday: "long", day: "numeric", month: "long" })}</p>
            <p className="italic">{isToday ? "Today" : "Editing a past day"}</p>
          </div>
          <DayButton label="Next day" onClick={() => goTo(addDays(day, 1))} disabled={day >= today} icon={ChevronRight} />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
          <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
            Pick a day
            <input type="date" value={day} min={FIRST_DAY} max={today}
              onChange={(e) => {
                const picked = e.target.value;
                if (isDay(picked) && picked >= FIRST_DAY && picked <= today) goTo(picked);
              }}
              className="min-h-11 rounded-xl bg-white px-3 text-base text-plum" />
          </label>
          {!isToday && (
            <button onClick={() => goTo(today)} className="min-h-11 rounded-full bg-plum px-4 font-semibold text-white">
              Back to today
            </button>
          )}
        </div>
      </PageHeader>

      <SaveBar status={status} onRetry={() => void saver.current?.flush()} />

      <div className="space-y-5 px-4 pt-3 lg:px-0">
        {day < BOARD_START && (
          <p className="card flex items-center gap-3">
            <Sprout aria-hidden strokeWidth={1.5} className="size-6 shrink-0" />
            <span><strong>This is a practice day.</strong> <em>Your essentials start counting on 1 January 2027.</em></span>
          </p>
        )}

        {!data ? (
          <div className="card text-center" role="status">
            {loadFailed ? (
              <>
                <p className="font-bold">I couldn&rsquo;t load this day. Your entries are safe.</p>
                <button onClick={() => { setLoadFailed(false); void load(day); }}
                  className="mt-4 min-h-12 rounded-full bg-plum px-6 font-semibold text-white">Try again</button>
              </>
            ) : (
              <p className="font-bold">Opening your day…</p>
            )}
          </div>
        ) : (
          <>
            <section aria-labelledby="essentials" className="card">
              <div className="flex items-center justify-between gap-3">
                <SectionTitle id="essentials" icon={Star} colour="#B23A12">My <em>essentials</em></SectionTitle>
                <p className="font-title text-4xl font-medium whitespace-nowrap" aria-live="polite">
                  {done} <span className="text-xl italic">of {essentials.length}</span>
                </p>
              </div>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {essentials.map((h) => (
                  <li key={h.id}><HabitButton habit={h} on={ticked.has(h.id)} onToggle={() => toggle(h)} big /></li>
                ))}
              </ul>
              {essentials.length > 0 && done === essentials.length && (
                <p className="font-head mt-5 text-center text-xl font-semibold italic" role="status">
                  <Butterfly className="mx-auto mb-2 size-9 text-[#B23A12]" />
                  All your essentials are done. I kept my promise to myself.
                </p>
              )}
            </section>

            <section aria-labelledby="priorities" className="card">
              <SectionTitle id="priorities" icon={PenLine} colour="#8A6000">My three <em>priorities</em></SectionTitle>
              <ol className="mt-4 space-y-3">
                {(["priority_1", "priority_2", "priority_3"] as const).map((field, i) => (
                  <li key={field} className="flex items-center gap-3">
                    <span aria-hidden className="font-title w-6 text-center text-3xl italic">{i + 1}</span>
                    <input aria-label={`Priority ${i + 1}`} value={data.texts[field]}
                      onChange={(e) => write(field, e.target.value)} className="field min-w-0 text-lg" />
                  </li>
                ))}
              </ol>
            </section>

            <details className="card group">
              <summary className="flex min-h-11 list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <span>
                  <SectionTitle icon={Flower2} colour="#9E1B50">Bonus <em>habits</em></SectionTitle>
                  <span className="mt-2 block italic">
                    {extras === 0 ? "Extras for the days they fit" : `${extras} extra ${extras === 1 ? "win" : "wins"} ${isToday ? "today" : "that day"}`}
                  </span>
                </span>
                <ChevronDown aria-hidden strokeWidth={1.5} className="size-7 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {bonuses.map((h) => (
                  <li key={h.id}><HabitButton habit={h} on={ticked.has(h.id)} onToggle={() => toggle(h)} /></li>
                ))}
              </ul>
            </details>

            <section aria-labelledby="journal" className="card">
              <SectionTitle id="journal" icon={NotebookPen} colour="#55198A">My <em>journal</em></SectionTitle>
              {JOURNAL.map(({ field, question }) => (
                <div key={field} className="mt-4">
                  <label htmlFor={field} className="font-head text-lg font-semibold">{question}</label>
                  <textarea id={field} rows={3} value={data.texts[field]} onChange={(e) => write(field, e.target.value)}
                    className="field font-head mt-2 field-sizing-content min-h-28 text-lg leading-8 italic" />
                </div>
              ))}
            </section>
          </>
        )}
      </div>
      {celebrating > 0 && <Celebration key={celebrating} />}
    </>
  );
}

function SectionTitle({ id, icon: Icon, colour, children }: { id?: string; icon: LucideIcon; colour: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="font-head flex items-center gap-3 text-2xl font-semibold">
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full text-white" style={{ background: colour }}>
        <Icon strokeWidth={1.5} className="size-5" />
      </span>
      <span>{children}</span>
    </h2>
  );
}

function DayButton({ label, icon: Icon, ...rest }: { label: string; icon: LucideIcon; onClick: () => void; disabled: boolean }) {
  return (
    <button aria-label={label} {...rest}
      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-plum disabled:opacity-40">
      <Icon aria-hidden strokeWidth={1.5} className="size-6" />
    </button>
  );
}

function HabitButton({ habit, on, onToggle, big }: { habit: Habit; on: boolean; onToggle: () => void; big?: boolean }) {
  const colour = AREA_COLOURS[habit.area];
  return (
    <button aria-pressed={on} onClick={onToggle}
      style={{ background: on ? colour.main : "white", color: on ? "white" : undefined, borderColor: on ? colour.main : undefined }}
      className={`flex w-full items-center gap-3 rounded-2xl border border-line px-4 text-left ${big ? "min-h-20 text-lg font-semibold" : "min-h-16 font-medium"} ${on ? "pop" : ""}`}>
      <span aria-hidden style={{ background: on ? "white" : colour.tint, color: colour.main }}
        className={`flex shrink-0 items-center justify-center rounded-full ${big ? "size-12" : "size-10"}`}>
        <HabitIcon stored={habit.emoji} strokeWidth={1.5} className={big ? "size-6" : "size-5"} />
      </span>
      <span className="min-w-0 flex-1 leading-snug">{habit.name}</span>
      <span aria-hidden
        className={`flex size-8 shrink-0 items-center justify-center rounded-full border ${on ? "border-white bg-white text-plum" : "border-plum bg-white"}`}>
        {on && <Check strokeWidth={2.5} className="size-4" />}
      </span>
    </button>
  );
}

function SaveBar({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  return (
    <div className="sticky top-0 z-10 flex min-h-12 items-center justify-center px-4 pt-2" role="status">
      {status === "error" ? (
        <div className="flex w-full items-center gap-3 rounded-2xl border border-[#A3122A] bg-white px-4 py-2">
          <TriangleAlert aria-hidden strokeWidth={1.75} className="size-6 shrink-0 text-[#A3122A]" />
          <p className="flex-1 text-sm font-semibold">Not saved yet. What you typed is kept on this device, and I&rsquo;ll keep trying.</p>
          <button onClick={onRetry} className="min-h-11 rounded-full bg-plum px-4 text-sm font-semibold text-white">Try now</button>
        </div>
      ) : status !== "idle" && (
        <p className="flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-1 text-sm font-semibold">
          {status === "saving" ? "Saving…" : <><Check aria-hidden strokeWidth={2.5} className="size-4" />Saved</>}
        </p>
      )}
    </div>
  );
}
