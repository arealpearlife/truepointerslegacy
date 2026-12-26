export const discovery = {
  brandShort: "Legacybytp",
  siteName: "True Pointers Legacy",
  titleTemplate: "%s · Legacybytp",
  homeTitle: "Iced Jesus piece tennis necklace · Legacybytp",
  homeDescription:
    "Iced Jesus piece tennis necklace. Chain included. Same price in every size. 40, 44, or 48 inches. Men's jewelry from Legacybytp.",
  heroAlt: "Iced tennis chain with a Jesus piece on a black surface",
  chainAlt: "Iced tennis chain on a black surface",
  pendantAlt: "Iced Jesus piece, polished face and crown of thorns",
  photoAlt: "Man in a white tee wearing the 44 inch tennis necklace with a Jesus piece",
} as const;

export const SEARCH_KEYWORDS = [
  "jesus pendant",
  "jesus piece",
  "tennis necklace",
  "extra-long tennis necklace",
  "y2k",
  "mens fashion",
  "mens jewelry",
  "hiphop jewelry",
  "legacybytp",
] as const;

export function discoveryEntries(): readonly (readonly [string, string])[] {
  return Object.entries(discovery);
}
