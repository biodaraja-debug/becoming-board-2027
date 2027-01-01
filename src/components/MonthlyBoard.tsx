"use client";

import { ChevronDown, ChevronLeft, ChevronRight, KeyRound, NotebookPen, Star, TrendingUp } from "lucide-react";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/PageHeader";
import { RowsSaveBar, useRows, useSaver, useToday } from "@/components/Rows";
import { SectionTitle } from "@/components/SectionTitle";
import { StepButton } from "@/components/StepButton";
import { formatDay, type Day } from "@/lib/dates";
import {
  emptyMonth, MONTH_AREAS, monthAverage, MONTHS, newestMonth, RATINGS, reviewMonth, type MonthArea, type MonthScore,
} from "@/lib/reviews";

const GREEN = "#0B6B50";
const monthId = (m: MonthScore) => m.month;
const name = (month: Day) => formatDay(month, { month: "long" });

export function MonthlyBoard(props: { timezone: string; today: Day; months: MonthScore[] }) {
  const saver = useSaver();
  const today = useToday(props.timezone, props.today);
  const months = useRows("monthly_scores", props.months, monthId);
  const [picked, setPicked] = useState<Day | null>(null);
  const month = picked ?? reviewMonth(today);
  const score = months.find((m) => m.month === month) ?? emptyMonth(month);
  const average = monthAverage(score);
  const at = MONTHS.indexOf(month);
  const change = (part: Partial<MonthScore>, delay = 0) => saver.put("monthly_scores", month, { ...score, ...part }, delay);

  return (
    <>
      <PageHeader of="monthly" title={<>My Monthly <em>Scorecard</em></>}>
        <p className="mt-2 italic">On the 1st of each month, rate the month that just ended from 1 to 5.</p>
        <div className="mt-4 flex items-center gap-2">
          <StepButton label="Previous month" icon={ChevronLeft} disabled={at === 0} onClick={() => setPicked(MONTHS[at - 1])} />
          <p className="font-head min-w-0 flex-1 text-center text-2xl font-semibold" aria-live="polite">{name(month)}</p>
          <StepButton label="Next month" icon={ChevronRight} disabled={month >= newestMonth(today)} onClick={() => setPicked(MONTHS[at + 1])} />
        </div>
      </PageHeader>
      <RowsSaveBar />
      <div className="space-y-5 px-4 pt-3 lg:px-0">
        <details className="card group">
          <summary className="flex min-h-11 list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <SectionTitle icon={KeyRound} colour="#8A6000">What the <em>numbers mean</em></SectionTitle>
            <ChevronDown aria-hidden strokeWidth={1.5} className="size-7 shrink-0 group-open:rotate-180" />
          </summary>
          <dl className="mt-4 space-y-2">
            {RATINGS.map(({ rating, meaning }) => (
              <div key={rating} className="flex items-baseline gap-4">
                <dt className="font-title w-5 text-center text-2xl font-semibold">{rating}</dt><dd>{meaning}</dd>
              </div>
            ))}
          </dl>
        </details>

        <section aria-labelledby="rate" className="card">
          <div className="flex items-center justify-between gap-3">
            <SectionTitle id="rate" icon={Star} colour={GREEN}>My <em>ratings</em></SectionTitle>
            <p className="text-right" aria-live="polite">
              <span className="font-title block text-4xl leading-none font-medium">{average === null ? "–" : average.toFixed(1)}</span>
              <span className="text-sm italic">average</span>
            </p>
          </div>
          <div className="mt-2 divide-y divide-line">
            {MONTH_AREAS.map(({ field, area, look }) => (
              <Rating key={`${month}${field}`} name={field} area={area} look={look} value={score[field]} onChange={(rating) => change({ [field]: rating })} />
            ))}
          </div>
          <p className="mt-4 italic">A low score is a signal to investigate, not an excuse to punish yourself.</p>
        </section>

        <section className="card">
          <SectionTitle icon={NotebookPen} colour="#55198A"><label htmlFor="notes">Notes & <em>next milestones</em></label></SectionTitle>
          <textarea id="notes" rows={4} value={score.notes} onChange={(e) => change({ notes: e.target.value }, 700)}
            className="field font-head mt-4 field-sizing-content min-h-28 text-lg leading-8 italic" />
        </section>

        <Trend months={months} />
      </div>
    </>
  );
}

