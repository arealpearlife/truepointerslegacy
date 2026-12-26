import { discovery, marketing } from "@truepointers/commerce";
import { media } from "@/lib/media";

export function WornPhoto() {
  return (
    <figure className="listing-photo">
      <img
        src={media.worn.src}
        alt={discovery.photoAlt}
        width={media.worn.width}
        height={media.worn.height}
        loading="lazy"
      />
      <figcaption>{marketing.photoNote}</figcaption>
    </figure>
  );
}
