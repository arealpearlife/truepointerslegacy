import { discoveryEntries } from "./discovery";
import { DELIVERY_DAYS } from "./policies";
import { waitlistCopy } from "./waitlist";

export const SUPPORT_EMAIL = "realpearapp@icloud.com";

export const marketing = {
  name: "Iced Jesus Piece",
  lede: "Chain included. Same price in every size.",
  materials: "Steel. Lock clasp.",
  shippingFrom: "Shipping from $10.",
  aoShipping: "No shipping.",
  support: "Questions: realpearapp@icloud.com",
  soldOutAsk: "5 mm is sold out. Email realpearapp@icloud.com.",
  heroAction: "Shop",
  chainPart: "Tennis chain",
  pendantPart: "Jesus piece",
  buyTitle: "Iced Jesus Piece",
  chainLede: "Chain only.",
  from: "From",
  deliveryNote: `Handcrafted. Up to ${DELIVERY_DAYS} days.`,
  stoneLabel: "Width",
  lengthLabel: "Length",
  choose: "Select",
  soldOut: "Sold out",
  addToCart: "Add to bag",
  adding: "Adding",
  payLaterCta: "Pay later",
  returns: "Returns",
  shipping: "Shipping",
  care: "Care",
  cartTitle: "Cart",
  emptyCart: "Cart is empty.",
  backToNecklace: "See the piece",
  voucher: "Voucher",
  discount: "Discount",
  discountCode: "Discount code",
  applyCode: "Apply",
  applyingCode: "Applying",
  cartTotal: "Total",
  checkout: "Check out",
  openingCheckout: "Opening checkout",
  deliveryShip: "Ship",
  deliveryLocal: "Local hold",
  localHoldNote: "No shipping. Email realpearapp@icloud.com. Purchase after the details are set.",
  localHoldOn: "On hold for local delivery. No payment yet.",
  localHoldEmail: "Email",
  localHoldState: "State",
  localHoldPlace: "Hold for local delivery",
  localHoldPlacing: "Holding",
  localHoldSwitch: "Switch to purchase",
  localHoldMail: "Email realpearapp@icloud.com",
  localShipping: "Local hold. No shipping.",
  localDeliveryShipping: "No shipping.",
} as const;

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
  return [...Object.entries(marketing), ...Object.entries(waitlistCopy), ...discoveryEntries()]
    .filter(([, value]) => hasBannedPublicLanguage(value))
    .map(([key]) => key);
}
