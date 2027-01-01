"use client";

import {
  BriefcaseBusiness, ChevronUp, CircleAlert, CircleCheckBig, Coins, Flower2, History, PiggyBank, Plane, Trash2,
  type LucideIcon,
} from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Choices } from "@/components/Choices";
import { useSaver } from "@/components/Rows";
import { formatDay, isDay, type Day } from "@/lib/dates";
import {
  AREAS, GOAL_STATUSES, isOverdue, monthFor, QUARTERS, restrategise,
  type Goal, type GoalHistory, type GoalStatus,
} from "@/lib/goals";

const RED = "#A3122A";
export const AREA: Record<string, { icon: LucideIcon; colour: string }> = {
  Immigration: { icon: Plane, colour: "#0A6570" }, Career: { icon: BriefcaseBusiness, colour: "#2A50B0" },
  Finance: { icon: PiggyBank, colour: "#0F6E54" }, Income: { icon: Coins, colour: "#8A6000" },
  Personal: { icon: Flower2, colour: "#A62A60" },
};
const day = (value: Day) => formatDay(value, { day: "numeric", month: "short", year: "numeric" });

type CardProps = {
  goal: Goal; history: GoalHistory[]; today: Day; onDone: () => void; onMoved: (message: string) => void;
  onStatus?: (id: string) => void;
};

