"use client";

import {
  BatteryCharging, BriefcaseBusiness, CircleAlert, Flag, PiggyBank, ReceiptText, Star, Target, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Butterfly } from "@/components/Butterfly";
import { Donut, type Slice } from "@/components/Donut";
import { rowId } from "@/components/GoalsBoard";
import { PageHeader } from "@/components/PageHeader";
import { RowsSaveBar, useRows, useToday } from "@/components/Rows";
import { SectionTitle } from "@/components/SectionTitle";
import { Tile } from "@/components/Tile";
import { formatEuros, type EssentialPeriod, type Tick } from "@/lib/calc";
import type { Application } from "@/lib/career";
import { applicationSlices, dashboardNumbers, energySlices, goalSlices, KEPT, spendingSlices, upNext, WAITING } from "@/lib/dashboard";
import { formatDay, type Day } from "@/lib/dates";
import { isOverdue, type Goal } from "@/lib/goals";
import { habitId, type Habit } from "@/lib/habits";
import type { MoneySettings, Transaction } from "@/lib/money";

const ROSE = "#9E1B50";
const DECLARATION = [
  "I will be ambitious without being reckless.",
  "I will be disciplined without being cruel to myself.",
  "I will pursue opportunities even when I am afraid.",
  "I will stop waiting for motivation to do what needs to be done.",
  "I will protect my finances, my boundaries, my relationship with God and my future.",
  "I will make room for adventure, friendships, love, beauty and joy.",
  "I will not measure my worth by how much I achieve, but I will take responsibility for the opportunities I create and the commitments I make.",
];
const PROMISE = "I owe my future self consistent effort, not empty promises.";

