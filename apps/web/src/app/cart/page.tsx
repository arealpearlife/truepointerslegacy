import { marketing } from "@truepointers/commerce";
import { CartView } from "@/components/cart-view";
import { getCart } from "@/lib/cart";
import { cartOnHold, cartOnLocalDelivery } from "@/lib/local-hold";

export const metadata = { title: "Cart", robots: { index: false, follow: false } };

export default async function CartPage() {
  const cart = await getCart();
  const hold = cart ? await cartOnHold(cart.id) : false;
  const localDelivery = cart ? await cartOnLocalDelivery(cart.id) : false;
  return (
    <main id="main" className="cart container">
      <h1>{marketing.cartTitle}</h1>
      <CartView cart={cart} hold={hold} localDelivery={localDelivery} />
    </main>
  );
}
