import Link from "next/link";
import { SignOut } from "@/components/SignOut";
import { requireUser } from "@/lib/supabase/server";
import { PAGES } from "@/lib/theme";

export default async function More() {
  const { userId } = await requireUser();
  return (
    <div className="px-4 pt-[max(1.25rem,env(safe-area-inset-top))] lg:px-0">
      <h1 className="font-title text-4xl leading-tight font-medium">Everything on <em>my board</em></h1>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {PAGES.map((p) => (
          <li key={p.key}>
            <Link href={p.href} className="card flex h-full min-h-36 flex-col justify-between gap-2">
              <span className="flex size-12 items-center justify-center rounded-full" style={{ background: p.main, color: p.ink }}>
                <p.icon aria-hidden strokeWidth={1.5} className="size-6" />
              </span>
              <span className="font-head text-xl font-semibold">{p.label}</span>
              {p.stage && <span className="text-sm italic">Arrives in Stage {p.stage}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <SignOut userId={userId} />
    </div>
  );
}
