import { describe, expect, it, vi } from "vitest";
import { createWaitlistAdmin } from "../src/shopify/admin";
import {
  VOUCHER_LIMIT,
  claimVoucher,
  isVoucherCode,
  normalizeEmail,
  voucherTitle,
  vouchersLeft,
  type VoucherStore,
} from "../src/waitlist";
import { voucherEmail, welcomeEmail } from "../src/waitlist-email";
import { hasBannedPublicLanguage } from "../src/brand";
import { PRODUCT_HANDLE } from "../src/store";
import { TEST_VOUCHER } from "../src/testing";

const codes = Array.from({ length: VOUCHER_LIMIT }, (_, index) => `CODE-${index + 1}`);

/** Behaves like Shopify: one title per code, and a duplicate code is refused. */
function shopifyLike() {
  const issued = new Map<string, string>();
  const store: VoucherStore = {
    readVouchers: async (asked) => asked.map((code) => issued.get(code) ?? null),
    createVoucher: async ({ code, title }) => {
      await Promise.resolve();
      if (issued.has(code)) return false;
      issued.set(code, title);
      return true;
    },
  };
  return { issued, store };
}

describe("first 10 vouchers", () => {
  it("gives the first ten members one voucher each and the eleventh none", async () => {
    const { store, issued } = shopifyLike();
    for (let member = 1; member <= VOUCHER_LIMIT; member += 1) {
      expect(await claimVoucher(store, codes, String(member))).toBe(`CODE-${member}`);
    }
    expect(await claimVoucher(store, codes, "11")).toBeNull();
    expect(issued.size).toBe(VOUCHER_LIMIT);
    expect(vouchersLeft(await store.readVouchers(codes))).toBe(0);
  });

  it("never gives out more than ten when everyone joins at once", async () => {
    const { store, issued } = shopifyLike();
    const claims = await Promise.all(
      Array.from({ length: 25 }, (_, index) => claimVoucher(store, codes, String(index + 1))),
    );
    const winners = claims.filter((code) => code !== null);
    expect(winners).toHaveLength(VOUCHER_LIMIT);
    expect(new Set(winners).size).toBe(VOUCHER_LIMIT);
    expect(issued.size).toBe(VOUCHER_LIMIT);
  });

  it("returns the same voucher when a member joins again, even at the same moment", async () => {
    const { store, issued } = shopifyLike();
    const twice = await Promise.all([
      claimVoucher(store, codes, "7"),
      claimVoucher(store, codes, "7"),
    ]);
    expect(twice).toEqual(["CODE-1", "CODE-1"]);
    expect(await claimVoucher(store, codes, "7")).toBe("CODE-1");
    expect(issued.size).toBe(1);
  });

  it("does not mix up members whose ids end alike", async () => {
    const { store } = shopifyLike();
    expect(await claimVoucher(store, codes, "123")).toBe("CODE-1");
    expect(await claimVoucher(store, codes, "23")).toBe("CODE-2");
  });
});

describe("waiting list input and email", () => {
  it("tidies real addresses and refuses the rest", () => {
    expect(normalizeEmail("  Buyer@Example.com ")).toBe("buyer@example.com");
    for (const bad of [
      "",
      "buyer",
      "a@b",
      "a b@example.com",
      "a@example.com, b@example.com",
      null,
    ]) {
      expect(normalizeEmail(bad)).toBeNull();
    }
    expect(isVoucherCode(TEST_VOUCHER)).toBe(true);
    expect(isVoucherCode("FIRST10")).toBe(false);
  });

  it("emails the code, the link, and the true price", () => {
    const link = `https://www.legacybytp.com/voucher/${TEST_VOUCHER}`;
    const email = voucherEmail(TEST_VOUCHER, link);
    for (const body of [email.text, email.html]) {
      expect(body).toContain(TEST_VOUCHER);
      expect(body).toContain(link);
      expect(body).toMatch(/\$126 instead of \$225, plus shipping and taxes/);
      expect(hasBannedPublicLanguage(body)).toBe(false);
    }
    expect(welcomeEmail("https://www.legacybytp.com").text).not.toMatch(/\$99|Your code/);
  });
});

