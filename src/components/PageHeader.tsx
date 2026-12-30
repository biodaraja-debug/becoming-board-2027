import { page, type PageKey } from "@/lib/theme";

export function PageHeader({ of, title, children }: { of: PageKey; title: string; children?: React.ReactNode }) {
  const { main, ink } = page(of);
  return (
    <header className="rounded-b-[2rem] px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6 lg:mt-6 lg:rounded-[2rem] lg:px-8" style={{ background: main, color: ink }}>
      <h1 className="font-title text-3xl leading-[1.6] lg:text-4xl lg:leading-[1.6]">{title}</h1>
      {children}
    </header>
  );
}
