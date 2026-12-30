"use client";

import {
  Car, CircleEllipsis, CirclePlus, CreditCard, Droplets, FileText, FlaskConical, GraduationCap, House,
  Laptop, Leaf, LifeBuoy, Shirt, Smartphone, Ticket, type LucideIcon,
} from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Choices } from "@/components/Choices";
import { useSaver } from "@/components/Rows";
import { isDay, type Day } from "@/lib/dates";
import { eurosText, EXPENSES, INCOME, parseEuros, type Direction, type Transaction } from "@/lib/money";

export const DIRECTION_COLOUR = { In: "#0B6B50", Out: "#9B1628" };
export const CATEGORY_ICON: Record<string, LucideIcon> = {
  "Stipend": GraduationCap, "Scientific support": FlaskConical, "Remote work": Laptop, "Biodaraja": Leaf,
  "Other income": CirclePlus, "Rent & utilities": House, "Food & transport": Car, "Phone bill": Smartphone,
  "iPhone payment": CreditCard, "Clothing": Shirt, "Personal care": Droplets, "Leisure & social": Ticket,
  "Visa & documents": FileText, "Emergency": LifeBuoy, "Other expense": CircleEllipsis,
};
const FIRST_DAY: Day = "2026-12-01";

type Draft = { direction: Direction; amount: string; category: string; description: string; day: Day };

function check(draft: Draft, today: Day): string | null {
  const cents = parseEuros(draft.amount);
  if (!cents) return "Type the amount as a positive number, like 12.50.";
  if (!draft.category) return "Choose a category.";
  if (!isDay(draft.day) || draft.day < FIRST_DAY || draft.day > today) return "Choose a date up to today.";
  return null;
}

/** Adds a new entry, or edits `row` and saves each change by itself. */
export function TransactionForm({ today, row }: { today: Day; row?: Transaction }) {
  const saver = useSaver();
  const id = useId();
  const blank = (direction: Direction): Draft => ({ direction, amount: "", category: "", description: "", day: today });
  const [draft, setDraft] = useState<Draft>(row
    ? { direction: row.direction, amount: eurosText(row.amount_cents), category: row.category, description: row.description, day: row.day }
    : blank("Out"));
  const [touched, setTouched] = useState(false);
  const [chosenDay, setChosenDay] = useState(Boolean(row));
  // Until I pick a date, a new entry always belongs to today, even if the page stayed open overnight.
  const current = chosenDay ? draft : { ...draft, day: today };
  const problem = check(current, today);
  const colour = DIRECTION_COLOUR[draft.direction];

  const store = (from: Draft, rowId: string, created_at: string, delay: number) =>
    saver.put("transactions", rowId, {
      id: rowId, day: from.day, description: from.description.trim(), category: from.category,
      direction: from.direction, amount_cents: parseEuros(from.amount)!, created_at,
    }, delay);

  function change(part: Partial<Draft>) {
    const next = { ...current, ...part };
    setDraft(next);
    if (row && !check(next, today)) store(next, row.id, row.created_at, 700);
  }

  function add(event: FormEvent) {
    event.preventDefault();
    if (row) return;
    setTouched(true);
    if (problem) return;
    store(current, crypto.randomUUID(), new Date().toISOString(), 0);
    setDraft(blank(draft.direction));
    setChosenDay(false);
    setTouched(false);
  }

  return (
    <form onSubmit={add} noValidate className="space-y-4">
      <Choices legend="In or out" hideLegend name={`${id}direction`} className="grid grid-cols-2 gap-2"
        value={draft.direction} onChange={(v) => change({ direction: v as Direction, category: "" })}
        options={[{ value: "Out", label: "Expense", colour: DIRECTION_COLOUR.Out }, { value: "In", label: "Income", colour: DIRECTION_COLOUR.In }]} />
      <div>
        <label htmlFor={`${id}amount`} className="font-semibold">Amount in euros</label>
        <input id={`${id}amount`} inputMode="decimal" autoComplete="off" placeholder="0.00" value={draft.amount}
          onChange={(e) => change({ amount: e.target.value })}
          className="field mt-2 text-3xl font-semibold placeholder:font-normal placeholder:text-[#75588a]" />
      </div>
      <Choices legend="Category" name={`${id}category`} className="grid grid-cols-2 gap-2 sm:grid-cols-3"
        value={draft.category} onChange={(category) => change({ category })}
        options={(draft.direction === "In" ? INCOME : EXPENSES).map((value) => ({ value, icon: CATEGORY_ICON[value], colour }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor={`${id}what`} className="font-semibold">What was it? <span className="font-normal italic">(optional)</span></label>
          <input id={`${id}what`} autoComplete="off" value={draft.description}
            onChange={(e) => change({ description: e.target.value })} className="field mt-2" />
        </div>
        <div className="min-w-0">
          <label htmlFor={`${id}day`} className="font-semibold">Date</label>
          <input id={`${id}day`} type="date" min={FIRST_DAY} max={today} value={current.day}
            onChange={(e) => { setChosenDay(true); change({ day: e.target.value }); }} className="field mt-2 min-h-12 min-w-0 appearance-none" />
        </div>
      </div>
      <p role="alert" className="font-semibold text-[#9B1628]">
        {row ? problem && `Not saved yet. ${problem}` : touched && problem}
      </p>
      {!row && (
        <button className="min-h-14 w-full rounded-full px-6 text-lg font-semibold text-white" style={{ background: colour }}>
          {draft.direction === "In" ? "Add income" : "Add expense"}
        </button>
      )}
    </form>
  );
}
