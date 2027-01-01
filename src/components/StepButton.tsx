import type { LucideIcon } from "lucide-react";

/** The round arrows that move between days, weeks and months. */
export function StepButton({ label, icon: Icon, ...rest }: { label: string; icon: LucideIcon; onClick: () => void; disabled: boolean }) {
  return (
    <button aria-label={label} {...rest}
      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-plum disabled:opacity-40">
      <Icon aria-hidden strokeWidth={1.5} className="size-6" />
    </button>
  );
}
