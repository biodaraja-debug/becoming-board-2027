"use client";

import { CalendarDays, Check, ChevronLeft, ChevronRight, CircleHelp, ListChecks, Trophy } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { RowsSaveBar, useRows, useSaver, useToday } from "@/components/Rows";
import { SectionTitle } from "@/components/SectionTitle";
import { StepButton } from "@/components/StepButton";
import { addDays, formatDay, type Day } from "@/lib/dates";
import { comingSunday, emptyWeek, FIRST_SUNDAY, reviewSunday, WEEK_QUESTIONS, weekScore, type WeekReview } from "@/lib/reviews";

const OCHRE = "#8A6000";
const weekId = (w: WeekReview) => w.sunday;
const long = (day: Day) => formatDay(day, { weekday: "long", day: "numeric", month: "long" });

export function WeeklyBoard(props: { timezone: string; today: Day; weeks: WeekReview[] }) {
  const saver = useSaver();
  const today = useToday(props.timezone, props.today);
  const weeks = useRows("weekly_reviews", props.weeks, weekId).sort((a, b) => b.sunday.localeCompare(a.sunday));
  const [picked, setPicked] = useState<Day | null>(null);
  const sunday = picked ?? reviewSunday(today);
  const week = weeks.find((w) => w.sunday === sunday) ?? emptyWeek(sunday);
  const change = (part: Partial<WeekReview>, delay = 0) => saver.put("weekly_reviews", sunday, { ...week, ...part }, delay);

  return (
    <>
      <PageHeader of="weekly" title={<>My Sunday <em>Review</em></>}>
        <p className="mt-2 italic">Every Sunday at 7 pm: 30 minutes, honest answers.</p>
        <div className="mt-4 flex items-center gap-2">
          <StepButton label="Previous week" icon={ChevronLeft} disabled={sunday <= FIRST_SUNDAY} onClick={() => setPicked(addDays(sunday, -7))} />
          <div className="min-w-0 flex-1 text-center" aria-live="polite">
            <p className="font-head text-xl leading-tight font-semibold">{long(sunday)}</p>
            <p className="italic">{sunday > today ? "This week, still going" : sunday === today ? "Today" : "The week that ended"}</p>
          </div>
          <StepButton label="Next week" icon={ChevronRight} disabled={sunday >= comingSunday(today)} onClick={() => setPicked(addDays(sunday, 7))} />
        </div>
      </PageHeader>
      <RowsSaveBar />
      <div className="space-y-5 px-4 pt-3 lg:px-0">
        <section aria-labelledby="did-i" className="card">
          <div className="flex items-center justify-between gap-3">
            <SectionTitle id="did-i" icon={ListChecks} colour={OCHRE}>This week, <em>did I…</em></SectionTitle>
            <p className="font-title text-4xl font-medium whitespace-nowrap" aria-live="polite">
              {weekScore(week)} <span className="text-xl italic">of {WEEK_QUESTIONS.length}</span>
            </p>
          </div>
          <p className="mt-2 italic">Tap each one that is a yes.</p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {WEEK_QUESTIONS.map(({ field, question }) => {
              const yes = week[field];
              return (
                <li key={field}>
                  <button aria-pressed={yes} onClick={() => change({ [field]: !yes })}
                    className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border px-4 text-left leading-snug font-medium ${yes ? "pop text-white" : "border-line bg-white"}`}
                    style={yes ? { background: OCHRE, borderColor: OCHRE } : undefined}>
                    <span className="min-w-0 flex-1">{question}</span>
                    <span aria-hidden className={`flex h-9 w-16 shrink-0 items-center justify-center gap-1 rounded-full border text-sm font-bold ${yes ? "border-white bg-white text-plum" : "border-plum"}`}>
                      {yes ? <><Check strokeWidth={2.5} className="size-4" />Yes</> : "No"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <ThreeLines id="wins" icon={Trophy} colour="#0B6B50" title={<>My three biggest <em>wins</em></>} label="Win"
          values={[week.win_1, week.win_2, week.win_3]} onChange={(i, text) => change({ [`win_${i}`]: text }, 700)} />

        <section className="card">
          <SectionTitle icon={CircleHelp} colour="#55198A">
            <label htmlFor="failed">What did I fail to do, <em>and why?</em></label>
          </SectionTitle>
          <p className="mt-2 italic">A signal to investigate, not an excuse to punish myself.</p>
          <textarea id="failed" rows={3} value={week.failed} onChange={(e) => change({ failed: e.target.value }, 700)}
            className="field font-head mt-3 field-sizing-content min-h-28 text-lg leading-8 italic" />
        </section>

        <ThreeLines id="next" icon={CalendarDays} colour="#1F3F9E" title={<>My three priorities <em>for next week</em></>} label="Priority"
          values={[week.next_1, week.next_2, week.next_3]} onChange={(i, text) => change({ [`next_${i}`]: text }, 700)} />

        <section aria-labelledby="past" className="card">
          <SectionTitle id="past" icon={CalendarDays} colour="#9E1B50">My <em>weeks</em></SectionTitle>
          {weeks.length === 0 ? <p className="mt-3 italic">Your first review will appear here.</p> : (
            <ul className="mt-3 divide-y divide-line">
              {weeks.map((w) => (
                <li key={w.sunday}>
                  <button aria-current={w.sunday === sunday || undefined} onClick={() => { setPicked(w.sunday); scrollTo({ top: 0 }); }}
                    className="flex min-h-14 w-full items-center justify-between gap-3 text-left">
                    <span className={w.sunday === sunday ? "font-bold" : ""}>{formatDay(w.sunday, { day: "numeric", month: "long" })}</span>
                    <span><strong>{weekScore(w)}</strong> <em>of {WEEK_QUESTIONS.length}</em></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function ThreeLines({ id, icon, colour, title, label, values, onChange }: {
  id: string; icon: typeof Trophy; colour: string; title: React.ReactNode; label: string;
  values: string[]; onChange: (number: number, text: string) => void;
}) {
  return (
    <section aria-labelledby={id} className="card">
      <SectionTitle id={id} icon={icon} colour={colour}>{title}</SectionTitle>
      <ol className="mt-4 space-y-3">
        {values.map((value, i) => (
          <li key={i} className="flex items-center gap-3">
            <span aria-hidden className="font-title w-6 text-center text-3xl italic">{i + 1}</span>
            <textarea aria-label={`${label} ${i + 1}`} rows={1} value={value} onChange={(e) => onChange(i + 1, e.target.value)}
              className="field field-sizing-content min-w-0 resize-none text-lg" />
          </li>
        ))}
      </ol>
    </section>
  );
}
