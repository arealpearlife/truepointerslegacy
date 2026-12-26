import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isChainHandle, marketing } from "@truepointers/commerce";
import { addToCart } from "@/app/cart/actions";
import { ChainVideo } from "@/components/chain-video";
import { NecklaceListing } from "@/components/necklace-listing";
import { getProduct } from "@/lib/catalog";

type PageProps = { params: Promise<{ handle: string }> };

/** Chains are sold by direct link only, so search engines are asked to leave them out. */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { handle } = await params;
  const product = isChainHandle(handle) ? await getProduct(handle) : null;
  return {
    title: product?.title ?? marketing.chainPart,
    alternates: { canonical: `/products/${handle}` },
    robots: { index: false, follow: false },
  };
}

export default async function ChainPage({ params }: PageProps) {
  const { handle } = await params;
  if (!isChainHandle(handle)) redirect("/");
  const product = await getProduct(handle);
  return (
    <main id="main" className="sheet">
      <NecklaceListing
        handle={handle}
        title={product?.title ?? marketing.chainPart}
        lede={marketing.chainLede}
        headingLevel="h1"
        visual={
          <div className="listing-photo">
            <ChainVideo />
          </div>
        }
        product={product}
        voucherOffer={null}
        addToCart={addToCart}
      />
    </main>
  );
}
