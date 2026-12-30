import { LoginForm } from "@/components/LoginForm";

export default async function Login({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  const { problem } = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#F9703E] p-4">
      <div className="card w-full max-w-md bg-cream p-7">
        <h1 className="font-title text-3xl leading-[1.5]">The 2027 Becoming Board 🦋</h1>
        <p className="font-quote mt-2 text-lg italic">
          I owe my future self consistent effort, not empty promises.
        </p>
        <LoginForm linkProblem={problem === "link"} />
      </div>
    </main>
  );
}
