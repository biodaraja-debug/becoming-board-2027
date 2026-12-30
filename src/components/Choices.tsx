import type { LucideIcon } from "lucide-react";

type Choice = { value: string; label?: string; icon?: LucideIcon; colour: string };

/** Big buttons where one can be chosen. */
export function Choices({ legend, name, options, value, onChange, className, hideLegend }: {
  legend: string; name: string; options: Choice[]; value: string; onChange: (value: string) => void;
  className: string; hideLegend?: boolean;
}) {
  return (
    <fieldset>
      <legend className={hideLegend ? "sr-only" : "mb-2 font-semibold"}>{legend}</legend>
      <div className={className}>
        {options.map(({ value: option, label = option, icon: Icon, colour }) => {
          const on = option === value;
          return (
            <label key={option} style={on ? { background: colour, borderColor: colour } : undefined}
              className={`flex min-h-12 min-w-0 cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-[0.95rem] leading-tight has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum ${on ? "font-bold text-white underline underline-offset-4" : "border-line bg-white font-medium"}`}>
              <input type="radio" name={name} value={option} checked={on} onChange={() => onChange(option)} className="sr-only" />
              {Icon && <Icon aria-hidden strokeWidth={1.5} className="size-5 shrink-0" />}
              <span className="min-w-0">{label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
