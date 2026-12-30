"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { unsavedKey } from "@/lib/daySaver";
import { createClient } from "@/lib/supabase/client";

export function SignOut({ userId }: { userId: string }) {
  const router = useRouter();
  const [problem, setProblem] = useState("");

  async function signOut() {
    const key = unsavedKey(userId);
    if (localStorage.getItem(key) &&
      !confirm("Some changes on this device are not saved yet, and signing out deletes them. Sign out anyway?")) return;
    const { error } = await createClient().auth.signOut({ scope: "local" });
    if (error) return setProblem("I couldn't sign you out. Check your internet and try again.");
    localStorage.removeItem(key);
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="mt-8">
      <button onClick={signOut} className="font-ui min-h-12 rounded-2xl border-2 border-plum bg-white px-6 font-semibold">
        Sign out on this device
      </button>
      <p role="alert" className="mt-2 font-bold">{problem}</p>
    </div>
  );
}
