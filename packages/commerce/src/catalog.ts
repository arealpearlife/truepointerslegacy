import { PRODUCT_HANDLE } from "./store";
import type { CommerceResult, Product } from "./types";

export type ProductSource = {
  productByHandle(handle: string): Promise<CommerceResult<Product | null>>;
};

/** The one listing. A successful null means Shopify has not published it yet. */
export function loadListing(source: ProductSource): Promise<CommerceResult<Product | null>> {
  return source.productByHandle(PRODUCT_HANDLE);
}
