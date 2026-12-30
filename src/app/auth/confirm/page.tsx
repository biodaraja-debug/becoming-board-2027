"use client";

import { useState } from "react";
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
    <main className="flex min-h-dvh items-center justify-center bg-[#F9703E] p-4">
      <div className="card w-full max-w-md bg-cream p-7 text-center">
        <h1 className="font-title text-3xl leading-[1.5]">Welcome back 🦋</h1>
        <button onClick={open} disabled={busy}
          className="font-ui mt-5 min-h-14 w-full rounded-2xl bg-plum px-6 text-lg font-semibold text-white disabled:opacity-70">
          {busy ? "Opening…" : "Open my board"}
        </button>
      </div>
    </main>
  );
}
