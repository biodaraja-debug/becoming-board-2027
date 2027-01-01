import { GoalCard } from "@/components/GoalCard";
import { formatDay, type Day } from "@/lib/dates";
import { byMonth, type Goal, type GoalHistory } from "@/lib/goals";

/** One quarter's goals, listed month by month. */
export function GoalMonths({ goals, history, ...rest }: {
  goals: Goal[]; history: GoalHistory[]; today: Day; onDone: () => void; onMoved: (message: string) => void; onStatus?: (id: string) => void;
}) {
  return byMonth(goals).map(({ month, goals: list }) => (
    <div key={month ?? 0} className="mt-5">
      <h3 className="font-head text-lg font-semibold italic">
        {month ? formatDay(`2027-${String(month).padStart(2, "0")}-01`, { month: "long" }) : "No set month"}
      </h3>
      <ul className="mt-2 grid gap-3">
        {list.map((g) => <GoalCard key={g.id} goal={g} history={history.filter((h) => h.goal_id === g.id)} {...rest} />)}
      </ul>
    </div>
  ));
}
