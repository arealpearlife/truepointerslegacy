export const STORE_DOMAIN = "rcvvv5-tk.myshopify.com";
export const PUBLIC_SITE_HOST = "legacybytp.com";
export const PUBLIC_SITE_URL = "https://www.legacybytp.com";
export const STOREFRONT_API_VERSION = "2026-10";

/** The one piece the storefront sells. The handle must match the Shopify product. */
export const PRODUCT_HANDLE = "true-pointers-legacy-jesus-pendant-necklace";
export const PRODUCT_TITLE = "Iced Jesus Piece";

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

export const CUSTOMER_UNAVAILABLE = "Not for sale yet.";
export const CUSTOMER_CONFIGURATION_UNAVAILABLE = "Sold out. Pick another size.";
export const CUSTOMER_SELECT_CONFIGURATION = "Pick a width and length.";
export const CUSTOMER_CHECKOUT_ERROR = "Could not reach checkout. Try again.";
export const CUSTOMER_CART_ERROR = "Could not update the cart.";
export const CUSTOMER_DISCOUNT_ERROR = "That code did not apply.";
