"use client";

import { CalendarRange, ChevronDown, ChevronUp, PiggyBank, ReceiptText, SquarePen, Trash2, WalletMinimal } from "lucide-react";
import { useId, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { RowsSaveBar, useRows, useSaver, useToday } from "@/components/Rows";
import { SectionTitle } from "@/components/SectionTitle";
import { Meter, Tile } from "@/components/Tile";
import { CATEGORY_ICON, DIRECTION_COLOUR, TransactionForm } from "@/components/TransactionForm";
import { formatEuros } from "@/lib/calc";
import { formatDay, type Day } from "@/lib/dates";
import {
  eurosText, moneySummary, monthRows, parseEuros,
  type MoneySettings, type MonthRow, type PlannedMonth, type Transaction,
} from "@/lib/money";

const PURPLE = "#55198A";
const transactionId = (t: Transaction) => t.id;
const monthId = (m: PlannedMonth) => m.month;

export function MoneyBoard(props: {
  settings: MoneySettings & { timezone: string }; today: Day; transactions: Transaction[]; plans: PlannedMonth[];
}) {
  const { settings } = props;
  const today = useToday(settings.timezone, props.today);
  const transactions = useRows("transactions", props.transactions, transactionId);
  const plans = useRows("planned_months", props.plans, monthId);
  const now = moneySummary(settings, transactions, today);
  const months = monthRows(settings.starting_savings_cents, plans, transactions, today);
  const deadline = formatDay(settings.savings_deadline, { day: "numeric", month: "long" });
  const round = (cents: number) => formatEuros(cents).replace(/\.00$/, "");

  return (
    <>
      <PageHeader of="money" title={<>My <em>Money</em></>}>
        <p className="mt-2">Saved right now</p>
        <p className="text-4xl font-semibold">{formatEuros(now.saved)}</p>
      </PageHeader>
      <RowsSaveBar />
      <div className="space-y-5 px-4 pt-3 lg:px-0">
        <section aria-labelledby="log" className="card">
          <SectionTitle id="log" icon={SquarePen} colour="#B23A12">Log it <em>here</em></SectionTitle>
          <p className="mt-2 mb-4 italic">Log everything, including your stipend. Always type a positive amount.</p>
          <TransactionForm today={today} />
        </section>

        <section aria-labelledby="numbers" className="card">
          <SectionTitle id="numbers" icon={PiggyBank} colour="#0B6B50">My <em>numbers</em></SectionTitle>
          <Meter className="mt-6" colour="#0B6B50" of={settings.stretch_target_cents} done={now.saved} marker={settings.minimum_target_cents} />
          <p className="mt-3">
            <strong>{formatEuros(now.saved)}</strong> of my {round(settings.stretch_target_cents)} stretch target by {deadline}.{" "}
            {now.toMinimum > 0
              ? <>The line marks my minimum target, {round(settings.minimum_target_cents)}: <strong>{formatEuros(now.toMinimum)}</strong> to go.</>
              : <strong>I have reached my minimum target of {round(settings.minimum_target_cents)}.</strong>}
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4">
            <Tile label="Starting savings" value={formatEuros(settings.starting_savings_cents)} colour={PURPLE} />
            <Tile label="Still to go" value={formatEuros(now.toGo)} note="to my stretch target" colour={PURPLE} />
            <Tile label="Extra income earned" value={formatEuros(now.extraIncome)} note="besides my stipend" colour={PURPLE} />
            <Tile label="Needed per month" value={now.neededPerMonth === null ? "–" : formatEuros(now.neededPerMonth)}
              note={now.neededPerMonth === null ? `${deadline} has passed` : `until ${deadline}`} colour={PURPLE} />
          </div>
        </section>

        <TransactionList rows={transactions} today={today} />

        <section aria-labelledby="months" className="card">
          <SectionTitle id="months" icon={CalendarRange} colour="#1F3F9E">Month <em>by month</em></SectionTitle>
          <p className="mt-2 italic">Planned and actual balance at the end of each month. Open a month for the detail.</p>
          <div aria-hidden className="mt-4 grid grid-cols-[1fr_1fr_1fr_1.5rem] gap-2 px-3 text-right text-sm font-semibold">
            <span className="text-left">Month</span><span>Planned</span><span>Actual</span>
          </div>
          <ul className="mt-1 divide-y divide-line">
            {months.map((m) => <Month key={m.month} row={m} today={today} />)}
          </ul>
          <p className="mt-4 italic">June to December: fill in your planned amounts once you know your internship pay.</p>
        </section>
      </div>
    </>
  );
}

function TransactionList({ rows, today }: { rows: Transaction[]; today: Day }) {
  const saver = useSaver();
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(20);
  const sorted = [...rows].sort((a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at));

  return (
    <section aria-labelledby="list" className="card">
      <SectionTitle id="list" icon={ReceiptText} colour="#9E1B50">My <em>transactions</em></SectionTitle>
      {today < "2027-01-01" && (
        <p className="mt-3 italic">December entries count in your savings too. If you are only practising, delete them afterwards.</p>
      )}
      {sorted.length === 0 ? (
        <div className="py-6 text-center">
          <WalletMinimal aria-hidden strokeWidth={1.25} className="mx-auto size-10" />
          <p className="font-head mt-3 text-xl font-semibold">Nothing logged yet</p>
          <p className="mt-1 italic">Your first entry will appear here.</p>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {sorted.slice(0, limit).map((t) => {
            const Icon = CATEGORY_ICON[t.category];
            const colour = DIRECTION_COLOUR[t.direction];
            const editing = open === t.id;
            return (
              <li key={t.id} className="py-1">
                <button aria-expanded={editing} onClick={() => setOpen(editing ? null : t.id)}
                  className="flex min-h-16 w-full items-center gap-3 text-left">
                  <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full text-white" style={{ background: colour }}>
                    <Icon strokeWidth={1.5} className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{t.description || t.category}</span>
                    <span className="block text-sm">
                      {t.description && <>{t.category}, </>}<em>{formatDay(t.day, { day: "numeric", month: "short", year: "numeric" })}</em>
                    </span>
                  </span>
                  <span className="shrink-0 text-right font-bold tabular-nums" style={{ color: colour }}>
                    <span className="sr-only">{t.direction === "In" ? "Income " : "Expense "}</span>
                    {t.direction === "In" ? "+" : "−"}{formatEuros(t.amount_cents)}
                  </span>
                  {editing ? <ChevronUp aria-hidden className="size-5 shrink-0" /> : <ChevronDown aria-hidden className="size-5 shrink-0" />}
                </button>
                {editing && (
                  <div className="my-2 rounded-2xl border border-line bg-cream p-4">
                    <TransactionForm today={today} row={t} />
                    <div className="mt-4 flex gap-3">
                      <button onClick={() => setOpen(null)} className="min-h-12 flex-1 rounded-full bg-plum px-5 font-semibold text-white">Done</button>
                      <button onClick={() => {
                        if (!confirm(`Delete ${t.description || t.category}, ${formatEuros(t.amount_cents)}?`)) return;
                        setOpen(null);
                        saver.remove("transactions", t.id);
                      }} className="flex min-h-12 items-center gap-2 rounded-full border border-plum bg-white px-5 font-semibold">
                        <Trash2 aria-hidden strokeWidth={1.5} className="size-5" />Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {sorted.length > limit && (
        <button onClick={() => setLimit(limit + 50)} className="mt-3 min-h-12 w-full rounded-full border border-plum font-semibold">
          Show older entries
        </button>
      )}
    </section>
  );
}

function Month({ row, today }: { row: MonthRow; today: Day }) {
  const { month, plan, actual } = row;
  const name = formatDay(month, { month: "long" });
  const current = month.slice(0, 7) === today.slice(0, 7);
  const ahead = plan && actual ? actual.balance - plan.balance : null;
  return (
    <li>
      <details className="group">
        <summary className="grid min-h-14 list-none grid-cols-[1fr_1fr_1fr_1.5rem] items-center gap-2 px-3 text-right text-sm tabular-nums sm:text-base [&::-webkit-details-marker]:hidden">
          <span className="text-left font-semibold">{name}</span>
          <span><span className="sr-only">Planned balance </span>{plan ? formatEuros(plan.balance) : <em>No plan yet</em>}</span>
          <span className="font-bold"><span className="sr-only">Actual balance </span>{actual ? formatEuros(actual.balance) : <span aria-label="not started">–</span>}</span>
          <ChevronDown aria-hidden strokeWidth={1.5} className="size-5 group-open:rotate-180" />
        </summary>
        <div className="mb-3 rounded-2xl border border-line bg-cream p-4">
          <table className="w-full text-right tabular-nums">
            <thead><tr className="text-sm"><td /><th scope="col">Planned</th><th scope="col">Actual</th></tr></thead>
            <tbody>
              {(["in", "out"] as const).map((way) => (
                <tr key={way}>
                  <th scope="row" className="py-1 text-left font-semibold">{way === "in" ? "Money in" : "Money out"}</th>
                  <td>{plan ? formatEuros(plan[way]) : "–"}</td>
                  <td>{actual ? formatEuros(actual[way]) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {ahead !== null && (
            <p className="mt-3 italic">
              {current ? "So far, my" : "My"} balance is {ahead === 0 ? "exactly on plan" : <><strong>{formatEuros(Math.abs(ahead))}</strong> {ahead > 0 ? "above" : "below"} the plan</>}
              {current ? ` for the end of ${name}.` : "."}
            </p>
          )}
          <PlanForm month={month} name={name} plan={plan} />
        </div>
      </details>
    </li>
  );
}

function PlanForm({ month, name, plan }: { month: Day; name: string; plan: MonthRow["plan"] }) {
  const saver = useSaver();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [amounts, setAmounts] = useState({ in: "", out: "" });
  const cents = { in: parseEuros(amounts.in), out: parseEuros(amounts.out) };
  const ready = cents.in !== null && cents.out !== null;

  if (!open) return (
    <button onClick={() => { setAmounts(plan ? { in: eurosText(plan.in), out: eurosText(plan.out) } : { in: "", out: "" }); setOpen(true); }}
      className="mt-4 min-h-11 rounded-full border border-plum bg-white px-5 font-semibold">
      {plan ? `Change the ${name} plan` : `Add a ${name} plan`}
    </button>
  );

  function change(way: "in" | "out", text: string) {
    const next = { ...amounts, [way]: text };
    setAmounts(next);
    const [inCents, outCents] = [parseEuros(next.in), parseEuros(next.out)];
    if (inCents !== null && outCents !== null)
      saver.put("planned_months", month, { month, planned_in_cents: inCents, planned_out_cents: outCents }, 700);
  }

  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-3">
        {(["in", "out"] as const).map((way) => (
          <div key={way} className="min-w-0">
            <label htmlFor={id + way} className="text-sm font-semibold">Planned {way}, euros</label>
            <input id={id + way} inputMode="decimal" autoComplete="off" value={amounts[way]}
              onChange={(e) => change(way, e.target.value)} className="field mt-1" />
          </div>
        ))}
      </div>
      <p role="status" className="mt-2 text-sm italic">{ready ? "" : "Type both amounts, and the plan saves itself."}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button onClick={() => setOpen(false)} className="min-h-11 rounded-full bg-plum px-5 font-semibold text-white">Done</button>
        {plan && (
          <button onClick={() => {
            if (!confirm(`Remove the ${name} plan?`)) return;
            setOpen(false);
            saver.remove("planned_months", month);
          }} className="min-h-11 rounded-full border border-plum bg-white px-5 font-semibold">Remove plan</button>
        )}
      </div>
    </div>
  );
}
