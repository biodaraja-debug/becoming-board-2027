"use client";

import { Pie, PieChart, Tooltip } from "recharts";

export type Slice = { name: string; value: number; colour: string; text?: string };

/** A donut with every name and number written beside it, so it never relies on colour. */
export function Donut({ slices, centre, caption, empty }: { slices: Slice[]; centre: string; caption: string; empty: string }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const text = (s: Slice) => s.text ?? String(s.value);
  const parts = slices.filter((s) => s.value > 0).map((s) => ({ ...s, fill: s.colour }));
  if (total === 0) return <p className="py-6 text-center italic">{empty}</p>;
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
      <div aria-hidden className="relative size-44 shrink-0">
        <PieChart width={176} height={176} accessibilityLayer={false}>
          <Pie data={parts} dataKey="value" nameKey="name" innerRadius={56} outerRadius={84} startAngle={90} endAngle={-270}
            stroke="#ffffff" strokeWidth={parts.length > 1 ? 2 : 0} isAnimationActive={false} rootTabIndex={-1} />
          <Tooltip isAnimationActive={false} wrapperStyle={{ zIndex: 5 }} content={({ active, payload }) => {
            const slice = active ? (payload?.[0]?.payload as Slice | undefined) : undefined;
            return slice ? (
              <p className="rounded-xl border border-line bg-white px-3 py-1.5 text-sm whitespace-nowrap">
                {slice.name}: <strong>{text(slice)}</strong> ({Math.round((slice.value / total) * 100)}%)
              </p>
            ) : null;
          }} />
        </PieChart>
        <p className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl leading-tight font-semibold">{centre}</span>
          <span className="text-sm italic">{caption}</span>
        </p>
      </div>
      <ul className="space-y-2">
        {slices.map((s) => (
          <li key={s.name} className="flex items-center gap-2">
            <span aria-hidden className="size-3.5 shrink-0 rounded-full" style={{ background: s.colour }} />
            {s.name}: <strong>{text(s)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
