import { z } from "zod";
import { isSafeColorValue } from "./project-config";

/*
 * Site-wide settings stored as JSON on WebsiteSettings (theme, motion, layout). Every field is optional: an empty
 * value keeps the original cinematic red-and-black design. The public layout turns the theme into CSS custom
 * properties (themeCss below) — only validated colours and numbers ever reach the stylesheet.
 */

const color = z
  .string()
  .trim()
  .max(60)
  .refine((v) => v === "" || isSafeColorValue(v), { message: "Use a colour such as #E50914 or rgba(229, 9, 36, 0.5)." })
  .default("");

/* ---------------------------------------------------------------- theme */

export const themeSchema = z.object({
  primary: color,
  secondary: color,
  background: color,
  card: color,
  text: color,
  muted: color,
  border: color,
  heading: color,
  buttonBg: color,
  buttonText: color,
  buttonHover: color,
  /** "" = Bebas Neue (the design), "body" = Inter for headings too */
  headingFont: z.enum(["", "body"]).default(""),
  /** "" = Inter (the design), "system" = the device's own UI font */
  bodyFont: z.enum(["", "system"]).default(""),
  /** whole-site text size in percent; null = 100 % */
  fontScale: z.number().int().min(85).max(125).nullable().default(null),
  /** extra letter spacing of display headings in em; null = the design's spacing */
  headingTracking: z.number().min(-0.05).max(0.3).nullable().default(null),
});
export type ThemeSettings = z.infer<typeof themeSchema>;
export const DEFAULT_THEME: ThemeSettings = themeSchema.parse({});
export const readTheme = (raw: unknown): ThemeSettings => {
  const r = themeSchema.safeParse(raw ?? {});
  return r.success ? r.data : DEFAULT_THEME;
};

/* ---------------------------------------------------------------- motion */

export const motionSchema = z.object({
  /** cursor colour; "" = the brand red */
  cursorColor: color,
  cursorTrail: z.boolean().default(true),
  cursorGlow: z.boolean().default(true),
  /** content fades in as it scrolls into view */
  scrollReveal: z.boolean().default(true),
  /** the full-screen poster → project page transition */
  projectTransition: z.boolean().default(true),
});
export type MotionSettings = z.infer<typeof motionSchema>;
export const DEFAULT_MOTION: MotionSettings = motionSchema.parse({});
export const readMotion = (raw: unknown): MotionSettings => {
  const r = motionSchema.safeParse(raw ?? {});
  return r.success ? r.data : DEFAULT_MOTION;
};

/* ---------------------------------------------------------------- layout (Section Manager) */

/** Home sections after the hero, in the original order. Skills includes Technical Skills and What I Bring. */
export const HOME_SECTIONS = [
  { id: "projects", label: "Projects — Sabari Originals" },
  { id: "skills", label: "Skills — Skill Universe, Technical Skills, What I Bring" },
  { id: "experience", label: "Work Experience" },
  { id: "education", label: "Education" },
  { id: "about", label: "About Me" },
  { id: "special", label: "Special Episode" },
  { id: "contact", label: "Contact" },
] as const;
export type HomeSectionId = (typeof HOME_SECTIONS)[number]["id"];
const SECTION_IDS = HOME_SECTIONS.map((s) => s.id) as [HomeSectionId, ...HomeSectionId[]];

export const layoutSchema = z.object({
  order: z.array(z.enum(SECTION_IDS)).max(SECTION_IDS.length).default([]),
  /** sections hidden one by one (on top of the Website Settings switches) */
  hidden: z.array(z.enum(SECTION_IDS)).max(SECTION_IDS.length).default([]),
  /** extra space between home sections in px (negative = tighter); 0 = the design */
  gap: z.number().int().min(-48).max(160).default(0),
  /** the small copyright / credit line under the footer ending (off = the design, which has none) */
  footerCopyright: z.boolean().default(false),
});
export type LayoutSettings = z.infer<typeof layoutSchema>;
export const DEFAULT_LAYOUT: LayoutSettings = layoutSchema.parse({});
export const readLayout = (raw: unknown): LayoutSettings => {
  const r = layoutSchema.safeParse(raw ?? {});
  return r.success ? r.data : DEFAULT_LAYOUT;
};

