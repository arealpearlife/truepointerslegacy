/** Site artwork for the one deal. Sizes are the real pixel sizes, so nothing shifts on load. */
export const media = {
  /** The complete piece, with empty space on the left for the headline. */
  heroWide: { src: "/media/jesus-piece-wide.webp", width: 1280, height: 720 },
  heroTall: { src: "/media/jesus-piece-tall.webp", width: 864, height: 1152 },
  /** JPEG, because some apps that preview links do not read WebP. */
  share: { src: "/media/jesus-piece-share.jpg", width: 1200, height: 630 },
  pendant: { src: "/media/jesus-pendant.webp", width: 439, height: 1024 },
  /** The 44 inch length on a person. */
  worn: { src: "/media/legacy-jesus-pendant-44.jpg", width: 406, height: 880 },
  chainVideo: {
    src: "/media/legacy-chain.mp4",
    poster: "/media/legacy-chain-poster.jpg",
    width: 720,
    height: 1280,
  },
} as const;
