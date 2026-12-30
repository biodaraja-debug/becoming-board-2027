const COLOURS = ["#E6397F", "#F9703E", "#FFC93C", "#12A67C", "#0FA3B1", "#3A6FF7", "#7B2CBF"];

/** A short burst of confetti. It is decoration only, and hidden when reduced motion is on. */
export function Celebration() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {Array.from({ length: 42 }, (_, i) => (
        <span key={i} className="confetti absolute top-0 block h-4 w-2.5 rounded-sm"
          style={{
            left: `${(i * 37) % 100}%`,
            background: COLOURS[i % COLOURS.length],
            "--drift": `${((i * 53) % 160) - 80}px`,
            "--spin": `${((i * 97) % 900) + 180}deg`,
            "--time": `${1.6 + ((i * 29) % 100) / 80}s`,
            "--wait": `${((i * 17) % 50) / 100}s`,
          } as React.CSSProperties} />
      ))}
    </div>
  );
}
