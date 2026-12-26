export const discovery = {
  brandShort: "Legacybytp",
  siteName: "True Pointers Legacy",
  titleTemplate: "%s · Legacybytp",
  homeTitle: "Extended tennis necklace with Jesus pendant · Legacybytp",
  homeDescription:
    "The True Pointers Legacy extended tennis necklace with an iced Jesus pendant. 40, 44, or 48 inches, one price. Y2K men's jewelry and hip-hop jewelry from Legacybytp.",
  heroAlt:
    "Iced tennis chain with a Jesus pendant, polished face and crown of thorns, on a black surface",
  chainAlt: "Extended iced tennis chain coiled on a black surface",
  pendantAlt: "Iced Jesus pendant with a polished face, crown of thorns, and iced beard and hair",
  photoAlt:
    "Man in a white tee wearing the 44 inch tennis necklace with an iced Jesus pendant hanging near the waist",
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
