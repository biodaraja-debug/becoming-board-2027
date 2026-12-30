import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";

export default async function BoardLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <div className="lg:flex">
      <Nav />
      <main className="mx-auto w-full max-w-4xl min-w-0 pb-28 lg:px-8 lg:pb-12">{children}</main>
    </div>
  );
}