/** The full order: the saved order first, then any section it does not mention, in the original order. */
export function sectionOrder(layout: LayoutSettings): HomeSectionId[] {
  const seen = new Set<HomeSectionId>();
  const out: HomeSectionId[] = [];
  for (const id of [...layout.order, ...SECTION_IDS]) {
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/* ---------------------------------------------------------------- CSS */

/** "#E50914" / "#e09" / "rgb(229, 9, 20)" → "229, 9, 20" (null when it can't be read). */
export function rgbChannels(value: string): string | null {
  const v = value.trim();
  let m = /^#([0-9a-f]{3})$/i.exec(v);
  if (m) return [...m[1]].map((c) => parseInt(c + c, 16)).join(", ");
  m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(v);
  if (m) return [0, 2, 4].map((i) => parseInt(m![1].slice(i, i + 2), 16)).join(", ");
  const r = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i.exec(v);
  return r ? [r[1], r[2], r[3]].join(", ") : null;
}

const safe = (v: string) => (v && isSafeColorValue(v) ? v : "");

/**
 * The stylesheet for the theme, motion and layout settings. Empty when everything is default, so the original
 * design is untouched. Selectors are scoped to the public site (#site-shell), never the admin.
 */
export function themeCss(theme: ThemeSettings, motion: MotionSettings, layout: LayoutSettings): string {
  const root: string[] = [];
  const rules: string[] = [];
  const primary = safe(theme.primary);
  if (primary) {
    root.push(`--brand-red:${primary}`, `--color-accent:${primary}`);
    const rgb = rgbChannels(primary);
    if (rgb) root.push(`--brand-rgb:${rgb}`);
  }
  if (safe(theme.secondary)) root.push(`--color-accent-2:${theme.secondary}`);
  if (safe(theme.background)) root.push(`--color-ink:${theme.background}`, `--color-ink-2:${theme.background}`, `--color-section:${theme.background}`);
  if (safe(theme.card)) root.push(`--color-card:${theme.card}`);
  if (safe(theme.text)) root.push(`--brand-white:${theme.text}`, `--color-fg:${theme.text}`);
  if (safe(theme.muted)) root.push(`--color-muted:${theme.muted}`, `--color-subtle:${theme.muted}`);
  if (safe(theme.border)) root.push(`--color-line:${theme.border}`);
  if (theme.headingFont === "body") root.push(`--font-display:var(--font-body)`);
  if (theme.bodyFont === "system") root.push(`--font-body:ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`);
  if (theme.fontScale && theme.fontScale !== 100) rules.push(`html:has(#site-shell){font-size:${theme.fontScale}%}`);
  if (theme.headingTracking !== null) rules.push(`#site-shell .font-display{letter-spacing:${theme.headingTracking}em !important}`);
  if (safe(theme.heading)) rules.push(`#site-shell :is(h1,h2,h3).font-display{color:${theme.heading}}`);
  if (safe(theme.buttonBg)) rules.push(`#site-shell .btn-primary{background-color:${theme.buttonBg}}`);
  if (safe(theme.buttonText)) rules.push(`#site-shell .btn-primary{color:${theme.buttonText}}`);
  if (safe(theme.buttonHover)) rules.push(`#site-shell .btn-primary:hover{background-color:${theme.buttonHover}}`);

  const cursor = safe(motion.cursorColor);
  if (cursor) {
    const rgb = rgbChannels(cursor);
    rules.push(`.cursor-root{--cursor-accent:${cursor};--brand-red:${cursor};${rgb ? `--brand-rgb:${rgb};` : ""}}`);
  }
  if (!motion.cursorTrail) rules.push(`.cursor-trail{display:none !important}`);
  if (!motion.cursorGlow) rules.push(`.cursor-aura{display:none !important}`, `.cursor-dot,.cursor-ring{box-shadow:none !important}`);

  if (layout.gap) rules.push(`#main > [data-home-section] + [data-home-section] > :first-child{margin-top:${layout.gap}px}`);

  const vars = root.length ? `:root:has(#site-shell),.public-palette{${root.join(";")}}` : "";
  return vars + rules.join("");
}