export function DashboardBoard(props: {
  settings: MoneySettings & { timezone: string; internship_deadline: Day }; today: Day; goals: Goal[]; habits: Habit[];
  transactions: Transaction[]; applications: Application[]; ticks: Tick[]; essentials: EssentialPeriod[];
}) {
  const { settings, ticks } = props;
  const today = useToday(settings.timezone, props.today);
  const goals = useRows("goals", props.goals, rowId);
  const habits = useRows("habits", props.habits, habitId);
  const transactions = useRows("transactions", props.transactions, rowId);
  const applications = useRows("applications", props.applications, rowId);
  const now = dashboardNumbers(today, { ...props, transactions, applications });
  const { kept, possible } = now.essentials;
  const percent = possible ? `${Math.round((kept / possible) * 100)}%` : "–";
  const euros = (slices: Slice[]) => slices.map((s) => ({ ...s, text: formatEuros(s.value) }));
  const short = (cents: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(cents / 100);
  const spending = spendingSlices(transactions);
  const energy = energySlices(habits, ticks);
  const sum = (slices: Slice[]) => slices.reduce((total, s) => total + s.value, 0);
  const next = upNext(goals);

  return (
    <>
      <PageHeader of="dashboard" title={<>The 2027 <em>Becoming</em> Board</>}>
        <p className="font-head mt-3 text-lg italic">{PROMISE}</p>
      </PageHeader>
      <RowsSaveBar />
      <div className="space-y-5 px-4 pt-3 lg:px-0">
        <section aria-label="My numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Tile label="Saved" value={formatEuros(now.saved)} colour={ROSE} />
          <Tile label="Still to go" value={formatEuros(now.toGo)} colour={ROSE} />
          <Tile label="Extra income" value={formatEuros(now.extraIncome)} colour={ROSE} />
          <Tile label="Essentials this month" value={percent} note={possible ? "kept" : "nothing to count yet"} colour={ROSE} />
          <Tile label="Applications sent" value={String(now.sent)} colour={ROSE} />
          <Tile label="Days to secure internship" value={String(now.daysLeft)} note={`until ${formatDay(settings.internship_deadline, { day: "numeric", month: "long" })}`} colour={ROSE} />
        </section>

        <section aria-labelledby="up-next" className="card">
          <SectionTitle id="up-next" icon={Flag} colour="#B23A12">Up <em>next</em></SectionTitle>
          {next.length === 0 ? <p className="mt-3 italic">No goals are waiting. Enjoy it, or add a new one.</p> : (
            <ol className="mt-3 divide-y divide-line">
              {next.map((g) => (
                <li key={g.id} className="py-3">
                  <p className="leading-snug font-semibold">{g.title}</p>
                  {isOverdue(g, today) ? (
                    <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#A3122A]">
                      <CircleAlert aria-hidden strokeWidth={2} className="size-4" />Overdue: {formatDay(g.deadline!, { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  ) : <p className="mt-1 text-sm italic">by {formatDay(g.deadline!, { day: "numeric", month: "short", year: "numeric" })}</p>}
                </li>
              ))}
            </ol>
          )}
          <Link href="/goals" className="mt-3 inline-flex min-h-12 items-center rounded-full border border-plum px-5 font-semibold">See all goals</Link>
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <Chart icon={PiggyBank} colour="#0B6B50" title={<>My <em>savings</em></>}>
            <Donut centre={`${Math.round((now.savedPart / settings.stretch_target_cents) * 100)}%`} caption={`of ${short(settings.stretch_target_cents)}`} empty=""
              slices={euros([{ name: "Saved", value: now.savedPart, colour: KEPT }, { name: "Still to go", value: settings.stretch_target_cents - now.savedPart, colour: WAITING }])} />
          </Chart>
          <Chart icon={Star} colour="#B23A12" title={<>Essentials <em>this month</em></>}>
            <Donut centre={percent} caption="kept" empty="Tick your first essential today and it will show here."
              slices={[{ name: "Kept", value: kept, colour: KEPT }, { name: "Not kept", value: possible - kept, colour: WAITING }]} />
          </Chart>
          <Chart icon={Target} colour="#0A6570" title={<>Goals <em>by status</em></>}>
            <Donut centre={`${goals.filter((g) => g.status === "Done").length} of ${goals.length}`} caption="goals done" empty="No goals yet." slices={goalSlices(goals)} />
          </Chart>
          <Chart icon={BriefcaseBusiness} colour="#9B1628" title={<>Applications <em>by status</em></>}>
            <Donut centre={String(applications.length)} caption={applications.length === 1 ? "opportunity" : "opportunities"}
              empty="Your applications will show here once you add one in Career." slices={applicationSlices(applications)} />
          </Chart>
          <Chart icon={ReceiptText} colour="#55198A" title={<>Spending <em>by category</em></>}>
            <Donut centre={short(sum(spending))} caption="spent" empty="Your spending will show here once you log it in Money." slices={euros(spending)} />
          </Chart>
          <Chart icon={BatteryCharging} colour="#1F3F9E" title={<>Where my <em>energy goes</em></>}>
            <Donut centre={String(sum(energy))} caption={sum(energy) === 1 ? "habit ticked" : "habits ticked"}
              empty="Every habit you tick, essential or bonus, adds to this." slices={energy} />
          </Chart>
        </div>

        <section aria-labelledby="declaration" className="rounded-3xl bg-plum px-6 py-10 text-center text-white">
          <Butterfly className="mx-auto size-12 text-[#FFD9C7]" />
          <h2 id="declaration" className="font-title mt-3 text-3xl font-semibold">The Woman <em>I Am Becoming</em></h2>
          <div className="font-head mx-auto mt-6 max-w-xl space-y-4 text-lg leading-8">
            {DECLARATION.map((line) => <p key={line}>{line}</p>)}
            <p className="pt-2 text-xl font-bold italic">{PROMISE}</p>
          </div>
        </section>
      </div>
    </>
  );
}

function Chart({ icon, colour, title, children }: { icon: LucideIcon; colour: string; title: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="card">
      <SectionTitle icon={icon} colour={colour}>{title}</SectionTitle>
      <div className="mt-5">{children}</div>
    </section>
  );
}
