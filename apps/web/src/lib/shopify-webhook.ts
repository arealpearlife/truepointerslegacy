import { createHmac, timingSafeEqual } from "node:crypto";

/** True when Shopify signed this body with the webhook secret. */
export function isShopifyWebhook(
  rawBody: string,
  hmacHeader: string | null,
  secret: string,
): boolean {
  if (!hmacHeader || !secret) return false;
  const digest = createHmac("sha256", secret).update(rawBody, "utf8").digest();
  let given: Buffer;
  try {
    given = Buffer.from(hmacHeader, "base64");
  } catch {
    return false;
  }
  return given.length === digest.length && timingSafeEqual(given, digest);
}

export function orderThankYouTarget(
  payload: unknown,
): { email: string; orderName: string; orderId: string } | null {
  if (typeof payload !== "object" || payload === null) return null;
  const order = payload as {
    email?: unknown;
    name?: unknown;
    id?: unknown;
    order_number?: unknown;
  };
  const email = typeof order.email === "string" ? order.email.trim().toLowerCase() : "";
  if (!/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z0-9-]{2,}$/.test(email) || email.length > 254)
    return null;
  const orderId =
    typeof order.id === "number" || typeof order.id === "string" ? String(order.id) : "";
  if (!orderId) return null;
  const orderName =
    typeof order.name === "string" && order.name.trim()
      ? order.name.trim()
      : typeof order.order_number === "number"
        ? `#${order.order_number}`
        : orderId;
  return { email, orderName, orderId };
}
