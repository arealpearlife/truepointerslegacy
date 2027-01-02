"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  CUSTOMER_CART_ERROR,
  CUSTOMER_CHECKOUT_ERROR,
  CUSTOMER_DISCOUNT_ERROR,
  CUSTOMER_HOLD_ACTIVE,
  CUSTOMER_UNAVAILABLE,
  SUPPORT_EMAIL,
  localHoldBuyerEmail,
  localHoldRequest,
  localHoldSupportEmail,
  appliedCustomerCode,
  checkoutDiscountCode,
  hasDiscountCode,
  isAoCode,
  isCartLineId,
  isPrivateShippingCode,
  normalizeDiscountCode,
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
import { discountCodesForApply } from "@/lib/ao-shipping";
import {
  cartOnHold,
  cartOnLocalDelivery,
  clearLocalHold,
  saveLocalDelivery,
  saveLocalHold,
} from "@/lib/local-hold";
import { mailConfig, sendEmail } from "@/lib/mail";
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

  const existing = await getCart();
  if (payLater && existing && (await cartOnHold(existing.id))) {
    return { error: CUSTOMER_HOLD_ACTIVE };
  }
  const client = await getStorefront();
  const result = await placeInCart(client, {
    cart: existing,
    variantId: resolution.variant.id,
    discountCode: checkoutDiscountCode(await savedVoucher()),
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
    discountCode,
    payLater,
  }: { cart: Cart | null; variantId: string; discountCode: string; payLater: boolean },
): Promise<CommerceResult<Cart>> {
  if (!cart) return client.createCart(variantId, 1, [discountCode]);
  // Returning from checkout and pressing pay later again must not add a second necklace.
  const alreadyAdded = cart.lines.some((line) => line.merchandiseId === variantId);
  const result: CommerceResult<Cart> =
    payLater && alreadyAdded
      ? { ok: true, data: cart }
      : await client.addLines(cart.id, [{ merchandiseId: variantId, quantity: 1 }]);
  if (!result.ok) return result;
  return applyCodeIfMissing(client, result.data, discountCode);
}

async function applyCodeIfMissing(
  client: StorefrontClient,
  cart: Cart,
  code: string,
): Promise<CommerceResult<Cart>> {
  if (cart.discountCodes.some((discount) => discount.applicable)) {
    return { ok: true, data: cart };
  }
  if (hasDiscountCode(cart, code)) return { ok: true, data: cart };
  const discounted = await client.setDiscountCodes(cart.id, [
    ...cart.discountCodes.map((discount) => discount.code),
    code,
  ]);
  return discounted.ok ? discounted : { ok: true, data: cart };
}

async function keepAoShipping(client: StorefrontClient, cart: Cart): Promise<CommerceResult<Cart>> {
  const codes = discountCodesForApply("AO");
  const present = codes.every((code) =>
    cart.discountCodes.some((discount) => discount.code.toUpperCase() === code),
  );
  if (present) return { ok: true, data: cart };
  const discounted = await client.setDiscountCodes(cart.id, codes);
  return discounted.ok ? discounted : { ok: true, data: cart };
}

async function keepLocalShipping(
  client: StorefrontClient,
  cart: Cart,
  fallbackCode: string,
): Promise<CommerceResult<Cart>> {
  const customer = appliedCustomerCode(cart) ?? fallbackCode;
  const codes = discountCodesForApply(customer, true);
  const present = codes.every((code) =>
    cart.discountCodes.some((discount) => discount.code.toUpperCase() === code),
  );
  if (present) return { ok: true, data: cart };
  const discounted = await client.setDiscountCodes(cart.id, codes);
  return discounted.ok ? discounted : { ok: true, data: cart };
}

export async function applyDiscountCode(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const code = normalizeDiscountCode(formData.get("code"));
  if (!code || isPrivateShippingCode(code)) return { error: CUSTOMER_DISCOUNT_ERROR };
  const cart = await getCart();
  if (!cart) return { error: CUSTOMER_CART_ERROR };
  const client = await getStorefront();
  const previous = cart.discountCodes.map((discount) => discount.code);
  const localDelivery = await cartOnLocalDelivery(cart.id);
  const result = await client.setDiscountCodes(cart.id, discountCodesForApply(code, localDelivery));
  if (!result.ok) return { error: result.message };
  const applied = isAoCode(code)
    ? result.data.discountCodes.some((discount) => isAoCode(discount.code) && discount.applicable)
    : result.data.discountCodes.some(
        (discount) => discount.code.toUpperCase() === code && discount.applicable,
      );
  if (!applied && previous.length > 0) {
    const restored = await client.setDiscountCodes(result.data.id, previous);
    if (restored.ok) await saveCartId(restored.data.id);
  } else {
    await saveCartId(result.data.id);
  }
  revalidatePath("/cart");
  return applied ? idleActionState : { error: CUSTOMER_DISCOUNT_ERROR };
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

export async function requestLocalHold(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const cart = await getCart();
  if (!cart || cart.lines.length === 0) return { error: CUSTOMER_CART_ERROR };
  const request = localHoldRequest({
    email: formData.get("email"),
    state: formData.get("state"),
  });
  if ("error" in request) return { error: request.error };
  await saveLocalHold(cart.id);
  const mail = mailConfig();
  if (mail) {
    const stamp = `${cart.id}-${request.email}`;
    await sendEmail(
      mail,
      SUPPORT_EMAIL,
      localHoldSupportEmail({ ...request, cart }),
      `local-hold-support-${stamp}`,
    );
    await sendEmail(mail, request.email, localHoldBuyerEmail(), `local-hold-buyer-${stamp}`);
  }
  revalidatePath("/cart");
  return idleActionState;
}

export async function releaseLocalHold(
  state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  void state;
  void formData;
  const cart = await getCart();
  await clearLocalHold();
  if (cart) {
    await saveLocalDelivery(cart.id);
    const client = await getStorefront();
    const discounted = await keepLocalShipping(
      client,
      cart,
      checkoutDiscountCode(await savedVoucher()),
    );
    if (discounted.ok) await saveCartId(discounted.data.id);
  }
  revalidatePath("/cart");
  return idleActionState;
}

export async function beginCheckout(state: ActionState, formData: FormData): Promise<ActionState> {
  void state;
  void formData;
  const cart = await getCart();
  if (!cart || !isTrustedCheckoutUrl(cart.checkoutUrl)) return { error: CUSTOMER_CHECKOUT_ERROR };
  if (await cartOnHold(cart.id)) return { error: CUSTOMER_HOLD_ACTIVE };
  const client = await getStorefront();
  const fallbackCode = checkoutDiscountCode(await savedVoucher());
  const discounted = cart.discountCodes.some(
    (discount) => discount.applicable && isAoCode(discount.code),
  )
    ? await keepAoShipping(client, cart)
    : (await cartOnLocalDelivery(cart.id))
      ? await keepLocalShipping(client, cart, fallbackCode)
      : await applyCodeIfMissing(client, cart, fallbackCode);
  const ready = discounted.ok ? discounted.data : cart;
  if (!isTrustedCheckoutUrl(ready.checkoutUrl)) return { error: CUSTOMER_CHECKOUT_ERROR };
  await saveCartId(ready.id);
  redirect(ready.checkoutUrl);
}
