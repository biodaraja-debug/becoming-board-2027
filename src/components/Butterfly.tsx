/** The board's butterfly, drawn in the same fine line as the other icons. */
export function Butterfly({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.25}
      strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 8.5v10M12 8.5 10 5M12 8.5 14 5" />
      <path d="M12 11.5C9.5 6.5 3 4 2.5 7.5 2 11.5 6 14 12 13.2 7.5 13.8 5 16.500 6.800 19c1.700 2.200 4.700-.800 5.200-5.800" />
      <path d="M12 11.5C14.500 6.500 21 4 21.500 7.500 22 11.500 18 14 12 13.200c4.500.600 7 3.300 5.200 5.800-1.700 2.200-4.700-.800-5.200-5.800" />
    </svg>
  );
}
