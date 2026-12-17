import portraitImage from "../../public/images/sabari-portrait.jpg";
import portraitCutoutImage from "../../public/images/sabari-portrait-cutout.png";
import { profile } from "./profile";

/**
 * Sabarishwaran's own photograph (public/images/sabari-portrait.jpg, 1192 × 1191).
 * Used by the home hero and the About section (the series opening uses `portraitCutout` below, made from
 * this same file) and the Sabari profile card. Never swap in another image:
 * if this file is missing the build fails loudly instead of showing someone else.
 *
 * `focus` is where the face sits in the frame (percent from left / top) so every crop keeps it in view.
 */
export const portrait = {
  src: portraitImage,
  alt: `Portrait of ${profile.name}`,
  focus: { x: 47, y: 30 },
  /**
   * One sizes value for the opening and the hero, so both ask for the same file (one download, one preload).
   * Phones/tablets: the opening shows the photo ~500-700 px wide; desktop: the hero panel is 54vw.
   */
  sizes: "(min-width: 1024px) 54vw, 640px",
} as const;

/**
 * The same photograph with its outdoor background lifted out (public/images/sabari-portrait-cutout.png,
 * 1192 × 1191, transparent PNG), for the series opening, where the figure stands alone in the dark.
 * Made from sabari-portrait.jpg: every fully opaque pixel is the original's, untouched; only the soft edge
 * (≈1% of the pixels) was cleaned of green spill from the leaves. The face and body are not altered.
 */
export const portraitCutout = {
  src: portraitCutoutImage,
  alt: portrait.alt,
  /** the opening shows it as a square about 75% of the screen height (desktop) or ~130% of the width (phones) */
  sizes: "(min-width: 768px) 80vh, 130vw",
} as const;