function Rating({ name, area, look, value, onChange }: {
  name: string; area: string; look: string; value: number | null; onChange: (rating: number | null) => void;
}) {
  return (
    <fieldset className="py-4">
      <legend className="sr-only">{area}: {look}</legend>
      <div aria-hidden className="flex items-start justify-between gap-3">
        <p><span className="font-head block text-lg font-semibold">{area}</span><span className="text-sm italic">{look}</span></p>
      </div>
      <div className="mt-2 flex items-center gap-2">
        {[1, 2, 3, 4, 5].map((rating) => {
          const on = value === rating;
          return (
            <label key={rating} style={on ? { background: GREEN, borderColor: GREEN } : undefined}
              className={`flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-xl border text-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum ${on ? "font-bold text-white underline underline-offset-4" : "border-line bg-white font-medium"}`}>
              <input type="radio" name={name} checked={on} onChange={() => onChange(rating)} className="sr-only"
                aria-label={`${rating}, ${RATINGS.find((r) => r.rating === rating)!.meaning}`} />
              {rating}
            </label>
          );
        })}
      </div>
      {value !== null && (
        <p className="flex items-center justify-between gap-3 text-sm">
          <span className="font-semibold">{RATINGS.find((r) => r.rating === value)!.meaning}</span>
          <button onClick={() => onChange(null)} aria-label={`Clear ${area}`} className="min-h-11 px-2 underline underline-offset-4">Clear</button>
        </p>
      )}
    </fieldset>
  );
}

function Trend({ months }: { months: MonthScore[] }) {
  const [of, setOf] = useState<"average" | MonthArea>("average");
  const points = MONTHS.map((month) => {
    const row = months.find((m) => m.month === month);
    const value = row ? (of === "average" ? monthAverage(row) : row[of]) : null;
    return { month, label: formatDay(month, { month: "short" }).slice(0, 3), value };
  });
  const scored = points.filter((p) => p.value !== null);
  const title = of === "average" ? "Average" : MONTH_AREAS.find((a) => a.field === of)!.area;
  const text = (value: number) => (of === "average" ? value.toFixed(1) : String(value));

  return (
    <section aria-labelledby="trend" className="card">
      <SectionTitle id="trend" icon={TrendingUp} colour="#1F3F9E">My year <em>so far</em></SectionTitle>
      <label className="mt-4 block font-semibold">Show
        <select value={of} onChange={(e) => setOf(e.target.value as typeof of)} className="field mt-2 min-h-12">
          <option value="average">Average of all areas</option>
          {MONTH_AREAS.map((a) => <option key={a.field} value={a.field}>{a.area}</option>)}
        </select>
      </label>
      {scored.length === 0 ? <p className="py-6 text-center italic">Your trend will appear once you have rated a month.</p> : (
        <>
          <div aria-hidden className="mt-5 h-56">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 300, height: 224 }}>
              <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: -28 }} accessibilityLayer={false}>
                <CartesianGrid vertical={false} stroke="#E8DFE6" />
                <XAxis dataKey="label" interval="preserveStartEnd" tickLine={false} axisLine={{ stroke: "#75588a" }} tick={{ fill: "#2a1035", fontSize: 13 }} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tickLine={false} axisLine={false} tick={{ fill: "#2a1035", fontSize: 13 }} />
                <Tooltip isAnimationActive={false} cursor={{ stroke: "#75588a" }} content={({ active, payload }) => {
                  const point = active ? (payload?.[0]?.payload as (typeof points)[number] | undefined) : undefined;
                  return point && point.value !== null ? (
                    <p className="rounded-xl border border-line bg-white px-3 py-1.5 text-sm">{name(point.month)}: <strong>{text(point.value)}</strong></p>
                  ) : null;
                }} />
                <Line dataKey="value" stroke={GREEN} strokeWidth={2} isAnimationActive={false} connectNulls
                  dot={{ r: 5, fill: GREEN, stroke: "#ffffff", strokeWidth: 2 }} activeDot={{ r: 7, fill: GREEN, stroke: "#ffffff", strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <details className="mt-3">
            <summary className="min-h-11 font-semibold underline underline-offset-4">See the numbers</summary>
            <table className="mt-2 w-full">
              <thead><tr className="text-left text-sm"><th scope="col">Month</th><th scope="col" className="text-right">{title}</th></tr></thead>
              <tbody>
                {scored.map((p) => (
                  <tr key={p.month} className="border-t border-line"><td className="py-2">{name(p.month)}</td><td className="text-right font-bold">{text(p.value!)}</td></tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}
