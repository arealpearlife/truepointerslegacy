import { beforeEach, describe, expect, it, vi } from "vitest";
import { CHAIN_HANDLES, PRODUCT_HANDLE, TASTEMAKER_CODE } from "@truepointers/commerce";
import {
  TEST_AO,
  TEST_LOCAL_SHIPPING,
  TEST_TASTEMAKER,
  TEST_VOUCHER,
  listing,
  pricedCart,
  variantId,
} from "@truepointers/commerce/testing";
import { idleActionState } from "@/lib/action-state";
import {
  addToCart,
  applyDiscountCode,
  beginCheckout,
  releaseLocalHold,
  requestLocalHold,
} from "./actions";

const store = vi.hoisted(() => ({
  createCart: vi.fn(),
  addLines: vi.fn(),
  setDiscountCodes: vi.fn(),
  getProduct: vi.fn(),
  getCart: vi.fn(),
  saveCartId: vi.fn(),
  savedVoucher: vi.fn(),
  currentCartId: vi.fn(),
  cartOnHold: vi.fn(),
  cartOnLocalDelivery: vi.fn(),
  saveLocalHold: vi.fn(),
  saveLocalDelivery: vi.fn(),
  clearLocalHold: vi.fn(),
  mailConfig: vi.fn(),
  sendEmail: vi.fn(),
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
vi.mock("@/lib/ao-shipping", () => ({
  AO_SHIPPING_CODE: "AOSHIP7K2M9Q",
  LOCAL_SHIPPING_CODE: "HOLD9P4M2K7Q",
  discountCodesForApply: (code: string, localDelivery = false) =>
    code === "AO" ? ["AO", "AOSHIP7K2M9Q"] : localDelivery ? [code, "HOLD9P4M2K7Q"] : [code],
  isPrivateShippingCode: (code: string) =>
    ["AOSHIP7K2M9Q", "HOLD9P4M2K7Q"].includes(code.trim().toUpperCase()),
}));
vi.mock("@/lib/local-hold", () => ({
  cartOnHold: store.cartOnHold,
  cartOnLocalDelivery: store.cartOnLocalDelivery,
  saveLocalHold: store.saveLocalHold,
  saveLocalDelivery: store.saveLocalDelivery,
  clearLocalHold: store.clearLocalHold,
}));
vi.mock("@/lib/mail", () => ({
  mailConfig: store.mailConfig,
  sendEmail: store.sendEmail,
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
  store.cartOnHold.mockResolvedValue(false);
  store.cartOnLocalDelivery.mockResolvedValue(false);
  store.mailConfig.mockReturnValue(null);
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

  it("refuses pay later while the cart is on a local hold", async () => {
    store.getCart.mockResolvedValue(pricedCart("applied"));
    store.cartOnHold.mockResolvedValue(true);
    expect(
      (await addToCart(idleActionState, choice("4 mm", "44 inches", "pay-later"))).error,
    ).toMatch(/on hold/i);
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

  it("applies AO with free shipping and leaves TASTEMAKER as the default code", async () => {
    store.getCart.mockResolvedValue(pricedCart("tastemaker"));
    store.setDiscountCodes.mockResolvedValue({ ok: true, data: pricedCart("ao") });
    const data = new FormData();
    data.set("code", " ao ");
    expect(await applyDiscountCode(idleActionState, data)).toEqual({ error: null });
    expect(store.setDiscountCodes).toHaveBeenCalledWith(pricedCart("tastemaker").id, [
      TEST_AO,
      "AOSHIP7K2M9Q",
    ]);
  });

  it("refuses the paired shipping code if it is typed alone", async () => {
    store.getCart.mockResolvedValue(pricedCart("tastemaker"));
    const data = new FormData();
    data.set("code", "AOSHIP7K2M9Q");
    expect((await applyDiscountCode(idleActionState, data)).error).toMatch(/did not apply/i);
    expect(store.setDiscountCodes).not.toHaveBeenCalled();
  });

  it("refuses the local delivery shipping code if it is typed alone", async () => {
    store.getCart.mockResolvedValue(pricedCart("tastemaker"));
    const data = new FormData();
    data.set("code", TEST_LOCAL_SHIPPING);
    expect((await applyDiscountCode(idleActionState, data)).error).toMatch(/did not apply/i);
    expect(store.setDiscountCodes).not.toHaveBeenCalled();
  });

  it("keeps local delivery shipping when a hold-to-purchase cart changes codes", async () => {
    store.getCart.mockResolvedValue(pricedCart("tastemaker"));
    store.cartOnLocalDelivery.mockResolvedValue(true);
    store.setDiscountCodes.mockResolvedValue({ ok: true, data: pricedCart("tastemaker") });
    const data = new FormData();
    data.set("code", " tastemaker ");
    expect(await applyDiscountCode(idleActionState, data)).toEqual({ error: null });
    expect(store.setDiscountCodes).toHaveBeenCalledWith(pricedCart("tastemaker").id, [
      TEST_TASTEMAKER,
      TEST_LOCAL_SHIPPING,
    ]);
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

  it("refuses checkout while the cart is on a local hold", async () => {
    store.getCart.mockResolvedValue(pricedCart("tastemaker"));
    store.cartOnHold.mockResolvedValue(true);
    expect((await beginCheckout(idleActionState, new FormData())).error).toMatch(/on hold/i);
  });

  it("keeps AO on the cart instead of putting TASTEMAKER back", async () => {
    store.getCart.mockResolvedValue(pricedCart("ao"));
    store.savedVoucher.mockResolvedValue(null);
    await expect(beginCheckout(idleActionState, new FormData())).rejects.toThrow(
      "redirect:https://rcvvv5-tk.myshopify.com/",
    );
    expect(store.setDiscountCodes).not.toHaveBeenCalled();
  });

  it("keeps local delivery shipping on a hold-to-purchase checkout", async () => {
    store.getCart.mockResolvedValue(pricedCart("tastemaker"));
    store.savedVoucher.mockResolvedValue(null);
    store.cartOnLocalDelivery.mockResolvedValue(true);
    store.setDiscountCodes.mockResolvedValue({ ok: true, data: pricedCart("tastemaker") });
    await expect(beginCheckout(idleActionState, new FormData())).rejects.toThrow(
      "redirect:https://rcvvv5-tk.myshopify.com/",
    );
    expect(store.setDiscountCodes).toHaveBeenCalledWith(pricedCart("tastemaker").id, [
      TEST_TASTEMAKER,
      TEST_LOCAL_SHIPPING,
    ]);
  });
});

describe("local hold", () => {
  it("holds the cart for a local buyer and emails support", async () => {
    store.getCart.mockResolvedValue(pricedCart("tastemaker"));
    store.mailConfig.mockReturnValue({
      resendKey: "re_synthetic",
      from: "vouchers@legacybytp.com",
    });
    store.sendEmail.mockResolvedValue(true);
    const data = new FormData();
    data.set("email", "buyer@example.com");
    data.set("state", "VA");
    expect(await requestLocalHold(idleActionState, data)).toEqual({ error: null });
    expect(store.saveLocalHold).toHaveBeenCalledWith(pricedCart("tastemaker").id);
    expect(store.sendEmail).toHaveBeenCalledTimes(2);
    expect(store.sendEmail.mock.calls[0]?.[1]).toBe("realpearapp@icloud.com");
  });

  it("refuses a hold outside the local states", async () => {
    store.getCart.mockResolvedValue(pricedCart("tastemaker"));
    const data = new FormData();
    data.set("email", "buyer@example.com");
    data.set("state", "CA");
    expect((await requestLocalHold(idleActionState, data)).error).toMatch(/VA, DC, and MD/);
    expect(store.saveLocalHold).not.toHaveBeenCalled();
  });

  it("lets the buyer switch a hold back to purchase with no shipping charge", async () => {
    store.getCart.mockResolvedValue(pricedCart("tastemaker"));
    store.savedVoucher.mockResolvedValue(null);
    store.setDiscountCodes.mockResolvedValue({ ok: true, data: pricedCart("tastemaker") });
    expect(await releaseLocalHold(idleActionState, new FormData())).toEqual({ error: null });
    expect(store.clearLocalHold).toHaveBeenCalledOnce();
    expect(store.saveLocalDelivery).toHaveBeenCalledWith(pricedCart("tastemaker").id);
    expect(store.setDiscountCodes).toHaveBeenCalledWith(pricedCart("tastemaker").id, [
      TEST_TASTEMAKER,
      TEST_LOCAL_SHIPPING,
    ]);
  });
});
