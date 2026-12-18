"use client";

import { motion, type MotionValue } from "framer-motion";
import { SlotImage } from "@/components/ui/SlotImage";
import { useContent } from "@/lib/content/context";
import { usePortraitArrival } from "@/lib/cinema/arrival";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Sabari's real photograph (public/images/sabari-portrait.jpg) as the hero's key art.
 *   Phones / tablets: a square spotlight at the top, fading into black at the sides and bottom; the
 *   name and copy start over the shirt, never the face.
 *   Desktop: an inset panel on the right, fading in from the left and the bottom.
 * Grade: slightly desaturated + contrast, a vignette that sinks the background, a red rim light and a red
 * glow behind. Always object-fit: cover (never stretched). Rises out of a mask when the hero starts —
 * or, when the photograph on the SABARI card has flown here (src/lib/cinema/to-world.ts), stays hidden until the
 * flying copy lands on it and then simply is there.
 */
export function HeroPortrait({ ready, reduce, y }: { ready: boolean; reduce: boolean; y?: MotionValue<string> }) {
  const portrait = useContent().images.hero;
  const show = ready || reduce;
  const arrival = usePortraitArrival();
  return (
    <motion.div
      data-testid="hero-portrait"
      style={reduce || !y ? undefined : { y }}
      className="absolute inset-x-0 top-16 -z-10 mx-auto aspect-square w-full max-w-[34rem] lg:top-[max(8%,4.25rem)] lg:right-[3.78%] lg:left-auto lg:mx-0 lg:aspect-auto lg:h-[86%] lg:w-[46.44%] lg:max-w-none"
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
        initial={reduce ? false : { opacity: 0, scale: 1.08, clipPath: "inset(0% 0% 100% 0%)" }}
        animate={show ? { opacity: arrival === "flying" ? 0 : 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)" } : undefined}
        transition={arrival ? { duration: 0 } : { duration: 1.4, ease, delay: reduce ? 0 : 0.1 }}
      >
        {portrait?.image ? (
          <SlotImage
            slot={portrait}
            fill
            preload
            quality={90}
            placeholder="blur"
            sizes="(min-width: 1024px) 47vw, (min-width: 544px) 544px, 100vw"
            className="hero-portrait-img object-cover"
          />
        ) : null}
        <span aria-hidden="true" className="hero-portrait-vignette absolute inset-0" />
        <span aria-hidden="true" className="hero-portrait-rim absolute inset-0" />
      </motion.div>
    </motion.div>
  );
}
