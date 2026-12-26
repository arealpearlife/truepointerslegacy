import { discovery, marketing } from "@truepointers/commerce";
import { media } from "@/lib/media";
import { ChainVideo } from "./chain-video";

/** The one deal: the complete piece, then the two parts it is made of. */
export function DealIntro({ price, action }: { price: string | null; action: string }) {
  return (
    <>
      <section className="hero" aria-labelledby="deal-name">
        <picture>
          <source
            media="(min-width: 800px)"
            srcSet={media.heroWide.src}
            width={media.heroWide.width}
            height={media.heroWide.height}
          />
          <img
            src={media.heroTall.src}
            alt={discovery.heroAlt}
            width={media.heroTall.width}
            height={media.heroTall.height}
            fetchPriority="high"
          />
        </picture>
        <div className="hero-copy container">
          <h1 id="deal-name">{marketing.name}</h1>
          <p className="hero-lede">{marketing.lede}</p>
          {price ? <p className="price">{price}</p> : null}
          <a className="button primary" href="#get-it">
            {action}
          </a>
        </div>
      </section>

      <section className="parts" aria-label="Tennis chain and Jesus piece">
        <div className="container">
          <div className="parts-grid">
            <figure>
              <ChainVideo />
              <figcaption>{marketing.chainPart}</figcaption>
            </figure>
            <span className="plus" aria-hidden="true">
              +
            </span>
            <figure>
              <img
                src={media.pendant.src}
                alt={discovery.pendantAlt}
                width={media.pendant.width}
                height={media.pendant.height}
                loading="lazy"
              />
              <figcaption>{marketing.pendantPart}</figcaption>
            </figure>
          </div>
        </div>
      </section>
    </>
  );
}
