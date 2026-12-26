export const STORE_DOMAIN = "rcvvv5-tk.myshopify.com";
export const PUBLIC_SITE_HOST = "legacybytp.com";
export const PUBLIC_SITE_URL = "https://www.legacybytp.com";
export const STOREFRONT_API_VERSION = "2026-10";

/** The one piece the storefront sells. The handle must match the Shopify product. */
export const PRODUCT_HANDLE = "true-pointers-legacy-jesus-pendant-necklace";
export const PRODUCT_TITLE = "True Pointers Legacy Jesus Pendant Necklace";

/** Chains sold on their own. Buyable by direct link, never linked or listed on the site. */
export const CHAIN_HANDLES = [
  "true-pointers-legacy-extended-tennis-chain",
  "true-pointers-flawless-extended-tennis-chain",
] as const;

export function isChainHandle(handle: string): boolean {
  return CHAIN_HANDLES.some((chain) => chain === handle);
}

export const STONE_SIZE = "Stone size";
export const CHAIN_LENGTH = "Chain length";

export const APPROVED_STONE_SIZES = ["3 mm", "4 mm", "5 mm"] as const;
export const APPROVED_CHAIN_LENGTHS = ["40 inches", "44 inches", "48 inches"] as const;

export type StoneSize = (typeof APPROVED_STONE_SIZES)[number];
export type ChainLength = (typeof APPROVED_CHAIN_LENGTHS)[number];

export const MAX_LINE_QUANTITY = 20;

export const CUSTOMER_UNAVAILABLE = "This piece is not available to purchase yet.";
export const CUSTOMER_CONFIGURATION_UNAVAILABLE =
  "That stone size and length is sold out. Please choose another.";
export const CUSTOMER_SELECT_CONFIGURATION = "Select a stone size and chain length.";
export const CUSTOMER_CHECKOUT_ERROR = "We could not reach checkout. Please try again.";
export const CUSTOMER_CART_ERROR = "Shopify could not update the cart.";
