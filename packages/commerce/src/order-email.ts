import { SUPPORT_EMAIL } from "./brand";
import { DELIVERY_DAYS } from "./policies";
import type { EmailMessage } from "./waitlist-email";

export function thankYouEmail(orderName: string): EmailMessage {
  const heading = "Thank you.";
  const lines = [
    `Order ${orderName} is in.`,
    "Your Iced Jesus Piece is being prepared. Chain included.",
    `We'll email tracking when it ships. Allow up to ${DELIVERY_DAYS} days.`,
    `Questions: ${SUPPORT_EMAIL}`,
  ];
  const footer =
    "True Pointers Legacy, legacybytp.com. You got this email because you placed an order.";
  const text = [heading, ...lines, "See it: https://www.legacybytp.com", footer].join("\n\n");
  const paragraph = (line: string) => `<p style="margin:0 0 16px">${escapeHtml(line)}</p>`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#F5FAFF;color:#14060A;font:16px/1.55 Arial,sans-serif"><div style="max-width:480px;margin:0 auto;padding:32px;background:#FFFFFF;border:1px solid #C8D1DC"><h1 style="margin:0 0 16px;font:400 26px/1.2 Georgia,serif">${escapeHtml(heading)}</h1>${lines.map(paragraph).join("")}<p style="margin:0 0 24px"><a href="https://www.legacybytp.com" style="display:inline-block;padding:14px 28px;background:#B51232;color:#FFFFFF;font-weight:700;text-decoration:none">See the piece</a></p><p style="margin:0;color:#55474c;font-size:13px">${escapeHtml(footer)}</p></div></body></html>`;
  return { subject: "Your Iced Jesus Piece is in", text, html };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
