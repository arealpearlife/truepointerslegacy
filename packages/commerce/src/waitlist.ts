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
  heading: "Join the waiting list",
  open: `The first ${VOUCHER_LIMIT} people to join get a ${formatMoney(voucherAmount())} voucher by email.`,
  full: `All ${VOUCHER_LIMIT} vouchers are claimed. Join and we'll email you when the necklace is released.`,
  releasePrice: "At release, plus shipping and taxes.",
  emailLabel: "Email",
  join: "Join the list",
  joining: "Joining",
  consent: "We'll email you about this necklace. You can unsubscribe at any time.",
  joinedVoucher: `You're in the first ${VOUCHER_LIMIT}. Your ${formatMoney(voucherAmount())} voucher is on its way to your inbox. Check spam if you don't see it.`,
  joined: "You're on the list. We'll email you when the necklace is released.",
  voucherSaved: "Your voucher is saved on this device. It comes off in your cart at release.",
  invalidEmail: "Enter a valid email address.",
  failed: "We could not add you to the list. Please try again.",
  emailFailed: "You're on the list, but your email did not send. Please press Join again.",
} as const;
