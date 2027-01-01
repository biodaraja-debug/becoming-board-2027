import type { Email } from "./reminders";

export type SendResult = "sent" | "no-key" | "bad-key" | "wrong-address" | "failed";

/**
 * Sends one email through Resend. `key` names this exact email: if the same one is
 * asked for twice, Resend sends it only once.
 */
export async function sendEmail(to: string, email: Email, key: string): Promise<SendResult> {
  const secret = process.env.RESEND_API_KEY?.trim();
  if (!secret) return "no-key";
  try {
    const response = await fetch(`${process.env.RESEND_URL ?? "https://api.resend.com"}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ from: process.env.REMINDER_FROM ?? "Becoming Board <onboarding@resend.dev>", to: [to], ...email }),
      signal: AbortSignal.timeout(15_000),
    });
    if (response.ok) return "sent";
    const { message = "" } = (await response.json().catch(() => ({}))) as { message?: string };
    console.error("Resend refused an email:", response.status); // Never log the address or the key.
    if (response.status === 401 || /api key/i.test(message)) return "bad-key";
    return response.status === 403 ? "wrong-address" : "failed";
  } catch {
    console.error("Resend could not be reached.");
    return "failed";
  }
}
