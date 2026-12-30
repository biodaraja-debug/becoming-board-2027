import Link from "next/link";
import { SignOut } from "@/components/SignOut";
import { requireUser } from "@/lib/supabase/server";
import { PAGES } from "@/lib/theme";

export default async function More() {
  const { userId } = await requireUser();
  return (
    <div className="px-4 pt-[max(1.25rem,env(safe-area-inset-top))] lg:px-0">
      <h1 className="font-title text-3xl leading-[1.6]">Everything on my board</h1>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {PAGES.map((p) => (
          <li key={p.key}>
            <Link href={p.href} style={{ background: p.main, color: p.ink }} className="card flex min-h-28 flex-col justify-between">
              <span aria-hidden className="text-3xl">{p.emoji}</span>
              <span className="font-ui font-semibold">{p.label}</span>
              {p.stage && <span className="text-sm font-bold">Arrives in Stage {p.stage}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <SignOut userId={userId} />
    </div>
  );
}
