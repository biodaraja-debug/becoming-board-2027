import { Check, TriangleAlert } from "lucide-react";
import type { SaveStatus } from "@/lib/daySaver";

export function SaveBar({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  return (
    <div className="sticky top-0 z-10 flex min-h-12 items-center justify-center px-4 pt-2" role="status">
      {status === "error" ? (
        <div className="flex w-full items-center gap-3 rounded-2xl border border-[#A3122A] bg-white px-4 py-2">
          <TriangleAlert aria-hidden strokeWidth={1.75} className="size-6 shrink-0 text-[#A3122A]" />
          <p className="flex-1 text-sm font-semibold">Not saved yet. What you typed is kept on this device, and I&rsquo;ll keep trying.</p>
          <button onClick={onRetry} className="min-h-11 rounded-full bg-plum px-4 text-sm font-semibold text-white">Try now</button>
        </div>
      ) : status !== "idle" && (
        <p className="flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-1 text-sm font-semibold">
          {status === "saving" ? "Saving…" : <><Check aria-hidden strokeWidth={2.5} className="size-4" />Saved</>}
        </p>
      )}
    </div>
  );
}
