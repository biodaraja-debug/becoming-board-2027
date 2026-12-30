const COLOURS = ["#9E1B50", "#B23A12", "#C48A00", "#0B6B50", "#0A6570", "#1F3F9E", "#55198A"];

/** A short burst of confetti. It is decoration only, and hidden when reduced motion is on. */
export function Celebration() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {Array.from({ length: 42 }, (_, i) => (
        <span key={i} className="confetti absolute top-0 block h-4 w-1 rounded-full"
          style={{
            left: `${(i * 37) % 100}%`,
            background: COLOURS[i % COLOURS.length],
            "--drift": `${((i * 53) % 160) - 80}px`,
            "--spin": `${((i * 97) % 900) + 180}deg`,
            "--time": `${2.2 + ((i * 29) % 100) / 80}s`,
            "--wait": `${((i * 17) % 50) / 100}s`,
          } as React.CSSProperties} />
      ))}
    </div>
  );
}
