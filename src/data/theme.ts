import type { CSSProperties } from "react";
import type { ViewerProfileContent } from "@/lib/content/types";

/** The public wordmark uses one solid fill (public/sabari-smile.svg). */
export const palette = {
  ink: "#050505",
  ink2: "#0B0B0D",
  card: "#151316",
  red: "#E50914",
  text: "#FFFFFF",
  muted: "#B8B2B5",
  subtle: "#777177",
} as const;

// Canvas, SVG colour matrices and CSS glows share the wordmark's sRGB channels.
export const redChannels = [1, 3, 5].map(i => parseInt(palette.red.slice(i, i + 2), 16));

export function redLight(alpha: number) {
  return `rgba(${redChannels.join(",")},${alpha})`;
}

/** Opaque shadows for painted surfaces where transparency would reveal the layer below. */
export function redShade(intensity: number) {
  return "#" + redChannels.map(channel => Math.round(channel * intensity).toString(16).padStart(2, "0")).join("");
}

export const nameAccent = {
  color: palette.red,
  glow: redLight(0.45),
} as const;

// Published profiles and skill categories can carry the previous UI swatches.
// Translate those at paint time, keeping other identities and brand art intact.
export function uiAccent(color?: string) {
  return !color || /^#(?:e50924|ff253d|ff3348|ff2d46|ff4f9a)$/i.test(color) ? palette.red : color;
}

const redProfile = { accent: palette.red, accent2: palette.red, tint: redShade(0.25), glow: redLight(0.55) };

export function profileTheme(theme: ViewerProfileContent["theme"]) {
  return uiAccent(theme.accent).toUpperCase() === palette.red ? redProfile : theme;
}

export const themeCssVars = {
  "--brand-red": palette.red,
  "--brand-rgb": redChannels.join(", "),
  "--brand-white": palette.text,
  "--name-accent": nameAccent.color,
  "--name-accent-glow": nameAccent.glow,
} as CSSProperties;
