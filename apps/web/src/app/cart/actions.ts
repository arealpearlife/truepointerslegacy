"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  CUSTOMER_CART_ERROR,
  CUSTOMER_CHECKOUT_ERROR,
  CUSTOMER_UNAVAILABLE,
  hasDiscountCode,
  isCartLineId,
  normalizeQuantity,
  resolveVariant,
  selectionMessage,
} from "@truepointers/commerce";
import type { Cart, CommerceResult } from "@truepointers/commerce";
import type { StorefrontClient } from "@truepointers/commerce/shopify";
import { isTrustedCheckoutUrl } from "@truepointers/commerce/shopify";
import { idleActionState, type ActionState } from "@/lib/action-state";
import { getProduct } from "@/lib/catalog";
import { currentCartId, getCart, saveCartId } from "@/lib/cart";
import { getStorefront } from "@/lib/shopify";
import { savedVoucher } from "@/lib/voucher";

export async function addToCart(_state: ActionState, formData: FormData): Promise<ActionState> {
  const payLater = formData.get("intent") === "pay-later";
  const product = await getProduct(String(formData.get("handle") ?? ""));
  if (!product) return { error: CUSTOMER_UNAVAILABLE };

  // The choice is resolved again here so a stale page can never buy a sold-out variant.
  const selection = {
    stoneSize: String(formData.get("stone-size") ?? "") || null,
    chainLength: String(formData.get("chain-length") ?? "") || null,
  };
  const resolution = resolveVariant(product, selection);
  if (resolution.status !== "available") return { error: selectionMessage(product, selection) };

  const client = await getStorefront();
  const result = await placeInCart(client, {
    cart: await getCart(),
    variantId: resolution.variant.id,
    voucher: await savedVoucher(),
    payLater,
  });
  if (!result.ok) return { error: result.message };
  await saveCartId(result.data.id);
  if (payLater && isTrustedCheckoutUrl(result.data.checkoutUrl)) {
    redirect(result.data.checkoutUrl);
  }
  redirect("/cart");
}

async function placeInCart(
  client: StorefrontClient,
  {
    cart,
    variantId,
    voucher,
    payLater,
  }: { cart: Cart | null; variantId: string; voucher: string | null; payLater: boolean },
): Promise<CommerceResult<Cart>> {
  if (!cart) return client.createCart(variantId, 1, voucher ? [voucher] : []);
  // Returning from checkout and pressing pay later again must not add a second necklace.
  const alreadyAdded = cart.lines.some((line) => line.merchandiseId === variantId);
  const result: CommerceResult<Cart> =
    payLater && alreadyAdded
      ? { ok: true, data: cart }
      : await client.addLines(cart.id, [{ merchandiseId: variantId, quantity: 1 }]);
  if (!result.ok || !voucher || hasDiscountCode(result.data, voucher)) return result;
  const discounted = await client.setDiscountCodes(result.data.id, [
    ...result.data.discountCodes.map((discount) => discount.code),
    voucher,
  ]);
  return discounted.ok ? discounted : result;
}

export async function updateLine(_state: ActionState, formData: FormData): Promise<ActionState> {
  const lineId = String(formData.get("lineId") ?? "");
  const quantity = normalizeQuantity(formData.get("quantity"));
  if (!isCartLineId(lineId) || quantity === null) return { error: CUSTOMER_CART_ERROR };
  const cartId = await currentCartId();
  if (!cartId) return { error: CUSTOMER_CART_ERROR };
  const client = await getStorefront();
  const result = await client.updateLines(cartId, [{ id: lineId, quantity }]);
  if (!result.ok) return { error: result.message };
  await saveCartId(result.data.id);
  revalidatePath("/cart");
  return idleActionState;
}

export async function removeLine(_state: ActionState, formData: FormData): Promise<ActionState> {
  const lineId = String(formData.get("lineId") ?? "");
  if (!isCartLineId(lineId)) return { error: CUSTOMER_CART_ERROR };
  const cartId = await currentCartId();
  if (!cartId) return { error: CUSTOMER_CART_ERROR };
  const client = await getStorefront();
  const result = await client.removeLines(cartId, [lineId]);
  if (!result.ok) return { error: result.message };
  await saveCartId(result.data.id);
  revalidatePath("/cart");
  return idleActionState;
}

export async function beginCheckout(state: ActionState, formData: FormData): Promise<ActionState> {
  void state;
  void formData;
  const cart = await getCart();
  if (!cart || !isTrustedCheckoutUrl(cart.checkoutUrl)) return { error: CUSTOMER_CHECKOUT_ERROR };
  redirect(cart.checkoutUrl);
}
