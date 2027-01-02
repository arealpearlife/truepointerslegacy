import Link from "next/link";
import {
  PRODUCT_HANDLE,
  TASTEMAKER_CODE,
  appliedCustomerCode,
  cartSavings,
  formatMoney,
  isAoCode,
  isVoucherCode,
  marketing,
  type Cart,
} from "@truepointers/commerce";
import { beginCheckout } from "@/app/cart/actions";
import { media } from "@/lib/media";
import { CartLineControls, CheckoutForm, DiscountForm } from "./cart-controls";
import { LocalHoldPanel } from "./local-hold-form";
import { PayLaterMethods } from "./pay-later-methods";

export function CartView({
  cart,
  hold = false,
  localDelivery = false,
}: {
  cart: Cart | null;
  hold?: boolean;
  localDelivery?: boolean;
}) {
  if (!cart || cart.lines.length === 0) {
    return (
      <>
        <p>{marketing.emptyCart}</p>
        <Link className="button primary" href="/">
          {marketing.backToNecklace}
        </Link>
      </>
    );
  }
  const savings = cartSavings(cart);
  const appliedCode = appliedCustomerCode(cart) ?? TASTEMAKER_CODE;
  const usesVoucher = cart.discountCodes.some(
    (discount) => discount.applicable && isVoucherCode(discount.code.toUpperCase()),
  );
  const aoApplied = cart.discountCodes.some(
    (discount) => discount.applicable && isAoCode(discount.code),
  );
  return (
    <>
      {cart.lines.map((line) => {
        const photo =
          line.image?.url ??
          (line.productHandle === PRODUCT_HANDLE ? media.heroTall.src : media.chainVideo.poster);
        return (
          <article className="cart-line" key={line.id}>
            <img src={photo} alt="" width={96} height={120} />
            <div>
              <h2>{line.productHandle === PRODUCT_HANDLE ? marketing.name : line.productTitle}</h2>
              <p className="note">
                {line.selectedOptions.map((option) => option.value).join(" · ")}
              </p>
              <CartLineControls line={line} />
            </div>
            <p className="cart-line-price">{formatMoney(line.listTotal)}</p>
          </article>
        );
      })}
      <dl className="cart-summary">
        {savings ? (
          <div className="savings">
            <dt>{usesVoucher ? marketing.voucher : marketing.discount}</dt>
            <dd>−{formatMoney(savings)}</dd>
          </div>
        ) : null}
        <div className="cart-total">
          <dt>{marketing.cartTotal}</dt>
          <dd>{formatMoney(cart.total)}</dd>
        </div>
      </dl>
      <DiscountForm code={appliedCode} />
      <p className="note">{marketing.deliveryNote}</p>
      <p className="note">
        {hold
          ? marketing.localShipping
          : aoApplied
            ? marketing.aoShipping
            : localDelivery
              ? marketing.localDeliveryShipping
              : marketing.shippingFrom}
      </p>
      <p className="note">{marketing.support}</p>
      <LocalHoldPanel hold={hold}>
        <CheckoutForm action={beginCheckout} />
        <PayLaterMethods />
      </LocalHoldPanel>
    </>
  );
}
