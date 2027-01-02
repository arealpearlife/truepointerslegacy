import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isShopifyWebhook, orderThankYouTarget } from "./shopify-webhook";

const secret = "synthetic-webhook-secret";
const body = JSON.stringify({
  id: 1001,
  name: "#1001",
  email: "Buyer@Example.com",
});

function sign(payload: string): string {
  return createHmac("sha256", secret).update(payload, "utf8").digest("base64");
}

describe("Shopify order webhook", () => {
  it("accepts a signed body and reads the buyer", () => {
    expect(isShopifyWebhook(body, sign(body), secret)).toBe(true);
    expect(orderThankYouTarget(JSON.parse(body))).toEqual({
      email: "buyer@example.com",
      orderName: "#1001",
      orderId: "1001",
    });
  });

  it("rejects a bad signature or a missing address", () => {
    expect(isShopifyWebhook(body, sign("other"), secret)).toBe(false);
    expect(isShopifyWebhook(body, null, secret)).toBe(false);
    expect(orderThankYouTarget({ id: 1, email: "nope" })).toBeNull();
  });
});
