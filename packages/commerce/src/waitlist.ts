import { formatMoney, parseMoney } from "./money";

/** The first people on the waiting list get one single-use voucher each. */
export const VOUCHER_LIMIT = 10;
export const VOUCHER_AMOUNT = "99.00";
export const WAITLIST_TAG = "jesus-piece-waitlist";

export const VOUCHER_PREFIX = "JESUS-";
/** 32 symbols with no 0, O, 1, or I, so a code can be read aloud and typed. */
export const VOUCHER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const VOUCHER_LENGTH = 8;

const voucherPattern = new RegExp(`^${VOUCHER_PREFIX}[${VOUCHER_ALPHABET}]{${VOUCHER_LENGTH}}$`);

export function isVoucherCode(code: string): boolean {
  return voucherPattern.test(code);
}

export function voucherAmount() {
  return parseMoney(VOUCHER_AMOUNT, "USD");
}

/** A tidy address, or null when it cannot be an email. */
export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z0-9-]{2,}$/.test(email)
    ? email
    : null;
}

export type VoucherStore = {
  /** The title of each voucher that exists, in the order asked. Null means not issued yet. */
  readVouchers(codes: readonly string[]): Promise<(string | null)[]>;
  /** False when the code already exists. Shopify enforces this, so it settles any race. */
  createVoucher(voucher: { code: string; title: string }): Promise<boolean>;
};

/**
 * Gives a member their voucher code, or null once every voucher is issued.
 *
 * Each place in line has one fixed code. Shopify refuses a duplicate code, so two people can
 * never hold the same place and no separate counter is needed. The title names the member, so
 * joining again returns the voucher they already have.
 */
export async function claimVoucher(
  store: VoucherStore,
  codes: readonly string[],
  memberId: string,
): Promise<string | null> {
  // A lost race moves the line forward by one, so one pass per place is enough, plus spares.
  for (let attempt = 0; attempt <= codes.length + 5; attempt += 1) {
    const titles = await store.readVouchers(codes);
    const mine = titles.findIndex((title) => title !== null && belongsTo(title, memberId));
    if (mine !== -1) return codes[mine] ?? null;
    const open = titles.indexOf(null);
    const code = codes[open];
    if (!code) return null;
    if (await store.createVoucher({ code, title: voucherTitle(open + 1, memberId) })) return code;
  }
  throw new Error("The voucher line did not settle.");
}

export function vouchersLeft(titles: readonly (string | null)[]): number {
  return titles.filter((title) => title === null).length;
}

export function voucherTitle(place: number, memberId: string): string {
  return `Jesus piece waitlist ${place} of ${VOUCHER_LIMIT} - customer ${memberId}`;
}

function belongsTo(title: string, memberId: string): boolean {
  return title.endsWith(` - customer ${memberId}`);
}

export const waitlistCopy = {
  cta: "Notify me",
  open: `First ${VOUCHER_LIMIT} get ${formatMoney(voucherAmount())} off.`,
  full: "We'll email you when it drops.",
  emailLabel: "Email",
  join: "Notify me",
  joining: "Sending",
  consent: "Only this piece. Unsubscribe any time.",
  joinedVoucher: `Check your inbox for ${formatMoney(voucherAmount())} off.`,
  joined: "You're on it.",
  voucherSaved: `${formatMoney(voucherAmount())} off is saved on this device.`,
  invalidEmail: "Enter a valid email.",
  failed: "Could not join. Try again.",
  emailFailed: "You're on the list. Press Notify me again to resend.",
} as const;
