import {
  APPROVED_CHAIN_LENGTHS,
  APPROVED_STONE_SIZES,
  type ChainLength,
  type StoneSize,
} from "./store";
import type { Product } from "./types";
import { resolveVariant } from "./variant";

/** Owner-approved price for every stone size and length. An audit check, not a price source. */
export const APPROVED_PRICE = "389.00";

export type PriceMismatch = {
  stoneSize: StoneSize;
  chainLength: ChainLength;
  issue: "missing" | "price";
  actual?: string;
};

export function auditApprovedPrices(product: Product): PriceMismatch[] {
  const mismatches: PriceMismatch[] = [];
  for (const stoneSize of APPROVED_STONE_SIZES) {
    for (const chainLength of APPROVED_CHAIN_LENGTHS) {
      const resolution = resolveVariant(product, { stoneSize, chainLength });
      if (
        (resolution.status !== "available" && resolution.status !== "unavailable") ||
        !resolution.variant
      ) {
        mismatches.push({ stoneSize, chainLength, issue: "missing" });
        continue;
      }
      const { price } = resolution.variant;
      if (price.currencyCode !== "USD" || price.amount !== APPROVED_PRICE) {
        mismatches.push({ stoneSize, chainLength, issue: "price", actual: price.amount });
      }
    }
  }
  return mismatches;
}
