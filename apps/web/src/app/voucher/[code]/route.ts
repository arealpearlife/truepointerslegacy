import { redirect } from "next/navigation";
import { hasDiscountCode, isVoucherCode } from "@truepointers/commerce";
import { getCart } from "@/lib/cart";
import { getStorefront } from "@/lib/shopify";
import { saveVoucher } from "@/lib/voucher";

/** The link in the voucher email. Saves the code, and applies it to a cart already started. */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase();
  if (!isVoucherCode(code)) redirect("/");
  await saveVoucher(code);
  const cart = await getCart();
  if (!cart || cart.lines.length === 0) redirect("/");
  if (!hasDiscountCode(cart, code)) {
    const client = await getStorefront();
    await client.setDiscountCodes(cart.id, [
      ...cart.discountCodes.map((discount) => discount.code),
      code,
    ]);
  }
  redirect("/cart");
}