export function GoalCard({ goal, history, today, onDone, onMoved, onStatus }: CardProps) {
  const saver = useSaver();
  const [panel, setPanel] = useState<"edit" | "rethink" | null>(null);
  const { icon: Icon, colour } = AREA[goal.area];
  const overdue = isOverdue(goal, today);
  const done = goal.status === "Done";

  function setStatus(status: GoalStatus) {
    onStatus?.(goal.id);
    saver.put("goals", goal.id, { ...goal, status });
    if (status === "Done") onDone();
    if (status === "Restrategise") setPanel("rethink");
  }

  function remove() {
    if (!confirm(`Delete this goal?\n\n${goal.title}`)) return;
    history.forEach((h) => saver.remove("goal_history", h.id));
    saver.remove("goals", goal.id);
  }

  return (
    <li className="rounded-2xl border border-line bg-white p-4" aria-label={goal.title}>
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full text-white" style={{ background: done ? "#0F7A5C" : colour }}>
          {done ? <CircleCheckBig strokeWidth={1.5} className="size-5" /> : <Icon strokeWidth={1.5} className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <h4 className="leading-snug font-semibold">{goal.title}</h4>
          <p className="mt-1 text-sm">
            {goal.area}
            {goal.deadline && !overdue && <>, <em>by {day(goal.deadline)}</em></>}
          </p>
          {overdue && (
            <p className="mt-1 flex items-center gap-1.5 text-sm font-bold" style={{ color: RED }}>
              <CircleAlert aria-hidden strokeWidth={2} className="size-4 shrink-0" />Overdue: {day(goal.deadline!)}
            </p>
          )}
          {goal.notes && panel !== "edit" && <p className="mt-2 text-sm whitespace-pre-line italic">{goal.notes}</p>}
        </div>
      </div>

      {history.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">
            <History aria-hidden strokeWidth={1.75} className="size-4" />
            {history.length === 1 ? "Original wording" : `${history.length} earlier versions`}
          </summary>
          <ul className="space-y-2">
            {[...history].sort((a, b) => a.changed_at.localeCompare(b.changed_at)).map((h) => (
              <li key={h.id} className="rounded-xl border border-line bg-cream p-3">
                <p className="italic">{h.title}</p>
                <p className="mt-1">Q{h.quarter}{h.deadline && `, by ${day(h.deadline)}`}. Changed {day(h.changed_at.slice(0, 10))}</p>
              </li>
            ))}
          </ul>
        </details>
      )}

      {panel === "rethink" ? (
        <RethinkForm goal={goal} onClose={() => setPanel(null)} onMoved={onMoved} />
      ) : (
        <>
          <div className="mt-3 flex gap-3">
            <select aria-label={`Status of ${goal.title}`} value={goal.status} className="field min-h-12 min-w-0 flex-1 py-2 font-semibold"
              onChange={(e) => setStatus(e.target.value as GoalStatus)}>
              {GOAL_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <button aria-expanded={panel === "edit"} onClick={() => setPanel(panel ? null : "edit")}
              className={`flex min-h-12 items-center gap-1 rounded-full border border-plum px-5 font-semibold ${panel ? "bg-plum text-white" : ""}`}>
              {panel ? <>Done<ChevronUp aria-hidden className="size-5" /></> : "Edit"}
            </button>
          </div>
          {panel === "edit" && (
            <div className="mt-4">
              <GoalForm goal={goal} />
              <p className="mt-4 text-sm italic">To rewrite this goal or move it to a later quarter and keep the original wording, restrategise it.</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button onClick={() => setPanel("rethink")} className="min-h-12 rounded-full bg-plum px-5 font-semibold text-white">Restrategise</button>
                <button onClick={remove} className="flex min-h-12 items-center gap-2 rounded-full border border-plum px-5 font-semibold">
                  <Trash2 aria-hidden strokeWidth={1.5} className="size-5" />Delete
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </li>
  );
}

/** Rewrites a goal or moves it later. What it said before is kept in its history. */
function RethinkForm({ goal, onClose, onMoved }: { goal: Goal; onClose: () => void; onMoved: (message: string) => void }) {
  const saver = useSaver();
  const id = useId();
  const [title, setTitle] = useState(goal.title);
  const [quarter, setQuarter] = useState(goal.quarter);
  const [deadline, setDeadline] = useState(goal.deadline);
  const [problem, setProblem] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return setProblem("Write the goal in your own words.");
    if (title.trim() === goal.title && quarter === goal.quarter && deadline === goal.deadline)
      return setProblem("Change the words, the quarter or the deadline first.");
    const plan = restrategise(goal, { title, quarter, deadline }, crypto.randomUUID(), new Date().toISOString());
    saver.put("goal_history", plan.history.id, plan.history);
    saver.put("goals", goal.id, plan.goal);
    onMoved(quarter === goal.quarter ? "Your new plan is set. The original wording is in the goal's history."
      : `Moved to Q${quarter}. The original wording is in the goal's history.`);
    onClose();
  }

  return (
    <form onSubmit={submit} noValidate className="mt-4 space-y-4 rounded-2xl border border-line bg-cream p-4">
      <p className="font-head text-lg font-semibold">A new plan for <em>this goal</em></p>
      <p className="text-sm italic">A signal to investigate, not an excuse to punish yourself.</p>
      <div>
        <label htmlFor={`${id}title`} className="font-semibold">New wording</label>
        <textarea id={`${id}title`} rows={2} value={title} onChange={(e) => setTitle(e.target.value)} className="field mt-2 field-sizing-content" />
      </div>
      <Choices legend="Quarter" name={`${id}quarter`} className="grid grid-cols-4 gap-2" value={String(quarter)}
        onChange={(v) => setQuarter(Number(v))}
        options={QUARTERS.filter((q) => q.quarter >= goal.quarter).map((q) => ({ value: String(q.quarter), label: `Q${q.quarter}`, colour: q.colour }))} />
      <div>
        <label htmlFor={`${id}deadline`} className="font-semibold">New deadline</label>
        <input id={`${id}deadline`} type="date" value={deadline ?? ""} className="field mt-2 min-h-12 min-w-0 appearance-none"
          onChange={(e) => { if (!e.target.value || isDay(e.target.value)) setDeadline(e.target.value || null); }} />
      </div>
      <p role="alert" className="font-semibold text-[#A3122A]">{problem}</p>
      <div className="flex flex-wrap gap-3">
        <button className="min-h-12 rounded-full bg-plum px-6 font-semibold text-white">Save new plan</button>
        <button type="button" onClick={onClose} className="min-h-12 rounded-full border border-plum bg-white px-6 font-semibold">Not now</button>
      </div>
    </form>
  );
}

/** Adds a goal, or edits `goal` and saves each change by itself. */
export function GoalForm({ goal, blank, onAdded }: { goal?: Goal; blank?: Omit<Goal, "id">; onAdded?: (message: string) => void }) {
  const saver = useSaver();
  const id = useId();
  const [draft, setDraft] = useState<Goal>(goal ?? { ...blank!, id: "" });
  const [touched, setTouched] = useState(false);
  const missing = !draft.title.trim();

  function change(part: Partial<Goal>) {
    const next = { ...draft, ...part };
    if ("deadline" in part || "quarter" in part) next.month = monthFor(next.quarter, next.deadline);
    setDraft(next);
    // The status has its own box on the card, so the newest one is always kept.
    if (goal && next.title.trim()) saver.put("goals", goal.id, { ...next, status: goal.status }, 700);
  }

  function add(event: FormEvent) {
    event.preventDefault();
    if (goal) return;
    setTouched(true);
    if (missing) return;
    const newId = crypto.randomUUID();
    saver.put("goals", newId, { ...draft, id: newId, title: draft.title.trim(), sort_order: blank!.sort_order });
    setDraft({ ...blank!, id: "", quarter: draft.quarter });
    setTouched(false);
    onAdded?.(`Added to Q${draft.quarter}.`);
  }

  return (
    <form onSubmit={add} noValidate className="space-y-4">
      <div>
        <label htmlFor={`${id}title`} className="font-semibold">Goal</label>
        <textarea id={`${id}title`} rows={2} value={draft.title} onChange={(e) => change({ title: e.target.value })} className="field mt-2 field-sizing-content" />
      </div>
      <Choices legend="Area" name={`${id}area`} className="grid gap-2 min-[360px]:grid-cols-2 sm:grid-cols-3" value={draft.area}
        onChange={(area) => change({ area })} options={AREAS.map((value) => ({ value, ...AREA[value] }))} />
      {!goal && (
        <Choices legend="Quarter" name={`${id}quarter`} className="grid grid-cols-4 gap-2" value={String(draft.quarter)}
          onChange={(v) => change({ quarter: Number(v) })} options={QUARTERS.map((q) => ({ value: String(q.quarter), label: `Q${q.quarter}`, colour: q.colour }))} />
      )}
      <div>
        <label htmlFor={`${id}deadline`} className="font-semibold">Deadline</label>
        <input id={`${id}deadline`} type="date" value={draft.deadline ?? ""} className="field mt-2 min-h-12 min-w-0 appearance-none"
          onChange={(e) => { if (!e.target.value || isDay(e.target.value)) change({ deadline: e.target.value || null }); }} />
      </div>
      <div>
        <label htmlFor={`${id}notes`} className="font-semibold">Notes</label>
        <textarea id={`${id}notes`} rows={2} value={draft.notes} onChange={(e) => change({ notes: e.target.value })} className="field mt-2 field-sizing-content" />
      </div>
      <p role="alert" className="font-semibold text-[#A3122A]">
        {missing && (goal ? "Not saved yet. Write the goal first." : touched && "Write the goal first.")}
      </p>
      {!goal && <button className="min-h-14 w-full rounded-full bg-[#0A6570] px-6 text-lg font-semibold text-white">Add goal</button>}
    </form>
  );
}
