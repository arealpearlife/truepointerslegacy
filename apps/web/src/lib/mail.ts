import "server-only";

import type { EmailMessage } from "@truepointers/commerce";

export type MailConfig = { resendKey: string; from: string };

export function mailConfig(): MailConfig | null {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.WAITLIST_FROM_EMAIL?.trim();
  if (!resendKey || !from) return null;
  return { resendKey, from };
}

/** Resend ignores a repeat of the same key for 24 hours. */
export async function sendEmail(
  settings: MailConfig,
  to: string,
  message: EmailMessage,
  idempotencyKey: string,
): Promise<boolean> {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${settings.resendKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ from: settings.from, to: [to], ...message }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) console.error(`Email failed (${response.status}).`);
    return response.ok;
  } catch {
    console.error("Email could not reach the email service.");
    return false;
  }
}
