import { isVoucherCode } from "./waitlist";
import type { Cart } from "./types";

/** Public $99 code. Shopify owns the amount; this is the code the cart applies. */
export const TASTEMAKER_CODE = "TASTEMAKER";
export const DISCOUNT_AMOUNT = "99.00";

/** Private $125 code. $225 becomes $100. The cart never applies it on its own. */
export const AO_CODE = "AO";
export const AO_DISCOUNT_AMOUNT = "125.00";

/** Paired with AO so checkout shipping is free. Never shown in the discount box. */
export const AO_SHIPPING_CODE = "AOSHIP7K2M9Q";

/** Paired with a hold-to-purchase cart so local delivery has no shipping charge. */
export const LOCAL_SHIPPING_CODE = "HOLD9P4M2K7Q";

const discountPattern = /^[A-Z0-9][A-Z0-9_-]{1,39}$/;

/** A Shopify discount code, or null when the value cannot be one. */
export function normalizeDiscountCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return discountPattern.test(code) ? code : null;
}

export function isTastemakerCode(code: string): boolean {
  return code.trim().toUpperCase() === TASTEMAKER_CODE;
}

export function isAoCode(code: string): boolean {
  return code.trim().toUpperCase() === AO_CODE;
}

export function isPrivateShippingCode(code: string): boolean {
  const normalized = code.trim().toUpperCase();
  return normalized === AO_SHIPPING_CODE || normalized === LOCAL_SHIPPING_CODE;
}

/** The code the buyer should see. AO wins over a paired shipping code. */
export function appliedCustomerCode(cart: Cart): string | null {
  const codes = cart.discountCodes
    .filter((discount) => discount.applicable)
    .map((discount) => discount.code.toUpperCase())
    .filter((code) => !isPrivateShippingCode(code));
  return codes.find((code) => isAoCode(code)) ?? codes[0] ?? null;
}

/** Waitlist voucher first, then TASTEMAKER, so a saved first-10 code still wins. */
export function checkoutDiscountCode(savedVoucher: string | null): string {
  return savedVoucher && isVoucherCode(savedVoucher) ? savedVoucher : TASTEMAKER_CODE;
}
