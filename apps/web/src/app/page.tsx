import {
  PRODUCT_HANDLE,
  formatMoney,
  marketing,
  parseMoney,
  singlePrice,
  waitlistCopy,
} from "@truepointers/commerce";
import { APPROVED_PRICE } from "@truepointers/commerce/approval";
import { addToCart } from "@/app/cart/actions";
import { joinWaitlistAction } from "@/app/waitlist/actions";
import { DealIntro } from "@/components/deal-intro";
import { NecklaceListing } from "@/components/necklace-listing";
import { NecklaceWaitlist } from "@/components/necklace-waitlist";
import { WornPhoto } from "@/components/worn-photo";
import { getListingResult } from "@/lib/catalog";
import { jsonLd, listingGraph } from "@/lib/seo";
import { getVoucherOffer, savedVoucher } from "@/lib/voucher";
import { getWaitlistState } from "@/lib/waitlist";

export default async function HomePage() {
  const listing = await getListingResult();
  const product = listing.ok ? listing.data : null;

  // Only a clear "not published" from Shopify opens the list. If Shopify is unreachable after
  // release, buyers see the listing with its buttons off, not a waiting list.
  const waitlist = listing.ok && !product ? await getWaitlistState() : null;
  if (waitlist?.ready) {
    const price = formatMoney(parseMoney(APPROVED_PRICE, "USD"));
    return (
      <main id="main">
        <DealIntro price={price} action={waitlistCopy.heading} />
        <NecklaceWaitlist
          price={price}
          vouchersOpen={waitlist.vouchersOpen}
          voucherSaved={(await savedVoucher()) !== null}
          join={joinWaitlistAction}
        />
      </main>
    );
  }

  const price = product ? singlePrice(product) : null;
  return (
    <main id="main">
      {product ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(listingGraph(product)) }}
        />
      ) : null}
      <DealIntro price={price ? formatMoney(price) : null} action={marketing.heroAction} />
      <NecklaceListing
        handle={PRODUCT_HANDLE}
        title={marketing.buyTitle}
        lede={marketing.buyLede}
        visual={<WornPhoto />}
        product={product}
        voucherOffer={product ? await getVoucherOffer(product) : null}
        addToCart={addToCart}
      />
    </main>
  );
}
