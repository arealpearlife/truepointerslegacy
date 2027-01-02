import { thankYouEmail } from "@truepointers/commerce";
import { mailConfig, sendEmail } from "@/lib/mail";
import { isShopifyWebhook, orderThankYouTarget } from "@/lib/shopify-webhook";

export async function POST(request: Request) {
  const secret =
    process.env.SHOPIFY_WEBHOOK_SECRET?.trim() || process.env.SHOPIFY_ADMIN_CLIENT_SECRET?.trim();
  const rawBody = await request.text();
  if (!secret || !isShopifyWebhook(rawBody, request.headers.get("x-shopify-hmac-sha256"), secret)) {
    return new Response("Unauthorized", { status: 401 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(rawBody) as unknown;
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const target = orderThankYouTarget(payload);
  const mail = mailConfig();
  if (!target || !mail) return new Response("Ignored", { status: 200 });
  const sent = await sendEmail(
    mail,
    target.email,
    thankYouEmail(target.orderName),
    `thank-you-${target.orderId}`,
  );
  return new Response(sent ? "Sent" : "Retry", { status: sent ? 200 : 500 });
}
