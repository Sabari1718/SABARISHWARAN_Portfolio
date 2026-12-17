import type { CSSProperties } from "react";

/**
 * SABARI cinematic palette (red & black). The Tailwind tokens in src/app/globals.css (@theme) use the
 * same values: ink #050505, ink-2 #0B0B0D, card #151316, burgundy #31070D, wine #570B15,
 * accent #E50924, accent-2 #FF253D, fg #FFFFFF, muted #B8B2B5, subtle #777177.
 */
export const palette = {
  ink: "#050505",
  ink2: "#0B0B0D",
  card: "#151316",
  burgundy: "#31070D",
  wine: "#570B15",
  red: "#E50924",
  bright: "#FF253D",
  text: "#FFFFFF",
  muted: "#B8B2B5",
  subtle: "#777177",
} as const;

/**
 * Accent for the hero name gradient + glow, published as CSS variables on <html> (src/app/layout.tsx):
 *   --name-accent       → Tailwind colour `name-accent`
 *   --name-accent-glow  → Tailwind colour `name-glow`
 * Change these two values to recolour only the name (e.g. Spotify option: #1DB954 / rgba(29, 185, 84, 0.45)).
 */
export const nameAccent = {
  color: palette.red,
  glow: "rgba(229, 9, 36, 0.45)",
} as const;

/** Inline style for <html> that publishes the accent as CSS custom properties. */
export const themeCssVars = {
  "--name-accent": nameAccent.color,
  "--name-accent-glow": nameAccent.glow,
} as CSSProperties;
