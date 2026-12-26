import { APPROVED_PRICE } from "./approval";
import { formatMoney, parseMoney } from "./money";
import { VOUCHER_LIMIT, voucherAmount } from "./waitlist";

export type EmailMessage = { subject: string; text: string; html: string };

export function voucherEmail(code: string, link: string): EmailMessage {
  const amount = formatMoney(voucherAmount());
  const price = parseMoney(APPROVED_PRICE, "USD");
  const after = formatMoney({ ...price, cents: price.cents - voucherAmount().cents });
  return message({
    subject: `Your ${amount} voucher for the Legacy Jesus piece`,
    heading: `You're in the first ${VOUCHER_LIMIT}.`,
    lines: [
      `Your voucher takes ${amount} off the Legacy Jesus Pendant Necklace: ${after} instead of ${formatMoney(price)}, plus shipping and taxes.`,
      "Press the button to save it to your cart. You can also type the code at checkout. It works once, on one order, when the necklace is released.",
    ],
    code,
    button: { label: "Save my voucher", link },
  });
}

export function welcomeEmail(link: string): EmailMessage {
  return message({
    subject: "You're on the Legacy Jesus piece waiting list",
    heading: "You're on the list.",
    lines: [
      "We'll email you when the Legacy Jesus Pendant Necklace is released.",
      `The first ${VOUCHER_LIMIT} vouchers were already claimed when you joined.`,
    ],
    button: { label: "See the necklace", link },
  });
}

function message(input: {
  subject: string;
  heading: string;
  lines: string[];
  code?: string;
  button: { label: string; link: string };
}): EmailMessage {
  const { subject, heading, lines, code, button } = input;
  const footer =
    "True Pointers Legacy, legacybytp.com. You got this email because this address joined the waiting list.";
  const text = [
    heading,
    ...lines,
    ...(code ? [`Your code: ${code}`] : []),
    `${button.label}: ${button.link}`,
    footer,
  ].join("\n\n");
  const paragraph = (line: string) => `<p style="margin:0 0 16px">${escapeHtml(line)}</p>`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#F5FAFF;color:#14060A;font:16px/1.55 Arial,sans-serif"><div style="max-width:480px;margin:0 auto;padding:32px;background:#FFFFFF;border:1px solid #C8D1DC"><h1 style="margin:0 0 16px;font:400 26px/1.2 Georgia,serif">${escapeHtml(heading)}</h1>${lines.map(paragraph).join("")}${
    code
      ? `<p style="margin:0 0 24px;padding:16px;border:1px solid #C8D1DC;text-align:center;font-size:20px;font-weight:700;letter-spacing:1px">${escapeHtml(code)}</p>`
      : ""
  }<p style="margin:0 0 24px"><a href="${escapeHtml(button.link)}" style="display:inline-block;padding:14px 28px;background:#B51232;color:#FFFFFF;font-weight:700;text-decoration:none">${escapeHtml(button.label)}</a></p><p style="margin:0;color:#55474c;font-size:13px">${escapeHtml(footer)}</p></div></body></html>`;
  return { subject, text, html };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
