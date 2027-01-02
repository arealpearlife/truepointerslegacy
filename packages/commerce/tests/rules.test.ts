import { describe, expect, it } from "vitest";
import { auditApprovedPrices } from "../src/approval";
import {
  PAY_LATER_METHODS,
  hasBannedPublicLanguage,
  marketing,
  marketingViolations,
} from "../src/brand";
import { loadListing } from "../src/catalog";
import { discovery } from "../src/discovery";
import { cartSavings, hasDiscountCode, voucherOfferFrom, voucherOfferLine } from "../src/voucher";
import {
  AO_CODE,
  TASTEMAKER_CODE,
  appliedCustomerCode,
  checkoutDiscountCode,
  isAoCode,
  isPrivateShippingCode,
  isTastemakerCode,
  normalizeDiscountCode,
} from "../src/discount";
import { thankYouEmail } from "../src/order-email";
import { localHoldBuyerEmail, localHoldRequest, localHoldSupportEmail } from "../src/local-hold";
import { formatMoney, parseMoney } from "../src/money";
import {
  RETURN_WINDOW_DAYS,
  SHIPPING_ZONES,
  allPolicyText,
  shippingRateForState,
  shopifyPolicyHtml,
} from "../src/policies";
import { isCartLineId, normalizeQuantity } from "../src/quantity";
import { APPROVED_CHAIN_LENGTHS, APPROVED_STONE_SIZES, PRODUCT_HANDLE } from "../src/store";
import {
  TEST_AO_SHIPPING,
  TEST_LOCAL_SHIPPING,
  TEST_VOUCHER,
  listing,
  pricedCart,
  variantId,
} from "../src/testing";
import {
  displayPrice,
  isSoldOut,
  resolveVariant,
  selectionMessage,
  singlePrice,
} from "../src/variant";

describe("the one listing", () => {
  it("resolves only the exact selected configuration", () => {
    const resolved = resolveVariant(listing(), { stoneSize: "4 mm", chainLength: "48 inches" });
    expect(resolved.status).toBe("available");
    if (resolved.status === "available") {
      expect(resolved.variant.id).toBe(variantId("4 mm", "48 inches"));
    }
    expect(resolveVariant(listing(), { stoneSize: "3 mm", chainLength: null }).status).toBe(
      "incomplete",
    );
    expect(resolveVariant(listing(), { stoneSize: "3 mm", chainLength: "20 inches" }).status).toBe(
      "invalid",
    );
  });

  it("never resolves a duplicated variant", () => {
    const product = listing();
    product.variants.push({ ...product.variants[0]! });
    expect(resolveVariant(product, { stoneSize: "3 mm", chainLength: "40 inches" }).status).toBe(
      "ambiguous",
    );
  });

  it("reads 5 mm as sold out in every length from Shopify stock", () => {
    const product = listing();
    expect(isSoldOut(product, { stoneSize: "5 mm", chainLength: null })).toBe(true);
    expect(isSoldOut(product, { stoneSize: "4 mm", chainLength: null })).toBe(false);
    for (const chainLength of APPROVED_CHAIN_LENGTHS) {
      expect(resolveVariant(product, { stoneSize: "5 mm", chainLength }).status).toBe(
        "unavailable",
      );
      expect(selectionMessage(product, { stoneSize: "5 mm", chainLength })).toMatch(/sold out/i);
    }
    expect(isSoldOut(listing([]), { stoneSize: "5 mm", chainLength: null })).toBe(false);
  });

  it("shows one price before and after a choice", () => {
    const product = listing();
    expect(formatMoney(singlePrice(product)!)).toBe("$225");
    for (const stoneSize of APPROVED_STONE_SIZES) {
      for (const chainLength of APPROVED_CHAIN_LENGTHS) {
        expect(displayPrice(product, { stoneSize, chainLength })?.amount).toBe("225.00");
      }
    }
  });

  it("shows no single price when Shopify prices differ", () => {
    const product = listing();
    product.variants[0] = { ...product.variants[0]!, price: parseMoney("399.00", "USD") };
    expect(singlePrice(product)).toBeNull();
    expect(displayPrice(product, { stoneSize: "3 mm", chainLength: "40 inches" })?.amount).toBe(
      "399.00",
    );
    expect(auditApprovedPrices(product)).toEqual([
      { stoneSize: "3 mm", chainLength: "40 inches", issue: "price", actual: "399.00" },
    ]);
    expect(auditApprovedPrices(listing())).toEqual([]);
  });

  it("asks Shopify for the pendant necklace only", async () => {
    const asked: string[] = [];
    const product = await loadListing({
      productByHandle: async (handle) => {
        asked.push(handle);
        return { ok: true, data: listing() };
      },
    });
    expect(asked).toEqual([PRODUCT_HANDLE]);
    expect(product.ok && product.data?.handle).toBe(PRODUCT_HANDLE);
    const offline = await loadListing({
      productByHandle: async () => ({ ok: false, code: "network", message: "offline" }),
    });
    expect(offline.ok).toBe(false);
  });
});

