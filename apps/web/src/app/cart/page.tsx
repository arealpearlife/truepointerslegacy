import { marketing } from "@truepointers/commerce";
import { CartView } from "@/components/cart-view";
import { getCart } from "@/lib/cart";

export const metadata = { title: "Cart", robots: { index: false, follow: false } };

export default async function CartPage() {
  const cart = await getCart();
  return (
    <main id="main" className="cart container">
      <h1>{marketing.cartTitle}</h1>
      <CartView cart={cart} />
    </main>
  );
}
