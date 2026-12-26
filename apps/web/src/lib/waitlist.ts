import "server-only";

import { createHmac } from "node:crypto";
import { unstable_cache } from "next/cache";
import {
  STORE_DOMAIN,
  VOUCHER_ALPHABET,
  VOUCHER_LENGTH,
  VOUCHER_LIMIT,
  VOUCHER_PREFIX,
  claimVoucher,
  voucherEmail,
  vouchersLeft,
  welcomeEmail,
  type EmailMessage,
} from "@truepointers/commerce";
import { createWaitlistAdmin, type WaitlistAdmin } from "@truepointers/commerce/shopify-admin";
import { absoluteUrl } from "./seo";

type WaitlistConfig = {
  clientId: string;
  clientSecret: string;
  voucherSecret: string;
  resendKey: string;
  from: string;
};

let admin: WaitlistAdmin | null = null;

/** All five settings, or null. The form only appears when every one is present. */
function config(): WaitlistConfig | null {
  const clientId = process.env.SHOPIFY_ADMIN_CLIENT_ID?.trim();
  const clientSecret = process.env.SHOPIFY_ADMIN_CLIENT_SECRET?.trim();
  const voucherSecret = process.env.WAITLIST_VOUCHER_SECRET?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.WAITLIST_FROM_EMAIL?.trim();
  if (!clientId || !clientSecret || !voucherSecret || !resendKey || !from) return null;
  return { clientId, clientSecret, voucherSecret, resendKey, from };
}

function adminFor(settings: WaitlistConfig): WaitlistAdmin {
  admin ??= createWaitlistAdmin({
    domain: process.env.SHOPIFY_STORE_DOMAIN?.trim() || STORE_DOMAIN,
    clientId: settings.clientId,
    clientSecret: settings.clientSecret,
  });
  return admin;
}

/** One fixed, unguessable code per place in line. Changing the secret restarts the line. */
export function voucherCodes(secret: string): string[] {
  return Array.from({ length: VOUCHER_LIMIT }, (_, index) => {
    const digest = createHmac("sha256", secret)
      .update(`voucher:${index + 1}`)
      .digest();
    const letters = [...digest.subarray(0, VOUCHER_LENGTH)].map(
      (byte) => VOUCHER_ALPHABET[byte % VOUCHER_ALPHABET.length],
    );
    return VOUCHER_PREFIX + letters.join("");
  });
}

/** Null until the necklace exists in Shopify, because a voucher needs a product to belong to. */
const readVouchersLeft = unstable_cache(
  async (): Promise<number | null> => {
    const settings = config();
    if (!settings) return null;
    const store = adminFor(settings);
    if (!(await store.findNecklace())) return null;
    return vouchersLeft(await store.readVouchers(voucherCodes(settings.voucherSecret)));
  },
  ["waitlist-vouchers-left"],
  { revalidate: 60 },
);

export type WaitlistState = { ready: false } | { ready: true; vouchersOpen: boolean };

export async function getWaitlistState(): Promise<WaitlistState> {
  if (!config()) return { ready: false };
  try {
    const left = await readVouchersLeft();
    return left === null ? { ready: false } : { ready: true, vouchersOpen: left > 0 };
  } catch {
    // Without a count the page must not promise a voucher, but people can still join.
    return { ready: true, vouchersOpen: false };
  }
}

export type JoinResult = { voucher: boolean; emailed: boolean };

export async function joinWaitlist(email: string): Promise<JoinResult> {
  const settings = config();
  if (!settings) throw new Error("The waiting list is not set up.");
  const store = adminFor(settings);
  const memberId = await store.saveMember(email);
  const code = await claimVoucher(store, voucherCodes(settings.voucherSecret), memberId);
  const message = code
    ? voucherEmail(code, absoluteUrl(`/voucher/${code}`))
    : welcomeEmail(absoluteUrl());
  const kind = code ? "voucher" : "welcome";
  return {
    voucher: code !== null,
    emailed: await sendEmail(settings, email, message, `waitlist-${kind}-${memberId}`),
  };
}

/**
 * Resend ignores a repeat of the same key for 24 hours. Pressing Join twice sends one email, and
 * nobody can use the form to flood someone else's inbox. A failed send can be retried.
 */
async function sendEmail(
  settings: WaitlistConfig,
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
    if (!response.ok) console.error(`Waiting list email failed (${response.status}).`);
    return response.ok;
  } catch {
    console.error("Waiting list email could not reach the email service.");
    return false;
  }
}
