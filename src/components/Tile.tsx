type Props = { label: string; value: string; note?: string; colour: string; progress?: { of: number; done: number } };

/** One number with its name, and a thin bar when it is counting towards something. */
export function Tile({ label, value, note, colour, progress }: Props) {
  return (
    <div className="flex flex-col rounded-2xl border border-line p-3 sm:p-4">
      <p className="text-sm font-semibold">{label}</p>
      <p className="mt-1 text-xl font-semibold whitespace-nowrap sm:text-2xl">{value}</p>
      {progress && <Meter className="mt-2" colour={colour} {...progress} />}
      {note && <p className="mt-1 text-sm italic">{note}</p>}
    </div>
  );
}

/** The number is always written beside it, so the bar itself is only decoration. */
export function Meter({ of, done, colour, marker, className = "" }: {
  of: number; done: number; colour: string; marker?: number; className?: string;
}) {
  const share = (n: number) => `${Math.min(100, Math.max(0, (n / of) * 100))}%`;
  return (
    <div aria-hidden className={`relative h-2.5 rounded-full ${className}`} style={{ background: `${colour}2E` }}>
      <div className="h-full rounded-full" style={{ width: share(done), background: colour }} />
      {marker !== undefined && <span className="absolute -inset-y-1 w-0.5 bg-plum" style={{ left: share(marker) }} />}
    </div>
  );
}
