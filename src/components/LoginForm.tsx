"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

const BUTTON = "font-ui mt-4 min-h-14 w-full rounded-2xl bg-plum px-6 text-lg font-semibold text-white disabled:opacity-70";

export function LoginForm({ linkProblem }: { linkProblem: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(
    linkProblem ? "That link has expired or was already used. Ask for a new one below." : "",
  );

  async function sendEmail(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem("");
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setBusy(false);
    if (error?.status === 429) setProblem("Too many emails for now. Wait a little, then try again.");
    // An unknown address looks the same as a known one, so strangers learn nothing.
    else if (error && error.code !== "otp_disabled" && error.code !== "signup_disabled")
      setProblem("I couldn't send the email. Check your internet and try again.");
    else setSent(true);
  }

  async function checkCode(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem("");
    const { error } = await createClient().auth.verifyOtp({
      email: email.trim(),
      token: code.replace(/\D/g, ""),
      type: "email",
    });
    if (!error) {
      router.replace("/");
      return router.refresh();
    }
    setBusy(false);
    setProblem("That code didn't work. Check the newest email, or ask for a new code.");
  }

  return (
    <div className="mt-6">
      {!sent ? (
        <form onSubmit={sendEmail}>
          <label htmlFor="email" className="font-ui font-semibold">My email</label>
          <input id="email" type="email" required autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} className="field mt-2 text-lg" />
          <button disabled={busy} className={BUTTON}>{busy ? "Sending…" : "Email me a login link"}</button>
        </form>
      ) : (
        <form onSubmit={checkCode}>
          <p className="font-bold">If that&rsquo;s the board&rsquo;s email address, a message is on its way. 💌</p>
          <p className="mt-2">Tap the link in it, or type the code here. If nothing arrives, check your spam folder and the spelling of your address.</p>
          <label htmlFor="code" className="font-ui mt-5 block font-semibold">Code from the email</label>
          <input id="code" inputMode="numeric" autoComplete="one-time-code" required value={code}
            onChange={(e) => setCode(e.target.value)} className="field mt-2 text-2xl tracking-[0.2em]" />
          <button disabled={busy} className={BUTTON}>{busy ? "Checking…" : "Open my board"}</button>
          <button type="button" onClick={() => { setSent(false); setCode(""); setProblem(""); }}
            className="font-ui mt-2 min-h-12 w-full font-semibold underline">
            Use a different email or send again
          </button>
        </form>
      )}
      <p role="alert" className="mt-3 font-bold text-[#A3122A]">{problem}</p>
    </div>
  );
}
