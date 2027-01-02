import { beforeEach, describe, expect, it, vi } from "vitest";
import { CHAIN_HANDLES, PRODUCT_HANDLE, TASTEMAKER_CODE } from "@truepointers/commerce";
import {
  TEST_TASTEMAKER,
  TEST_VOUCHER,
  listing,
  pricedCart,
  variantId,
} from "@truepointers/commerce/testing";
import { idleActionState } from "@/lib/action-state";
import { addToCart, applyDiscountCode, beginCheckout } from "./actions";

const store = vi.hoisted(() => ({
  createCart: vi.fn(),
  addLines: vi.fn(),
  setDiscountCodes: vi.fn(),
  getProduct: vi.fn(),
  getCart: vi.fn(),
  saveCartId: vi.fn(),
  savedVoucher: vi.fn(),
  currentCartId: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("@/lib/shopify", () => ({ getStorefront: async () => store }));
vi.mock("@/lib/voucher", () => ({ savedVoucher: store.savedVoucher }));
vi.mock("@/lib/catalog", () => ({ getProduct: store.getProduct }));
vi.mock("@/lib/cart", () => ({
  getCart: store.getCart,
  saveCartId: store.saveCartId,
  currentCartId: store.currentCartId,
}));

function choice(
  stoneSize: string,
  chainLength: string,
  intent = "cart",
  handle: string = PRODUCT_HANDLE,
): FormData {
  const data = new FormData();
  data.set("handle", handle);
  data.set("stone-size", stoneSize);
  data.set("chain-length", chainLength);
  data.set("intent", intent);
  return data;
}

beforeEach(() => {
  vi.resetAllMocks();
  store.getProduct.mockResolvedValue(listing());
  store.getCart.mockResolvedValue(null);
  store.savedVoucher.mockResolvedValue(TEST_VOUCHER);
  store.createCart.mockResolvedValue({ ok: true, data: pricedCart("applied") });
});

describe("addToCart", () => {
  it("starts a cart with the saved voucher and opens the cart", async () => {
    await expect(addToCart(idleActionState, choice("4 mm", "44 inches"))).rejects.toThrow(
      "redirect:/cart",
    );
    expect(store.createCart).toHaveBeenCalledWith(variantId("4 mm", "44 inches"), 1, [
      TEST_VOUCHER,
    ]);
  });

  it("sells an unlisted chain by its own handle", async () => {
    const data = choice("4 mm", "44 inches", "cart", CHAIN_HANDLES[0]);
    await expect(addToCart(idleActionState, data)).rejects.toThrow("redirect:/cart");
    expect(store.getProduct).toHaveBeenCalledWith(CHAIN_HANDLES[0]);
  });

  it("applies TASTEMAKER when there is no waitlist voucher", async () => {
    store.savedVoucher.mockResolvedValue(null);
    store.createCart.mockResolvedValue({ ok: true, data: pricedCart("tastemaker") });
    await expect(addToCart(idleActionState, choice("4 mm", "44 inches"))).rejects.toThrow(
      "redirect:/cart",
    );
    expect(store.createCart).toHaveBeenCalledWith(variantId("4 mm", "44 inches"), 1, [
      TASTEMAKER_CODE,
    ]);
    expect(store.setDiscountCodes).not.toHaveBeenCalled();
  });

  it("sends pay later straight to Shopify checkout", async () => {
    await expect(
      addToCart(idleActionState, choice("4 mm", "44 inches", "pay-later")),
    ).rejects.toThrow("redirect:https://rcvvv5-tk.myshopify.com/");
  });

  it("does not add a second necklace when pay later is pressed again", async () => {
    store.getCart.mockResolvedValue(pricedCart("applied"));
    await expect(
      addToCart(idleActionState, choice("4 mm", "44 inches", "pay-later")),
    ).rejects.toThrow("redirect:https://");
    expect(store.addLines).not.toHaveBeenCalled();
  });

  it("adds the voucher to an older cart and still sells if Shopify refuses it", async () => {
    store.getCart.mockResolvedValue(pricedCart());
    store.addLines.mockResolvedValue({ ok: true, data: pricedCart() });
    store.setDiscountCodes.mockResolvedValue({ ok: false, code: "rejected", message: "no" });
    await expect(addToCart(idleActionState, choice("3 mm", "40 inches"))).rejects.toThrow(
      "redirect:/cart",
    );
    expect(store.setDiscountCodes).toHaveBeenCalledWith(pricedCart().id, [TEST_VOUCHER]);
  });

  it("refuses 5 mm, an incomplete choice, and an unpublished listing", async () => {
    expect((await addToCart(idleActionState, choice("5 mm", "44 inches"))).error).toMatch(
      /sold out/i,
    );
    expect((await addToCart(idleActionState, choice("4 mm", ""))).error).toMatch(
      /width and length/,
    );
    store.getProduct.mockResolvedValue(null);
    expect((await addToCart(idleActionState, choice("4 mm", "44 inches"))).error).toMatch(
      /Not for sale/,
    );
    expect(store.createCart).not.toHaveBeenCalled();
  });
});

describe("applyDiscountCode", () => {
  it("applies TASTEMAKER and keeps the $99 Shopify took off", async () => {
    store.getCart.mockResolvedValue(pricedCart());
    store.setDiscountCodes.mockResolvedValue({ ok: true, data: pricedCart("tastemaker") });
    const data = new FormData();
    data.set("code", " tastemaker ");
    expect(await applyDiscountCode(idleActionState, data)).toEqual({ error: null });
    expect(store.setDiscountCodes).toHaveBeenCalledWith(pricedCart().id, [TEST_TASTEMAKER]);
  });

  it("asks again when Shopify does not honour the code", async () => {
    store.getCart.mockResolvedValue(pricedCart("tastemaker"));
    store.setDiscountCodes
      .mockResolvedValueOnce({ ok: true, data: pricedCart() })
      .mockResolvedValueOnce({ ok: true, data: pricedCart("tastemaker") });
    const data = new FormData();
    data.set("code", "NOPE");
    expect((await applyDiscountCode(idleActionState, data)).error).toMatch(/did not apply/i);
    expect(store.setDiscountCodes).toHaveBeenNthCalledWith(2, pricedCart().id, ["TASTEMAKER"]);
  });
});

describe("beginCheckout", () => {
  it("puts TASTEMAKER on a cart that has no code yet", async () => {
    store.getCart.mockResolvedValue(pricedCart());
    store.savedVoucher.mockResolvedValue(null);
    store.setDiscountCodes.mockResolvedValue({ ok: true, data: pricedCart("tastemaker") });
    await expect(beginCheckout(idleActionState, new FormData())).rejects.toThrow(
      "redirect:https://rcvvv5-tk.myshopify.com/",
    );
    expect(store.setDiscountCodes).toHaveBeenCalledWith(pricedCart().id, [TASTEMAKER_CODE]);
  });
});
