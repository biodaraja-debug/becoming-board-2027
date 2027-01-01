"use client";

import { ChevronDown, Compass } from "lucide-react";
import { useState } from "react";
import { Celebration } from "@/components/Celebration";
import { Donut } from "@/components/Donut";
import { GoalMonths } from "@/components/GoalMonths";
import { rowId } from "@/components/GoalsBoard";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { RowsSaveBar, useRows, useSaver, useToday } from "@/components/Rows";
import { SectionTitle } from "@/components/SectionTitle";
import { Tile } from "@/components/Tile";
import { formatEuros, type Tick } from "@/lib/calc";
import type { Application } from "@/lib/career";
import type { Day } from "@/lib/dates";
import {
  countStatuses, currentQuarter, quarterFacts, QUARTERS,
  type Goal, type GoalHistory, type GoalStatus, type QuarterReview,
} from "@/lib/goals";
import type { Transaction } from "@/lib/money";

/** Checked so each pair can be told apart by people with colour blindness. Grey means waiting. */
export const GOAL_STATUS_COLOUR: Record<GoalStatus, string> = {
  "Done": "#0F7A5C", "In progress": "#3457C4", "Restrategise": "#C4501F", "Not started": "#8E7F9B",
};
const ORDER: GoalStatus[] = ["Done", "In progress", "Restrategise", "Not started"];
const QUESTIONS = [
  { field: "achieved", question: "What have I achieved?" },
  { field: "how_near", question: "How near am I to my final goal?" },
  { field: "restrategise", question: "What will I restrategise?" },
] as const;
const reviewId = (r: QuarterReview) => String(r.quarter);

export function QuartersBoard(props: {
  timezone: string; startingCents: number; today: Day; goals: Goal[]; history: GoalHistory[]; reviews: QuarterReview[];
  transactions: Transaction[]; applications: Application[]; ticks: Tick[]; essentialIds: string[];
}) {
  const saver = useSaver();
  const today = useToday(props.timezone, props.today);
  const goals = useRows("goals", props.goals, rowId);
  const history = useRows("goal_history", props.history, rowId);
  const reviews = useRows("quarter_reviews", props.reviews, reviewId);
  const transactions = useRows("transactions", props.transactions, rowId);
  const applications = useRows("applications", props.applications, rowId);
  const [opened, setOpened] = useState<Record<number, boolean>>({});
  const [celebrating, setCelebrating] = useState(0);
  const [notice, setNotice] = useState("");

  return (
    <>
      <PageHeader of="quarters" title={<>My Quarterly <em className="whitespace-nowrap">Look-Back</em></>}>
        <p className="mt-2 italic">Every three months: what have I achieved, how near am I, and do I need to restrategise?</p>
      </PageHeader>
      <RowsSaveBar />
      <div className="space-y-5 px-4 pt-3 lg:px-0">
        {QUARTERS.map((q) => {
          const facts = quarterFacts(q.quarter, today, { ...props, goals, transactions, applications });
          const mine = goals.filter((g) => g.quarter === q.quarter);
          const waiting = mine.filter((g) => g.status !== "Done");
          const counts = countStatuses(mine);
          const review = reviews.find((r) => r.quarter === q.quarter) ?? { quarter: q.quarter, achieved: "", how_near: "", restrategise: "" };
          const open = opened[q.quarter] ?? q.quarter === currentQuarter(today);
          const soFar = facts.finished ? "" : " so far";
          return (
            <section key={q.quarter} aria-labelledby={`q${q.quarter}`} className="card">
              <button aria-expanded={open} onClick={() => setOpened({ ...opened, [q.quarter]: !open })}
                className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
                <span>
                  <SectionTitle id={`q${q.quarter}`} icon={Compass} colour={q.colour}>Q{q.quarter} <em>{q.months}</em></SectionTitle>
                  <span className="mt-2 block"><strong>{q.name}:</strong> <em>{q.focus}</em></span>
                </span>
                <ChevronDown aria-hidden strokeWidth={1.5} className={`size-7 shrink-0 ${open ? "rotate-180" : ""}`} />
              </button>
              {open && (
                <>
                  <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <Tile label="Goals done" value={`${facts.done} of ${facts.total}`} colour={q.colour} />
                    <Tile label={facts.finished ? "Savings at the end" : `Savings${facts.begun ? soFar : " at the end"}`} colour={q.colour}
                      value={facts.savings === null ? "Not there yet" : formatEuros(facts.savings)} />
                    <Tile label="Applications sent" value={String(facts.sent)} colour={q.colour} />
                    <Tile label={`Essentials kept${facts.begun ? soFar : ""}`} colour={q.colour}
                      value={facts.essentials === null ? (facts.begun ? "Nothing yet" : "Not there yet") : `${Math.round(facts.essentials * 100)}%`} />
                  </div>

                  <h3 className="font-head mt-6 mb-3 text-xl font-semibold">Goals <em>by status</em></h3>
                  <Donut centre={`${facts.done} of ${facts.total}`} caption="goals done" empty="No goals in this quarter yet."
                    slices={ORDER.map((status) => ({ name: status, colour: GOAL_STATUS_COLOUR[status], value: counts.find((c) => c.status === status)!.count }))} />

                  <h3 className="font-head mt-6 text-xl font-semibold">My <em>look-back</em></h3>
                  {QUESTIONS.map(({ field, question }) => (
                    <div key={field} className="mt-4">
                      <label htmlFor={`${field}${q.quarter}`} className="font-head text-lg font-semibold">{question}</label>
                      <textarea id={`${field}${q.quarter}`} rows={3} value={review[field]}
                        onChange={(e) => saver.put("quarter_reviews", String(q.quarter), { ...review, [field]: e.target.value }, 700)}
                        className="field font-head mt-2 field-sizing-content min-h-24 text-lg leading-8 italic" />
                    </div>
                  ))}

                  {waiting.length > 0 && (
                    <details className="group mt-6 border-t border-line pt-4">
                      <summary className="flex min-h-11 list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                        <span className="font-head text-xl font-semibold">Goals to <em>finish or restrategise</em> ({waiting.length})</span>
                        <ChevronDown aria-hidden strokeWidth={1.5} className="size-6 shrink-0 group-open:rotate-180" />
                      </summary>
                      <GoalMonths goals={waiting} history={history} today={today} onMoved={setNotice}
                        onDone={() => setCelebrating((n) => n + 1)} />
                    </details>
                  )}
                </>
              )}
            </section>
          );
        })}
      </div>
      <Notice text={notice} onClose={() => setNotice("")} />
      {celebrating > 0 && <Celebration key={celebrating} />}
    </>
  );
}
