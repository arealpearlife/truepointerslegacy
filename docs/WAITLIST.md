# Jesus piece waiting list

The home page shows the waiting list until the necklace is published in Shopify, then the listing. See ADR-023.

## What happens

1. A visitor enters an email. Shopify saves it as a customer tagged `jesus-piece-waitlist`, subscribed to email marketing.
2. The first 10 members each get a single-use $99 code. It appears in Shopify Admin under Discounts as `Jesus piece waitlist 1 of 10 - customer ...`.
3. Resend emails the code from the `legacybytp.com` domain. Later members get a welcome email with no code.
4. The button in the email saves the code on that device. It comes off in the cart, or can be typed at checkout.

Do not delete a waitlist discount in Shopify: that reopens its place in line. Deactivate it instead.

## Setup

First create the necklace in Shopify as a draft, using `PRODUCT-CATALOG.md`. Vouchers are tied to it, so the form stays hidden until it exists.

1. **Shopify app.** In the Shopify Dev Dashboard, create an app for this store with the scopes `read_customers`, `write_customers`, `read_discounts`, `write_discounts`, and `read_products`. Request protected customer data access, including email. Join fails with "Could not join. Try again." until Shopify grants that access. Install it, then copy the client ID and secret.
2. **Resend.** Add `legacybytp.com` as a sending domain, copy its DNS records into Shopify's domain settings, wait for it to verify, then create a sending-only API key.
3. **Vercel.** Add these to the Production environment and redeploy:

| Name                          | Value                                                        |
| ----------------------------- | ------------------------------------------------------------ |
| `SHOPIFY_ADMIN_CLIENT_ID`     | From step 1                                                  |
| `SHOPIFY_ADMIN_CLIENT_SECRET` | From step 1                                                  |
| `WAITLIST_VOUCHER_SECRET`     | A long random value. Changing it restarts the first 10       |
| `RESEND_API_KEY`              | From step 2                                                  |
| `WAITLIST_FROM_EMAIL`         | For example `True Pointers Legacy <vouchers@legacybytp.com>` |
| `SHOPIFY_WEBHOOK_SECRET`      | Shopify webhook signing secret. Thank-you email uses it      |

The order-payment webhook cannot use `legacybytp.com`, because Shopify blocks the shop's own domains. Point it at `https://truepointerslegacy.vercel.app/api/webhooks/orders-paid`.

Until the draft exists and all five are set, the page says the piece is not available yet and shows no form.

## Release day

1. Publish the necklace in Shopify using the details in `PRODUCT-CATALOG.md`. The page switches to the listing on its own.
2. In Shopify Email, send the release news to customers tagged `jesus-piece-waitlist`. The site does not send it.
