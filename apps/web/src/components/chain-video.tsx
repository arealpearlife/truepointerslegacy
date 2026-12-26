"use client";

import { useEffect, useRef } from "react";
import { discovery } from "@truepointers/commerce";
import { media } from "@/lib/media";

/** Muted chain footage. Loads and plays only on screen, and stays a still for reduced motion. */
export function ChainVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Browsers may refuse autoplay, for example in low power mode. The poster stays up.
        if (entry?.isIntersecting) void video.play().catch(() => undefined);
        else video.pause();
      },
      { threshold: 0.25 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={media.chainVideo.src}
      poster={media.chainVideo.poster}
      width={media.chainVideo.width}
      height={media.chainVideo.height}
      aria-label={discovery.chainAlt}
      muted
      loop
      playsInline
      preload="none"
    />
  );
}
