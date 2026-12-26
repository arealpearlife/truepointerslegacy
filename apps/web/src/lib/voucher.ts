import "server-only";

import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import {
  isVoucherCode,
  voucherOfferFrom,
  type Product,
  type VoucherOffer,
} from "@truepointers/commerce";
import { createStorefrontClient } from "@truepointers/commerce/shopify";
import { storefrontConfig } from "./shopify";

const VOUCHER_COOKIE = "tp_voucher";

export async function saveVoucher(code: string): Promise<void> {
  const jar = await cookies();
  jar.set(VOUCHER_COOKIE, code, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
}

export async function savedVoucher(): Promise<string | null> {
  const code = (await cookies()).get(VOUCHER_COOKIE)?.value ?? "";
  return isVoucherCode(code) ? code : null;
}

// Shopify has no public "is this code still valid" query, so this prices a throwaway cart and
// reads whether the code applied. The answer is kept for a minute.
const readVoucherOffer = unstable_cache(
  async (variantId: string, code: string): Promise<VoucherOffer | null> => {
    const client = createStorefrontClient(storefrontConfig());
    const result = await client.createCart(variantId, 1, [code]);
    if (!result.ok) throw new Error("The voucher could not be read.");
    return voucherOfferFrom(result.data);
  },
  ["voucher-offer"],
  { revalidate: 60 },
);

/** The visitor's voucher while Shopify still honours it. Null hides every mention of it. */
export async function getVoucherOffer(product: Product): Promise<VoucherOffer | null> {
  const code = await savedVoucher();
  const variant = product.variants.find((item) => item.availableForSale);
  if (!code || !variant) return null;
  try {
    return await readVoucherOffer(variant.id, code);
  } catch {
    return null;
  }
}