describe("Shopify waiting list client", () => {
  function admin(reply: (query: string) => unknown) {
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith("/admin/oauth/access_token")) {
        return Response.json({ access_token: "synthetic-token", expires_in: 86399 });
      }
      return Response.json({ data: reply(JSON.parse(String(init.body)).query as string) });
    });
    const client = createWaitlistAdmin({
      domain: "rcvvv5-tk.myshopify.com",
      clientId: "synthetic-id",
      clientSecret: "synthetic-secret",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    const variables = () =>
      fetchImpl.mock.calls
        .filter(([url]) => url.endsWith("/graphql.json"))
        .map(([, init]) => JSON.parse(String(init.body)).variables);
    return { client, fetchImpl, variables };
  }

  it("saves a new member as a tagged, subscribed customer and signs in once", async () => {
    const { client, fetchImpl, variables } = admin(() => ({
      customerCreate: { customer: { id: "gid://shopify/Customer/42" }, userErrors: [] },
    }));
    expect(await client.saveMember("buyer@example.com")).toBe("42");
    await client.saveMember("other@example.com");
    expect(variables()[0].input).toMatchObject({
      email: "buyer@example.com",
      tags: ["jesus-piece-waitlist"],
      emailMarketingConsent: { marketingState: "SUBSCRIBED" },
    });
    const signIns = fetchImpl.mock.calls.filter(([url]) => url.endsWith("access_token"));
    expect(signIns).toHaveLength(1);
  });

  it("adds an existing customer to the list instead of failing", async () => {
    const { client } = admin((query) => {
      if (query.includes("customerCreate")) {
        return { customerCreate: { customer: null, userErrors: [{ message: "taken" }] } };
      }
      if (query.includes("customerByIdentifier")) {
        return { customerByIdentifier: { id: "gid://shopify/Customer/7" } };
      }
      return {
        tagsAdd: { userErrors: [] },
        customerEmailMarketingConsentUpdate: { userErrors: [] },
      };
    });
    expect(await client.saveMember("buyer@example.com")).toBe("7");
  });

  it("creates a $99 voucher for the pendant necklace only, once, and reports a taken code", async () => {
    let userErrors: { message: string; code: string }[] = [];
    const { client, variables } = admin((query) =>
      query.includes("WaitlistNecklace")
        ? { productByIdentifier: { id: "gid://shopify/Product/9" } }
        : { discountCodeBasicCreate: { userErrors } },
    );
    const voucher = { code: TEST_VOUCHER, title: voucherTitle(1, "42") };
    expect(await client.createVoucher(voucher)).toBe(true);
    expect(variables()[0]).toEqual({ identifier: { handle: PRODUCT_HANDLE } });
    expect(variables()[1].discount).toMatchObject({
      code: TEST_VOUCHER,
      usageLimit: 1,
      combinesWith: {
        productDiscounts: false,
        orderDiscounts: false,
        shippingDiscounts: true,
      },
      customerGets: {
        value: { discountAmount: { amount: "99.00", appliesOnEachItem: false } },
        items: { products: { productsToAdd: ["gid://shopify/Product/9"] } },
      },
    });
    userErrors = [{ message: "taken", code: "TAKEN" }];
    expect(await client.createVoucher(voucher)).toBe(false);
    userErrors = [{ message: "bad", code: "INVALID" }];
    await expect(client.createVoucher(voucher)).rejects.toThrow(/could not create/);
  });

  it("issues no voucher before the necklace exists in Shopify", async () => {
    const { client } = admin(() => ({ productByIdentifier: null }));
    expect(await client.findNecklace()).toBeNull();
    await expect(
      client.createVoucher({ code: TEST_VOUCHER, title: voucherTitle(1, "42") }),
    ).rejects.toThrow(/not in Shopify yet/);
  });

  it("reads which vouchers exist in the order asked", async () => {
    const { client } = admin(() => ({ v0: { codeDiscount: { title: "first" } }, v1: null }));
    expect(await client.readVouchers(["A", "B"])).toEqual(["first", null]);
  });
});
