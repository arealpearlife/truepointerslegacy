# Catalog contract

The storefront shows one piece. See ADR-022 and ADR-024.

Two chains are also for sale by direct link only. Keep both active in Shopify:

- `/products/true-pointers-legacy-extended-tennis-chain`
- `/products/true-pointers-flawless-extended-tennis-chain`

## The Shopify product

| Field    | Value                                                       |
| -------- | ----------------------------------------------------------- |
| Title    | Iced Jesus Piece                                            |
| Handle   | `true-pointers-legacy-jesus-pendant-necklace`               |
| Option 1 | `Stone size`: `3 mm`, `4 mm`, `5 mm`                        |
| Option 2 | `Chain length`: `40 inches`, `44 inches`, `48 inches`       |
| Price    | $225.00 for all nine variants, before shipping and taxes    |
| Stock    | 3 mm: 1, 2, 1. 4 mm: 1, 4, 1. Overselling off. 5 mm: 0, off |

The handle, option names, and option values must match exactly. The site reads price and stock from Shopify, so a restock or price change needs no code change.

## Vouchers

The first 10 people on the waiting list each get a single-use $99 code. The site creates these in Shopify, so do not create one by hand. See `WAITLIST.md`.

`TASTEMAKER` is a public $99 code for the necklace. The cart applies it when no waitlist voucher is saved. Shopify owns the amount.

## Rules

- Shopify is authoritative for products, prices, media, stock, discounts, checkout, orders, and refunds.
- No option is preselected, and no closest match is substituted.
- Sold-out choices stay visible, marked, and disabled.
- Public copy never uses CZ, cubic zirconia, or moissanite. Keep stone chemistry in Shopify Admin and internal docs.
- No unsupported claims about diamonds, grading, durability, allergies, plating life, endorsements, scarcity, or reviews.

## Still needed from the owner

- plating and pendant size;
- SKUs, stock counts, and shipping weight;
- processing time.

The chain is steel with a lock clasp. Support email is `realpearapp@icloud.com`.
