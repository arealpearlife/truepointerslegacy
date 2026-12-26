import "server-only";

import { cache } from "react";
import { auditApprovedPrices } from "@truepointers/commerce/approval";
import {
  PRODUCT_HANDLE,
  isChainHandle,
  loadListing,
  type CommerceResult,
  type Product,
} from "@truepointers/commerce";
import { getStorefront } from "./shopify";

export const getListingResult = cache(async (): Promise<CommerceResult<Product | null>> => {
  const result = await loadListing(await getStorefront());
  if (result.ok && result.data) {
    const mismatches = auditApprovedPrices(result.data);
    if (mismatches.length > 0) {
      console.warn(`Approved price audit found ${mismatches.length} difference(s).`);
    }
  }
  return result;
});

/** The pendant necklace or an unlisted chain. Any other handle is not sold here. */
export const getProduct = cache(async (handle: string): Promise<Product | null> => {
  if (handle !== PRODUCT_HANDLE && !isChainHandle(handle)) return null;
  const result =
    handle === PRODUCT_HANDLE
      ? await getListingResult()
      : await (await getStorefront()).productByHandle(handle);
  return result.ok ? result.data : null;
});
