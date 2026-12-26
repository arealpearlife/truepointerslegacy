import { describe, expect, it } from "vitest";
import { auditApprovedPrices } from "../src/approval";
import {
  PAY_LATER_METHODS,
  choiceNotes,
  hasBannedPublicLanguage,
  marketing,
  marketingViolations,
} from "../src/brand";
import { loadListing } from "../src/catalog";
import { discovery } from "../src/discovery";
import { cartSavings, hasDiscountCode, voucherOfferFrom, voucherOfferLine } from "../src/voucher";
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
import { TEST_VOUCHER, listing, pricedCart, variantId } from "../src/testing";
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
      expect(selectionMessage(product, { stoneSize: "5 mm", chainLength })).toMatch(/sold out/);
    }
    expect(isSoldOut(listing([]), { stoneSize: "5 mm", chainLength: null })).toBe(false);
  });

  it("shows one price before and after a choice", () => {
    const product = listing();
    expect(formatMoney(singlePrice(product)!)).toBe("$389");
    for (const stoneSize of APPROVED_STONE_SIZES) {
      for (const chainLength of APPROVED_CHAIN_LENGTHS) {
        expect(displayPrice(product, { stoneSize, chainLength })?.amount).toBe("389.00");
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
    expect(voucherOfferLine(offer!)).toBe(
      "Your voucher takes $99 off. Pay $290, applied in your cart.",
    );
  });

  it("disappears when the voucher is used up or missing", () => {
    expect(voucherOfferFrom(pricedCart("used-up"))).toBeNull();
    expect(cartSavings(pricedCart("used-up"))).toBeNull();
    expect(hasDiscountCode(pricedCart("used-up"), TEST_VOUCHER)).toBe(true);
    expect(voucherOfferFrom(pricedCart())).toBeNull();
    expect(hasDiscountCode(pricedCart(), TEST_VOUCHER)).toBe(false);
  });
});

describe("public copy", () => {
  it("keeps stone names and pressure off the page", () => {
    expect(marketingViolations()).toEqual([]);
    const copy = [...Object.values(marketing), ...Object.values(choiceNotes)].join(" ");
    expect(copy).not.toMatch(/hurry|last chance|act now|don't miss|only \d+ left/i);
    expect(copy).not.toMatch(/flawless/i);
    expect(hasBannedPublicLanguage("cubic zirconia")).toBe(true);
    expect(PAY_LATER_METHODS.map((method) => method.label)).toEqual([
      "Shop Pay",
      "Klarna",
      "Afterpay",
    ]);
  });

  it("explains every choice", () => {
    for (const value of [...APPROVED_STONE_SIZES, ...APPROVED_CHAIN_LENGTHS]) {
      expect(choiceNotes[value]).toBeTruthy();
    }
  });

  it("names the pendant and the house for search", () => {
    expect(discovery.homeTitle).toMatch(/Jesus pendant/);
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
