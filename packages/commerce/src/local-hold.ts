import { SUPPORT_EMAIL } from "./brand";
import type { EmailMessage } from "./waitlist-email";
import { normalizeEmail } from "./waitlist";
import type { Cart } from "./types";

/** Local hold uses the same Virginia-area states as the lowest shipping zone. */
export const LOCAL_HOLD_STATES = ["VA", "DC", "MD"] as const;

export type LocalHoldState = (typeof LOCAL_HOLD_STATES)[number];

export const CUSTOMER_HOLD_ERROR = "Could not place the hold. Try again.";
export const CUSTOMER_HOLD_EMAIL = "Enter a valid email.";
export const CUSTOMER_HOLD_STATE = "Local hold is for VA, DC, and MD.";
export const CUSTOMER_HOLD_ACTIVE = "This piece is on hold. Switch to purchase when you are ready.";

export function normalizeLocalHoldState(value: unknown): LocalHoldState | null {
  if (typeof value !== "string") return null;
  const state = value.trim().toUpperCase();
  return LOCAL_HOLD_STATES.find((item) => item === state) ?? null;
}

export function localHoldRequest(input: {
  email: unknown;
  state: unknown;
}): { email: string; state: LocalHoldState } | { error: string } {
  const email = normalizeEmail(input.email);
  if (!email) return { error: CUSTOMER_HOLD_EMAIL };
  const state = normalizeLocalHoldState(input.state);
  if (!state) return { error: CUSTOMER_HOLD_STATE };
  return { email, state };
}

export function localHoldSupportEmail(input: {
  email: string;
  state: LocalHoldState;
  cart: Cart;
}): EmailMessage {
  const lines = input.cart.lines.map(
    (line) =>
      `${line.productTitle} · ${line.selectedOptions.map((option) => option.value).join(" / ")} · qty ${line.quantity}`,
  );
  return holdMessage({
    subject: "Local hold request",
    heading: "Local hold.",
    lines: [
      `Buyer: ${input.email}`,
      `State: ${input.state}`,
      ...lines,
      `Cart total: $${input.cart.total.amount}`,
      "The piece is on hold. No payment yet.",
    ],
    footer: "True Pointers Legacy. A buyer asked for a local hold.",
    button: { label: "Open the shop", link: "https://www.legacybytp.com/cart" },
  });
}

export function localHoldBuyerEmail(): EmailMessage {
  return holdMessage({
    subject: "Your piece is on hold",
    heading: "On hold.",
    lines: [
      "Your Iced Jesus Piece is held for local delivery. No shipping. No payment yet.",
      `Email ${SUPPORT_EMAIL} to finish the details.`,
      "When you are ready, open the cart and switch the hold to purchase.",
    ],
    footer:
      "True Pointers Legacy, legacybytp.com. You got this email because you asked for a local hold.",
    button: { label: "Open the cart", link: "https://www.legacybytp.com/cart" },
  });
}

function holdMessage(input: {
  subject: string;
  heading: string;
  lines: string[];
  footer: string;
  button: { label: string; link: string };
}): EmailMessage {
  const { subject, heading, lines, footer, button } = input;
  const text = [heading, ...lines, `${button.label}: ${button.link}`, footer].join("\n\n");
  const paragraph = (line: string) => `<p style="margin:0 0 16px">${escapeHtml(line)}</p>`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#F5FAFF;color:#14060A;font:16px/1.55 Arial,sans-serif"><div style="max-width:480px;margin:0 auto;padding:32px;background:#FFFFFF;border:1px solid #C8D1DC"><h1 style="margin:0 0 16px;font:400 26px/1.2 Georgia,serif">${escapeHtml(heading)}</h1>${lines.map(paragraph).join("")}<p style="margin:0 0 24px"><a href="${escapeHtml(button.link)}" style="display:inline-block;padding:14px 28px;background:#B51232;color:#FFFFFF;font-weight:700;text-decoration:none">${escapeHtml(button.label)}</a></p><p style="margin:0;color:#55474c;font-size:13px">${escapeHtml(footer)}</p></div></body></html>`;
  return { subject, text, html };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
