import { Butterfly } from "@/components/Butterfly";
import { LoginForm } from "@/components/LoginForm";

export default async function Login({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  const { problem } = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-plum p-4">
      <div className="card w-full max-w-md px-7 py-10 text-center">
        <Butterfly className="mx-auto size-14 text-[#C2401A]" />
        <h1 className="font-title mt-4 text-4xl leading-tight font-medium">The 2027 <em>Becoming</em> Board</h1>
        <p className="font-head mt-3 text-lg italic">
          I owe my future self consistent effort, not empty promises.
        </p>
        <LoginForm linkProblem={problem === "link"} />
      </div>
    </main>
  );
}
