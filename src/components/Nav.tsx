"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PAGES, page } from "@/lib/theme";

const MORE = { href: "/more", label: "More", emoji: "🌸", main: "#E3CCFA", ink: "#3B1C4A" };
const PHONE = [page("today"), page("money"), page("career"), page("goals"), MORE];
const DESKTOP = [...PAGES, MORE];

function Item({ item, wide, active }: { item: (typeof DESKTOP)[number]; wide: boolean; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      style={active ? { background: item.main, color: item.ink } : undefined}
      className={`font-ui font-semibold flex items-center rounded-2xl ${
        wide ? "gap-3 px-4 py-3" : "min-h-14 flex-1 flex-col justify-center text-xs"
      } ${active ? "underline underline-offset-4" : ""}`}
    >
      <span aria-hidden className={wide ? "text-xl" : "text-xl leading-7"}>{item.emoji}</span>
      {item.label}
    </Link>
  );
}

export function Nav() {
  const path = usePathname();
  const inPhoneBar = PHONE.some((i) => i.href === path);
  return (
    <>
      <nav
        aria-label="Pages"
        className="fixed inset-x-0 bottom-0 z-20 flex gap-1 border-t-2 border-[#E3CCFA] bg-white px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        {PHONE.map((i) => (
          <Item key={i.href} item={i} wide={false} active={i.href === path || (i === MORE && !inPhoneBar)} />
        ))}
      </nav>
      <nav
        aria-label="Pages"
        className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-1 overflow-y-auto border-r-2 border-[#E3CCFA] bg-white p-4 lg:flex"
      >
        <p className="font-title px-3 pt-2 pb-5 text-2xl leading-9">The 2027 Becoming Board 🦋</p>
        {DESKTOP.map((i) => (
          <Item key={i.href} item={i} wide active={i.href === path} />
        ))}
      </nav>
    </>
  );
}
