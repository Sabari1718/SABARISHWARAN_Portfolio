"use client";

import { motion, type MotionValue } from "framer-motion";
import { SlotImage } from "@/components/ui/SlotImage";
import { useContent } from "@/lib/content/context";
import type { MediaImage } from "@/lib/content/types";
import { usePortraitArrival } from "@/lib/cinema/arrival";

const ease = [0.22, 1, 0.36, 1] as const;

function framing(image: MediaImage | null) {
  // The Home poster reserves its left side for copy. The subject is
  // centred in the rightmost square of the 16:9 artwork.
  if (image && image.width * 9 === image.height * 16) return "poster";
  // Only the original outdoor photo has a matching alpha mask in public/images.
  if (image?.width === 1192 && image.height === 1191 && image.src.endsWith("/sabari-portrait.jpg")) return "outdoor";
  return "standard";
}

export function HeroPortrait({ ready, reduce, y }: { ready: boolean; reduce: boolean; y?: MotionValue<string> }) {
  const portrait = useContent().images.hero;
  const frame = framing(portrait.image);
  const mobileFrame = framing(portrait.mobile ?? portrait.image);
  // Request pixels for the whole source, including the poster's empty left side.
  const sizes = [
    `(min-width: 1024px) ${frame === "poster" ? "82vw" : "46vw"}`,
    `(min-width: 768px) ${frame === "poster" ? "960px" : "540px"}`,
    mobileFrame === "poster" ? "171vw" : "96vw",
  ].join(", ");
  const show = ready || reduce;
  const arrival = usePortraitArrival();
  return (
    <motion.div
      data-testid="hero-portrait"
      style={reduce || !y ? undefined : { y }}
      className="hero-portrait absolute -z-10 pointer-events-none"
    >
      {/* red light behind the figure (shows around the faded edges) */}
      <motion.div
        aria-hidden="true"
        className="hero-portrait-glow"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: show ? 1 : 0 }}
        transition={{ duration: 1.8, ease, delay: reduce ? 0 : 0.5 }}
      />
      <motion.div
        className="hero-portrait-mask absolute inset-0"
        data-frame={frame}
        data-mobile-frame={mobileFrame}
        initial={reduce ? false : { opacity: 0, scale: 1.08, clipPath: "inset(0% 0% 100% 0%)" }}
        animate={show ? { opacity: arrival === "flying" ? 0 : 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)" } : undefined}
        transition={arrival ? { duration: 0 } : { duration: 1.4, ease, delay: reduce ? 0 : 0.1 }}
      >
        {portrait?.image ? (
          <div className="hero-portrait-source">
            <SlotImage
              slot={portrait}
              fill
              preload
              quality={90}
              sizes={sizes}
              className="hero-portrait-img object-contain"
            />
          </div>
        ) : null}
      </motion.div>
    </motion.div>
  );
}
