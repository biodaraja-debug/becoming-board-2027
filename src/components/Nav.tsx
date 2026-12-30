"use client";

import { Flower2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Butterfly } from "@/components/Butterfly";
import { PAGES, page } from "@/lib/theme";

const MORE = { href: "/more", label: "More", icon: Flower2, main: "#6B3A7D", ink: "#FFFFFF" };
const PHONE = [page("today"), page("money"), page("career"), page("goals"), MORE];
const DESKTOP = [...PAGES, MORE];

function Item({ item, wide, active }: { item: (typeof DESKTOP)[number]; wide: boolean; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      style={active ? { background: item.main, color: item.ink } : undefined}
      className={`flex items-center rounded-xl ${
        wide ? "gap-3 px-4 py-3" : "min-h-14 flex-1 flex-col justify-center text-xs"
      } ${active ? "font-bold underline underline-offset-4" : "font-medium"}`}
    >
      <item.icon aria-hidden strokeWidth={1.5} className={wide ? "size-5" : "mb-0.5 size-6"} />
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
        className="fixed inset-x-0 bottom-0 z-20 flex gap-1 border-t border-line bg-white px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        {PHONE.map((i) => (
          <Item key={i.href} item={i} wide={false} active={i.href === path || (i === MORE && !inPhoneBar)} />
        ))}
      </nav>
      <nav
        aria-label="Pages"
        className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-1 overflow-y-auto border-r border-line bg-white p-4 lg:flex"
      >
        <div className="px-3 pt-2 pb-6">
          <Butterfly className="size-10 text-[#B23A12]" />
          <p className="font-title mt-2 text-2xl leading-tight font-medium">The 2027 <em>Becoming</em> Board</p>
        </div>
        {DESKTOP.map((i) => (
          <Item key={i.href} item={i} wide active={i.href === path} />
        ))}
      </nav>
    </>
  );
}
