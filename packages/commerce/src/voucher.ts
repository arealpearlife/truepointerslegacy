import { formatMoney } from "./money";
import type { Cart, Money } from "./types";
import { isVoucherCode } from "./waitlist";

export type VoucherOffer = {
  savings: Money;
  price: Money;
};

export function hasDiscountCode(cart: Cart, code: string): boolean {
  return cart.discountCodes.some((discount) => discount.code.toUpperCase() === code);
}

/** What Shopify took off this cart, or null when no discount code is in effect. */
export function cartSavings(cart: Cart): Money | null {
  if (!cart.discountCodes.some((discount) => discount.applicable)) return null;
  const { currencyCode } = cart.total;
  const listed = cart.lines.reduce((sum, line) => sum + line.listTotal.cents, 0);
  const cents = listed - cart.total.cents;
  if (cents <= 0 || cart.lines.some((line) => line.listTotal.currencyCode !== currencyCode)) {
    return null;
  }
  return { amount: (cents / 100).toFixed(2), currencyCode, cents };
}

/** Reads a voucher's effect from a cart Shopify has already priced. Never assumes an amount. */
export function voucherOfferFrom(cart: Cart): VoucherOffer | null {
  const active = cart.discountCodes.some(
    (discount) => isVoucherCode(discount.code.toUpperCase()) && discount.applicable,
  );
  const savings = active ? cartSavings(cart) : null;
  return savings ? { savings, price: cart.total } : null;
}

export function voucherOfferLine(offer: VoucherOffer): string {
  return `Your voucher takes ${formatMoney(offer.savings)} off. Pay ${formatMoney(offer.price)}, applied in your cart.`;
}
