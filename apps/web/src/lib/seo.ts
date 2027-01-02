import {
  SUPPORT_EMAIL,
  discovery,
  marketing,
  SEARCH_KEYWORDS,
  type Product,
} from "@truepointers/commerce";
import { media } from "./media";
import { publicSiteOrigin } from "./site";

export const FACEBOOK_PAGE_URL = "https://www.facebook.com/profile.php?id=61596015515329";

export const publicRoutes = [
  "/",
  "/support",
  "/policies/shipping",
  "/policies/returns",
  "/policies/care",
  "/policies/warranty",
  "/policies/privacy",
  "/policies/terms",
] as const;

export function absoluteUrl(path = "/"): string {
  const origin = publicSiteOrigin();
  if (path === "/") return origin;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

export function pageMetadata(input: { title: string; description: string; path: string }) {
  const url = absoluteUrl(input.path);
  return {
    title: input.title,
    description: input.description,
    keywords: [...SEARCH_KEYWORDS],
    alternates: { canonical: input.path },
    openGraph: {
      type: "website" as const,
      url,
      siteName: discovery.siteName,
      title: input.title,
      description: input.description,
      images: [{ url: media.share.src, alt: discovery.heroAlt }],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: input.title,
      description: input.description,
      images: [media.share.src],
    },
  };
}

export function organizationGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "JewelryStore"],
        "@id": `${absoluteUrl()}/#house`,
        name: discovery.siteName,
        alternateName: [discovery.brandShort, "legacybytp.com"],
        url: absoluteUrl(),
        description: discovery.homeDescription,
        email: SUPPORT_EMAIL,
        sameAs: [FACEBOOK_PAGE_URL],
        areaServed: "US",
      },
      {
        "@type": "WebSite",
        "@id": `${absoluteUrl()}/#site`,
        name: discovery.brandShort,
        alternateName: [discovery.siteName, "legacybytp.com"],
        url: absoluteUrl(),
        description: discovery.homeDescription,
        publisher: { "@id": `${absoluteUrl()}/#house` },
        inLanguage: "en-US",
      },
    ],
  };
}

/** Price and stock come from the Shopify product, never from site copy. */
export function listingGraph(product: Product) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: marketing.name,
    description: discovery.homeDescription,
    image: product.images[0]?.url ?? absoluteUrl(media.share.src),
    brand: { "@type": "Brand", name: "True Pointers" },
    offers: product.variants.map((variant) => ({
      "@type": "Offer",
      name: variant.title,
      price: variant.price.amount,
      priceCurrency: variant.price.currencyCode,
      availability: `https://schema.org/${variant.availableForSale ? "InStock" : "OutOfStock"}`,
      url: absoluteUrl(),
    })),
  };
}

/** Escapes "<" so Shopify text can never close the script tag it is embedded in. */
export function jsonLd(graph: unknown): string {
  return JSON.stringify(graph).replaceAll("<", "\\u003c");
}
