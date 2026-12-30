import type { LucideIcon } from "lucide-react";

export function SectionTitle({ id, icon: Icon, colour, children }: { id?: string; icon: LucideIcon; colour: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="font-head flex items-center gap-3 text-2xl font-semibold">
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full text-white" style={{ background: colour }}>
        <Icon strokeWidth={1.5} className="size-5" />
      </span>
      <span>{children}</span>
    </h2>
  );
}