describe("voucher in the cart", () => {
  it("uses the amount Shopify took off", () => {
    const offer = voucherOfferFrom(pricedCart("applied"));
    expect(offer?.savings.amount).toBe("99.00");
    expect(voucherOfferLine(offer!)).toBe("$99 off. $126 in your cart.");
  });

  it("disappears when the voucher is used up or missing", () => {
    expect(voucherOfferFrom(pricedCart("used-up"))).toBeNull();
    expect(cartSavings(pricedCart("used-up"))).toBeNull();
    expect(hasDiscountCode(pricedCart("used-up"), TEST_VOUCHER)).toBe(true);
    expect(voucherOfferFrom(pricedCart())).toBeNull();
    expect(hasDiscountCode(pricedCart(), TEST_VOUCHER)).toBe(false);
  });

  it("reads TASTEMAKER as $99 off the necklace", () => {
    expect(normalizeDiscountCode(" tastemaker ")).toBe(TASTEMAKER_CODE);
    expect(isTastemakerCode("tastemaker")).toBe(true);
    expect(checkoutDiscountCode(null)).toBe(TASTEMAKER_CODE);
    expect(checkoutDiscountCode(TEST_VOUCHER)).toBe(TEST_VOUCHER);
    expect(cartSavings(pricedCart("tastemaker"))?.amount).toBe("99.00");
    expect(pricedCart("tastemaker").total.amount).toBe("126.00");
  });

  it("keeps AO private and prices that cart at $100", () => {
    expect(normalizeDiscountCode(" ao ")).toBe(AO_CODE);
    expect(isAoCode("ao")).toBe(true);
    expect(checkoutDiscountCode(null)).toBe(TASTEMAKER_CODE);
    expect(checkoutDiscountCode(null)).not.toBe(AO_CODE);
    expect(cartSavings(pricedCart("ao"))?.amount).toBe("125.00");
    expect(pricedCart("ao").total.amount).toBe("100.00");
    expect(appliedCustomerCode(pricedCart("ao"))).toBe(AO_CODE);
    expect(isPrivateShippingCode(TEST_AO_SHIPPING)).toBe(true);
    expect(isPrivateShippingCode(TEST_LOCAL_SHIPPING)).toBe(true);
    expect(isPrivateShippingCode(TASTEMAKER_CODE)).toBe(false);
  });
});

describe("thank-you email", () => {
  it("thanks the buyer and names the order", () => {
    const email = thankYouEmail("#1001");
    expect(email.subject).toBe("Your Iced Jesus Piece is in");
    for (const body of [email.text, email.html]) {
      expect(body).toContain("#1001");
      expect(body).toMatch(/30 days/);
      expect(body).toContain("Iced Jesus Piece");
      expect(body).toContain("realpearapp@icloud.com");
      expect(hasBannedPublicLanguage(body)).toBe(false);
    }
  });
});

