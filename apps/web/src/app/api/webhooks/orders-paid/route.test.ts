import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { POST } from "./route";

const secret = "synthetic-webhook-secret";
const payload = JSON.stringify({ id: 42, name: "#1002", email: "buyer@example.com" });

function request(body: string, hmac: string | null): Request {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (hmac) headers.set("x-shopify-hmac-sha256", hmac);
  return new Request("https://www.legacybytp.com/api/webhooks/orders-paid", {
    method: "POST",
    headers,
    body,
  });
}

function sign(body: string): string {
  return createHmac("sha256", secret).update(body, "utf8").digest("base64");
}

beforeEach(() => {
  vi.stubEnv("SHOPIFY_WEBHOOK_SECRET", secret);
  vi.stubEnv("RESEND_API_KEY", "re_synthetic");
  vi.stubEnv("WAITLIST_FROM_EMAIL", "True Pointers Legacy <vouchers@legacybytp.com>");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}", { status: 200 })),
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("orders-paid webhook", () => {
  it("sends the thank-you email for a paid order", async () => {
    const response = await POST(request(payload, sign(payload)));
    expect(response.status).toBe(200);
    expect(fetch).toHaveBeenCalledOnce();
    const [, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(String(init?.body)).toContain("Your Iced Jesus Piece is in");
    expect(String(init?.body)).toContain("buyer@example.com");
    expect((init?.headers as Record<string, string>)["Idempotency-Key"]).toBe("thank-you-42");
  });

  it("refuses an unsigned webhook", async () => {
    const response = await POST(request(payload, null));
    expect(response.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
});
