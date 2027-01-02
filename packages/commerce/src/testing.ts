import { APPROVED_PRICE } from "./approval";
import { parseMoney } from "./money";
import {
  APPROVED_CHAIN_LENGTHS,
  APPROVED_STONE_SIZES,
  CHAIN_LENGTH,
  PRODUCT_HANDLE,
  PRODUCT_TITLE,
  STONE_SIZE,
  type ChainLength,
  type StoneSize,
} from "./store";
import type { Cart, Product, Variant } from "./types";

export const TEST_VOUCHER = "JESUS-TESTW2X3";

export function variantId(stoneSize: StoneSize, chainLength: ChainLength): string {
  const sizeIndex = APPROVED_STONE_SIZES.indexOf(stoneSize);
  const lengthIndex = APPROVED_CHAIN_LENGTHS.indexOf(chainLength);
  return `gid://shopify/ProductVariant/${1100 + sizeIndex * 10 + lengthIndex}`;
}

/** A synthetic listing that matches the approved offer: one price, 5 mm sold out. */
export function listing(soldOut: readonly StoneSize[] = ["5 mm"]): Product {
  const variants: Variant[] = APPROVED_STONE_SIZES.flatMap((stoneSize) =>
    APPROVED_CHAIN_LENGTHS.map((chainLength) => ({
      id: variantId(stoneSize, chainLength),
      title: `${stoneSize} / ${chainLength}`,
      availableForSale: !soldOut.includes(stoneSize),
      price: parseMoney(APPROVED_PRICE, "USD"),
      selectedOptions: [
        { name: STONE_SIZE, value: stoneSize },
        { name: CHAIN_LENGTH, value: chainLength },
      ],
      image: null,
    })),
  );
  return {
    id: "gid://shopify/Product/1",
    handle: PRODUCT_HANDLE,
    title: PRODUCT_TITLE,
    description: "",
    options: [
      { name: STONE_SIZE, values: [...APPROVED_STONE_SIZES] },
      { name: CHAIN_LENGTH, values: [...APPROVED_CHAIN_LENGTHS] },
    ],
    images: [],
    videos: [],
    variants,
  };
}

export const TEST_TASTEMAKER = "TASTEMAKER";

export const TEST_AO = "AO";
export const TEST_AO_SHIPPING = "AOSHIP7K2M9Q";
export const TEST_LOCAL_SHIPPING = "HOLD9P4M2K7Q";

/** A synthetic one-necklace cart, with or without a voucher in effect. */
export function pricedCart(
  voucher: "applied" | "used-up" | "none" | "tastemaker" | "ao" = "none",
): Cart {
  const list = parseMoney(APPROVED_PRICE, "USD");
  const discounted = voucher === "applied" || voucher === "tastemaker" || voucher === "ao";
  const paid =
    voucher === "ao"
      ? parseMoney("100.00", "USD")
      : discounted
        ? parseMoney("126.00", "USD")
        : list;
  const code =
    voucher === "ao" ? TEST_AO : voucher === "tastemaker" ? TEST_TASTEMAKER : TEST_VOUCHER;
  return {
    id: "gid://shopify/Cart/synthetic",
    checkoutUrl: "https://rcvvv5-tk.myshopify.com/cart/c/synthetic",
    totalQuantity: 1,
    subtotal: list,
    total: paid,
    discountCodes:
      voucher === "none"
        ? []
        : voucher === "ao"
          ? [
              { code: TEST_AO_SHIPPING, applicable: true },
              { code, applicable: true },
            ]
          : [{ code, applicable: discounted }],
    lines: [
      {
        id: "gid://shopify/CartLine/1",
        quantity: 1,
        merchandiseId: variantId("4 mm", "44 inches"),
        productTitle: PRODUCT_TITLE,
        productHandle: PRODUCT_HANDLE,
        selectedOptions: [
          { name: STONE_SIZE, value: "4 mm" },
          { name: CHAIN_LENGTH, value: "44 inches" },
        ],
        listTotal: list,
        total: paid,
        image: null,
      },
    ],
  };
}