describe("public copy", () => {
  it("keeps stone names and pressure off the page", () => {
    expect(marketingViolations()).toEqual([]);
    const copy = Object.values(marketing).join(" ");
    expect(copy).not.toMatch(/hurry|last chance|act now|don't miss|only \d+ left/i);
    expect(copy).not.toMatch(/flawless|iconic|hits last forever|all in one/i);
    expect(marketing.name).not.toMatch(/legacy/i);
    expect(marketing.materials).toBe("Steel. Lock clasp.");
    expect(marketing.shippingFrom).toBe("Shipping from $10.");
    expect(marketing.support).toBe("Questions: realpearapp@icloud.com");
    expect(marketing.soldOutAsk).toBe("5 mm is sold out. Email realpearapp@icloud.com.");
    expect(marketing.localHoldNote).toMatch(/No shipping/);
    expect(marketing.localHoldMail).toBe("Email realpearapp@icloud.com");
    expect(marketing.aoShipping).toBe("No shipping.");
    expect(marketing.localDeliveryShipping).toBe("No shipping.");
    expect(copy).not.toMatch(/\bAO\b/);
    expect(copy).not.toContain(TEST_LOCAL_SHIPPING);
    expect(copy).not.toContain(TEST_AO_SHIPPING);
    expect(hasBannedPublicLanguage("cubic zirconia")).toBe(true);
    expect(PAY_LATER_METHODS.map((method) => method.label)).toEqual([
      "Shop Pay",
      "Klarna",
      "Afterpay",
    ]);
  });

  it("does not lecture about sizes on the page", () => {
    expect(Object.values(marketing).join(" ")).not.toMatch(/how wide|how low|bolder line/i);
  });

  it("names the pendant and the house for search", () => {
    expect(discovery.homeTitle).toMatch(/Jesus piece/i);
    expect(discovery.homeTitle).toMatch(/Legacybytp/);
    expect(discovery.homeDescription).toMatch(/tennis necklace/i);
  });
});

describe("policies and quantities", () => {
  it("returns in 15 days, delivers within 30, and names no shipping origin", () => {
    expect(RETURN_WINDOW_DAYS).toBe(15);
    expect(shippingRateForState("VA")).toBe("10.00");
    expect(shippingRateForState("CA")).toBe("34.00");
    expect(shippingRateForState("AK")).toBe("40.00");
    expect(SHIPPING_ZONES.flatMap((zone) => [...zone.states])).toHaveLength(51);
    expect(allPolicyText()).toMatch(/15 days from delivery/);
    expect(allPolicyText()).toMatch(/up to 30 days from your order for delivery/);
    expect(allPolicyText()).not.toMatch(/Richmond/);
    expect(allPolicyText()).toMatch(/keep the chain and issue a partial refund/);
    expect(allPolicyText()).toMatch(/US orders of \$500 or more ship free/);
    expect(allPolicyText()).toMatch(/realpearapp@icloud.com/);
    expect(allPolicyText()).toMatch(/local hold/i);
    expect(allPolicyText()).toMatch(/no shipping charge/i);
    expect(hasBannedPublicLanguage(allPolicyText())).toBe(false);
    expect(shopifyPolicyHtml("returns")).toMatch(/<p>You have 15 days from delivery/);
    expect(shopifyPolicyHtml("warranty")).toMatch(/Orders of \$500 or more include 5 years/);
  });

  it("rejects unsafe quantities", () => {
    expect(normalizeQuantity("2")).toBe(2);
    expect(normalizeQuantity("0")).toBeNull();
    expect(normalizeQuantity("21")).toBeNull();
    expect(isCartLineId("gid://shopify/CartLine/1")).toBe(true);
  });
});

describe("local hold", () => {
  it("accepts only a real email in VA, DC, or MD", () => {
    expect(localHoldRequest({ email: " Buyer@Example.com ", state: "va" })).toEqual({
      email: "buyer@example.com",
      state: "VA",
    });
    expect(localHoldRequest({ email: "nope", state: "VA" })).toEqual({
      error: "Enter a valid email.",
    });
    expect(localHoldRequest({ email: "buyer@example.com", state: "CA" })).toEqual({
      error: "Local hold is for VA, DC, and MD.",
    });
  });

  it("emails support and the buyer without taking payment", () => {
    const support = localHoldSupportEmail({
      email: "buyer@example.com",
      state: "VA",
      cart: pricedCart("tastemaker"),
    });
    const buyer = localHoldBuyerEmail();
    expect(support.subject).toBe("Local hold request");
    expect(support.text).toContain("buyer@example.com");
    expect(support.text).toContain("No payment yet");
    expect(buyer.subject).toBe("Your piece is on hold");
    expect(buyer.text).toContain("realpearapp@icloud.com");
    expect(buyer.text).toMatch(/switch the hold to purchase/i);
    expect(hasBannedPublicLanguage(support.text + buyer.text)).toBe(false);
  });
});
