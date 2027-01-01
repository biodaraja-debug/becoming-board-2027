/** A short message that stays in view until I close it. */
export function Notice({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div role="status" className={text ? "fixed inset-x-4 bottom-24 z-10 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-plum p-3 pl-4 text-white lg:bottom-6" : "sr-only"}>
      <p className="flex-1 font-semibold">{text}</p>
      {text && <button onClick={onClose} className="min-h-11 rounded-full bg-white px-5 font-semibold text-plum">OK</button>}
    </div>
  );
}
