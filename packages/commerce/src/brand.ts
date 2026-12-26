import { discoveryEntries } from "./discovery";
import { DELIVERY_DAYS } from "./policies";
import { waitlistCopy } from "./waitlist";

export const marketing = {
  name: "Legacy Jesus Pendant Necklace",
  lede: "The chain and the pendant, all in one. One price for every stone size and length.",
  heroAction: "Choose your size",
  partsTitle: "Chain + pendant, all in one",
  chainPart: "The chain",
  chainPartNote: "Extended tennis chain in 40, 44, or 48 inches.",
  pendantPart: "The pendant",
  pendantPartNote: "Iced Jesus pendant with a polished face.",
  buyTitle: "Choose your size",
  buyLede: "Your chain arrives with the pendant. Pick the stone size and length you want.",
  chainLede: "The chain on its own. The Jesus pendant is not included.",
  from: "From",
  priceNote: "Plus shipping and taxes, shown at checkout.",
  deliveryNote: `Each necklace is handcrafted. Allow up to ${DELIVERY_DAYS} days for delivery.`,
  stoneLabel: "Stone size",
  stoneHelp: "How wide the chain looks. A bigger stone makes a bolder line.",
  lengthLabel: "Chain length",
  lengthHelp: "How low it hangs. A longer chain sits lower.",
  choose: "Select",
  soldOut: "Sold out",
  addToCart: "Add to cart",
  adding: "Adding",
  payLaterCta: "Buy now, pay later",
  payLaterNote: "Choose your plan at checkout.",
  photoNote: "Shown in 44 inches.",
  returns: "15-day returns",
  shipping: "Shipping rates",
  care: "Care",
  cartTitle: "Your cart",
  emptyCart: "Your cart is empty.",
  backToNecklace: "View the necklace",
  voucher: "Voucher",
  discount: "Discount",
  cartTotal: "Total before shipping and taxes",
  checkout: "Check out",
  openingCheckout: "Opening checkout",
  motto: "Hits last forever.",
} as const;

/** One short, factual line per choice. Shown only after that choice is made. */
export const choiceNotes: Readonly<Record<string, string>> = {
  "3 mm": "The slimmest line of the three.",
  "4 mm": "The middle size. Fuller than 3 mm.",
  "5 mm": "The widest line of the three.",
  "40 inches": "The shortest of the three. Sits highest.",
  "44 inches": "The middle length.",
  "48 inches": "The longest of the three. Hangs lowest.",
};

export const PAY_LATER_METHODS = [
  { id: "shop-pay", label: "Shop Pay" },
  { id: "klarna", label: "Klarna" },
  { id: "afterpay", label: "Afterpay" },
] as const;

const bannedPublicLanguage = [
  /\bcz\b/i,
  /cubic\s*zirconia/i,
  /moissanite/i,
  /\bstandard\b/i,
  /\bbudget\b/i,
  /\bbasic\b/i,
  /\bdiamond\b(?!\s+test)/i,
];

export function hasBannedPublicLanguage(value: string): boolean {
  return bannedPublicLanguage.some((pattern) => pattern.test(value));
}

export function marketingViolations(): string[] {
  return [
    ...Object.entries(marketing),
    ...Object.entries(choiceNotes),
    ...Object.entries(waitlistCopy),
    ...discoveryEntries(),
  ]
    .filter(([, value]) => hasBannedPublicLanguage(value))
    .map(([key]) => key);
}
