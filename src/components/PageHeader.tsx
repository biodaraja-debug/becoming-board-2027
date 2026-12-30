import { page, type PageKey } from "@/lib/theme";

export function PageHeader({ of, title, children }: { of: PageKey; title: React.ReactNode; children?: React.ReactNode }) {
  const { main, ink } = page(of);
  return (
    <header className="rounded-b-3xl px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6 lg:mt-6 lg:rounded-3xl lg:px-8" style={{ background: main, color: ink }}>
      <h1 className="font-title text-4xl leading-tight font-semibold lg:text-5xl">{title}</h1>
      {children}
    </header>
  );
}
