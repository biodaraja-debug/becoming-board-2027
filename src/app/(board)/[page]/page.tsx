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
      <section className="card mx-4 mt-5 text-center lg:mx-0" style={{ background: found.tint }}>
        <p aria-hidden className="text-5xl">{found.emoji}</p>
        <h2 className="font-head mt-3 text-xl">This page arrives in Stage {found.stage}</h2>
        <p className="mt-2">Your goals, plan and lists are already safe in the database, waiting for it.</p>
        <Link href="/" className="font-ui mt-5 inline-block rounded-2xl bg-plum px-6 py-3 font-semibold text-white">
          Back to Today
        </Link>
      </section>
    </>
  );
}
