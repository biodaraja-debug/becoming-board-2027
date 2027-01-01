"use client";

import { ChevronDown, Plus, Target } from "lucide-react";
import { useState } from "react";
import { Celebration } from "@/components/Celebration";
import { GoalForm } from "@/components/GoalCard";
import { GoalMonths } from "@/components/GoalMonths";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { RowsSaveBar, useRows, useToday } from "@/components/Rows";
import { SectionTitle } from "@/components/SectionTitle";
import type { Day } from "@/lib/dates";
import { AREAS, currentQuarter, GOAL_STATUSES, isOverdue, QUARTERS, type Goal, type GoalHistory } from "@/lib/goals";

export const rowId = (row: { id: string }) => row.id;

export function GoalsBoard(props: { timezone: string; today: Day; goals: Goal[]; history: GoalHistory[] }) {
  const today = useToday(props.timezone, props.today);
  const goals = useRows("goals", props.goals, rowId);
  const history = useRows("goal_history", props.history, rowId);
  const [area, setArea] = useState("All");
  const [status, setStatus] = useState("All");
  const [celebrating, setCelebrating] = useState(0);
  const [notice, setNotice] = useState("");
  const [opened, setOpened] = useState<Record<number, boolean>>({});

  // A goal I just changed stays in view, even if it no longer fits the filter.
  const [kept, setKept] = useState<string[]>([]);
  const filterBy = (set: (value: string) => void) => (value: string) => { set(value); setKept([]); };
  const filtering = area !== "All" || status !== "All";
  const shown = goals.filter((g) => kept.includes(g.id) || (area === "All" || g.area === area) && (status === "All" || g.status === status));
  const overdue = goals.filter((g) => isOverdue(g, today)).length;
  const quarter = currentQuarter(today);
  const last = goals.reduce((max, g) => Math.max(max, g.sort_order), 0);

  return (
    <>
      <PageHeader of="goals" title={<>My 2027 <em>Goals</em></>}>
        <p className="mt-2 text-xl font-semibold">{goals.filter((g) => g.status === "Done").length} of {goals.length} done</p>
        <p className="italic">Change the status as you go.</p>
      </PageHeader>
      <RowsSaveBar />
      <div className="space-y-5 px-4 pt-3 lg:px-0">
        <section aria-label="Find goals" className="card">
          <div className="grid grid-cols-2 gap-3">
            <label className="min-w-0 font-semibold">Area
              <select aria-label="Area" value={area} onChange={(e) => filterBy(setArea)(e.target.value)} className="field mt-2 min-h-12">
                {["All", ...AREAS].map((a) => <option key={a}>{a}</option>)}
              </select>
            </label>
            <label className="min-w-0 font-semibold">Status
              <select aria-label="Status" value={status} onChange={(e) => filterBy(setStatus)(e.target.value)} className="field mt-2 min-h-12">
                {["All", ...GOAL_STATUSES].map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
          </div>
          <p className="mt-3" role="status">
            {filtering ? <><strong>{shown.length}</strong> of {goals.length} goals shown.</>
              : overdue ? <><strong>{overdue} {overdue === 1 ? "goal is" : "goals are"} overdue.</strong> <em>Finish, or restrategise.</em></>
              : <em>Nothing is overdue.</em>}
          </p>
        </section>

        <details className="card group">
          <summary className="flex min-h-11 list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <SectionTitle icon={Plus} colour="#B23A12">Add <em>a goal</em></SectionTitle>
            <ChevronDown aria-hidden strokeWidth={1.5} className="size-7 shrink-0 group-open:rotate-180" />
          </summary>
          <div className="mt-5">
            <GoalForm onAdded={setNotice} blank={{ quarter, month: null, area: "Career", title: "", deadline: null, status: "Not started", notes: "", sort_order: last + 1 }} />
          </div>
        </details>


        {QUARTERS.map((q) => {
          const all = goals.filter((g) => g.quarter === q.quarter);
          const list = shown.filter((g) => g.quarter === q.quarter);
          const open = filtering ? list.length > 0 : opened[q.quarter] ?? q.quarter === quarter;
          if (filtering && !list.length) return null;
          return (
            <section key={q.quarter} aria-labelledby={`q${q.quarter}`} className="card">
              <button aria-expanded={open} disabled={filtering} onClick={() => setOpened({ ...opened, [q.quarter]: !open })}
                className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
                <span>
                  <SectionTitle id={`q${q.quarter}`} icon={Target} colour={q.colour}>Q{q.quarter} <em>{q.months}</em></SectionTitle>
                  <span className="mt-2 block">{all.filter((g) => g.status === "Done").length} of {all.length} done</span>
                </span>
                {!filtering && <ChevronDown aria-hidden strokeWidth={1.5} className={`size-7 shrink-0 ${open ? "rotate-180" : ""}`} />}
              </button>
              {open && (
                <>
                  <p className="mt-2"><strong>{q.name}:</strong> <em>{q.focus}</em></p>
                  {list.length === 0 && <p className="mt-4 italic">No goals here yet. Add one above when you are ready.</p>}
                  <GoalMonths goals={list} history={history} today={today} onMoved={setNotice} onStatus={(id) => setKept([...kept, id])}
                    onDone={() => setCelebrating((n) => n + 1)} />
                </>
              )}
            </section>
          );
        })}
        {filtering && shown.length === 0 && (
          <div className="card text-center">
            <p className="font-head text-xl font-semibold">No goals match</p>
            <button onClick={() => { setArea("All"); setStatus("All"); setKept([]); }} className="mt-4 min-h-12 rounded-full bg-plum px-6 font-semibold text-white">Show all goals</button>
          </div>
        )}
      </div>
      <Notice text={notice} onClose={() => setNotice("")} />
      {celebrating > 0 && <Celebration key={celebrating} />}
    </>
  );
}
