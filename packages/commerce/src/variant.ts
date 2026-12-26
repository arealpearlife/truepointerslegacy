import {
  CHAIN_LENGTH,
  CUSTOMER_CONFIGURATION_UNAVAILABLE,
  CUSTOMER_SELECT_CONFIGURATION,
  CUSTOMER_UNAVAILABLE,
  STONE_SIZE,
} from "./store";
import type { Money, Product, Resolution, Selection, Variant } from "./types";

export function optionValues(product: Product, name: string): string[] {
  return product.options.find((option) => option.name === name)?.values ?? [];
}

export function selectedOption(variant: Variant, name: string): string | null {
  return variant.selectedOptions.find((option) => option.name === name)?.value ?? null;
}

export function resolveVariant(product: Product, selection: Selection): Resolution {
  if (!selection.stoneSize || !selection.chainLength) {
    return { status: "incomplete" };
  }
  const sizes = optionValues(product, STONE_SIZE);
  const lengths = optionValues(product, CHAIN_LENGTH);
  if (!sizes.includes(selection.stoneSize) || !lengths.includes(selection.chainLength)) {
    return { status: "invalid" };
  }
  const matches = matchingVariants(product, selection);
  if (matches.length > 1) {
    return { status: "ambiguous" };
  }
  const variant = matches[0];
  if (!variant || !variant.availableForSale) {
    return { status: "unavailable", variant: variant ?? null };
  }
  return { status: "available", variant };
}

/** True when nothing matching the given part of a selection can be bought. */
export function isSoldOut(product: Product, selection: Selection): boolean {
  return !matchingVariants(product, selection).some((variant) => variant.availableForSale);
}

/** The price shared by every variant, or null when Shopify's prices differ. */
export function singlePrice(product: Product): Money | null {
  const [first, ...rest] = product.variants;
  if (!first) return null;
  const same = rest.every(
    (variant) =>
      variant.price.cents === first.price.cents &&
      variant.price.currencyCode === first.price.currencyCode,
  );
  return same ? first.price : null;
}

/** The cheapest variant's price, for a "From" price when variants differ. */
export function lowestPrice(product: Product): Money | null {
  return product.variants.reduce<Money | null>(
    (low, { price }) => (low === null || price.cents < low.cents ? price : low),
    null,
  );
}

/** The selected variant's price, falling back to the one price every variant shares. */
export function displayPrice(product: Product, selection: Selection): Money | null {
  const resolution = resolveVariant(product, selection);
  if (
    (resolution.status === "available" || resolution.status === "unavailable") &&
    resolution.variant
  ) {
    return resolution.variant.price;
  }
  return singlePrice(product);
}

export function selectionMessage(product: Product | null, selection: Selection): string | null {
  if (!product) return CUSTOMER_UNAVAILABLE;
  const resolution = resolveVariant(product, selection);
  if (resolution.status === "incomplete") return CUSTOMER_SELECT_CONFIGURATION;
  if (resolution.status === "available") return null;
  return CUSTOMER_CONFIGURATION_UNAVAILABLE;
}

function matchingVariants(product: Product, selection: Selection): Variant[] {
  return product.variants.filter(
    (variant) =>
      (!selection.stoneSize || selectedOption(variant, STONE_SIZE) === selection.stoneSize) &&
      (!selection.chainLength || selectedOption(variant, CHAIN_LENGTH) === selection.chainLength),
  );
}
