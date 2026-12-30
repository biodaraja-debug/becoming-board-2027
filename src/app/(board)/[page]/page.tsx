import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { PAGES } from "@/lib/theme";

/** Friendly holding page for parts of the board that arrive in a later stage. */
export default async function ComingSoon({ params }: { params: Promise<{ page: string }> }) {
  const { page: name } = await params;
  const found = PAGES.find((p) => p.key === name && p.stage);
  if (!found) notFound();
  return (
    <>
      <PageHeader of={found.key} title={found.label} />
      <section className="card mx-4 mt-5 text-center lg:mx-0">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full" style={{ background: found.tint }}>
          <found.icon aria-hidden strokeWidth={1.25} className="size-8" />
        </span>
        <h2 className="font-head mt-4 text-2xl font-semibold">This page arrives in Stage {found.stage}</h2>
        <p className="mt-2">Your goals, plan and lists are already safe in the database, waiting for it.</p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-plum px-6 py-3 font-semibold text-white">
          Back to Today
        </Link>
      </section>
    </>
  );
}
