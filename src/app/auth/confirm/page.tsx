"use client";

import { useState } from "react";
import { Butterfly } from "@/components/Butterfly";
import { createClient } from "@/lib/supabase/client";

/** Asks for one tap, because some email apps open links by themselves and would use up the login. */
export default function Confirm() {
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true);
    const token_hash = new URLSearchParams(window.location.search).get("token_hash") ?? "";
    const { error } = await createClient().auth.verifyOtp({ token_hash, type: "email" });
    window.location.replace(error ? "/login?problem=link" : "/");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-plum p-4">
      <div className="card w-full max-w-md px-7 py-10 text-center">
        <Butterfly className="mx-auto size-14 text-[#C2401A]" />
        <h1 className="font-title mt-4 text-4xl leading-tight font-medium">Welcome <em>back</em></h1>
        <button onClick={open} disabled={busy}
          className="mt-7 min-h-14 w-full rounded-full bg-plum px-6 text-lg font-semibold text-white disabled:opacity-70">
          {busy ? "Opening…" : "Open my board"}
        </button>
      </div>
    </main>
  );
}
