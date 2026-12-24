import { z } from "zod";
import { isSafeColorValue, SEGMENT_WEIGHTS, type TextSegment } from "./display";

export { isSafeColorValue, SEGMENT_WEIGHTS, segmentsText, STATUS_META, statusMeta } from "./display";
export type { SegmentWeight, TextSegment } from "./display";

/*
 * Structured per-project settings stored as JSON columns on Project (prisma/schema.prisma):
 *   titleSegments — the title in coloured parts ("VA" white + "GROUPS" red)
 *   appearance    — colours, overlay, badge and emblem icon of the project's cards and page
 *   linkSettings  — label / colour / visibility of the built-in buttons (website, Google Play, App Store, GitHub, demo video)
 *   customLinks   — extra buttons
 *
 * Shared by the server (validation on every save), the admin editor and the public site (rendering). Text is always
 * rendered as plain text and colours only as validated CSS colour values — never as HTML or script.
 */

const isSafeHref = (v: string) => /^(https?:\/\/[^\s<>"]+|mailto:[^\s<>"]+|tel:[+\d\s()-]+|\/(?!\/)[^\s<>"]*|#[\w-]*)$/i.test(v);

const color = z
  .string()
  .trim()
  .max(60)
  .refine((v) => v === "" || isSafeColorValue(v), { message: "Use a colour such as #E50914 or rgba(229, 9, 36, 0.5)." });
const href = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || isSafeHref(v), { message: "Enter a full https:// address or a site path such as /#contact." });

/* ---------------------------------------------------------------- text segments */

export const segmentSchema = z.object({
  text: z.string().max(120, "Each part: at most 120 characters."),
  color: color.default(""),
  weight: z.enum(SEGMENT_WEIGHTS).default(""),
});
export const segmentsSchema = z.array(segmentSchema).max(12, "At most 12 parts.");

/** Stored segments (any JSON) → clean segments; empty parts are dropped. Invalid input gives []. */
export function readSegments(raw: unknown): TextSegment[] {
  const parsed = segmentsSchema.safeParse(raw);
  return parsed.success ? parsed.data.filter((s) => s.text.trim()) : [];
}


/* ---------------------------------------------------------------- appearance */

export const PROJECT_ICONS = [
  ["", "None"],
  ["briefcase", "Briefcase"],
  ["land", "Land / map"],
  ["bus", "Bus"],
  ["cart", "Shopping cart"],
  ["smartphone", "Smartphone"],
  ["globe", "Globe"],
  ["code", "Code"],
  ["cpu", "Chip"],
] as const;
export type ProjectIcon = Exclude<(typeof PROJECT_ICONS)[number][0], "">;
const ICON_VALUES = PROJECT_ICONS.map(([v]) => v) as [string, ...string[]];

export const appearanceSchema = z.object({
  /** tagline colour (project page and poster hover) */
  subtitleColor: color.default(""),
  /** the category label on posters, cards and the project page */
  categoryColor: color.default(""),
  /** solid background behind the artwork (used when the gradient is switched off) */
  backgroundColor: color.default(""),
  /** gradient behind the artwork and the project page (from = "Gradient from", to = "Gradient to") */
  gradientEnabled: z.boolean().default(true),
  /** darkening over the poster art for legible titles; null = the design's own grade */
  overlayOpacity: z.number().int().min(0).max(100).nullable().default(null),
  /** the poster / card frame; "" = hairline white, red on hover */
  borderColor: color.default(""),
  /** small badge on the poster and project page, e.g. "NEW" or "COMING SOON" */
  badgeText: z.string().trim().max(30).default(""),
  badgeColor: color.default(""),
});
export type ProjectAppearance = z.infer<typeof appearanceSchema>;
export const DEFAULT_APPEARANCE: ProjectAppearance = appearanceSchema.parse({});

export function readAppearance(raw: unknown): ProjectAppearance {
  const parsed = appearanceSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : DEFAULT_APPEARANCE;
}

export const isProjectIcon = (v: string): v is ProjectIcon => v !== "" && ICON_VALUES.includes(v);

/* ---------------------------------------------------------------- links */

export const BUILT_IN_LINKS = [
  { kind: "live", label: "Visit live site", column: "demoUrl", name: "Live website" },
  { kind: "playstore", label: "Get it on Google Play", column: "playStoreUrl", name: "Google Play" },
  { kind: "appstore", label: "Download on the App Store", column: "appStoreUrl", name: "App Store" },
  { kind: "github", label: "View source", column: "githubUrl", name: "GitHub" },
  { kind: "video", label: "Watch the demo", column: null, name: "Demo video" },
  { kind: "docs", label: "Read the documentation", column: null, name: "Documentation" },
] as const;

/**
 * An official Google Play app listing: https://play.google.com/store/apps/details?id=<package name> (other query
 * parameters such as &hl=en are allowed). Anything else — a search, a developer page, a look-alike host — is refused.
 */
export const PLAY_LISTING = /^https:\/\/play\.google\.com\/store\/apps\/details\?(?:[^#\s]*&)?id=([A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+)(?:[&#][^\s<>"]*)?$/;
export const isPlayListingUrl = (v: string) => PLAY_LISTING.test(v.trim());
export const PLAY_URL_MESSAGE = "Enter the app’s Google Play listing, e.g. https://play.google.com/store/apps/details?id=com.example.app";
export type BuiltInLinkKind = (typeof BUILT_IN_LINKS)[number]["kind"];

const linkStyle = z.object({
  label: z.string().trim().max(40).default(""),
  color: color.default(""),
  visible: z.boolean().default(true),
});
export const linkSettingsSchema = z.object({
  live: linkStyle.default({ label: "", color: "", visible: true }),
  /** published: the app is on Google Play (absent on older projects = yes, when a listing address is set) */
  playstore: linkStyle.extend({ published: z.boolean().optional() }).default({ label: "", color: "", visible: true }),
  appstore: linkStyle.default({ label: "", color: "", visible: true }),
  github: linkStyle.default({ label: "", color: "", visible: true }),
  /** the demo video button has its own address (YouTube, Drive, …); an uploaded video plays on the page instead */
  video: linkStyle.extend({ href: href.default("") }).default({ label: "", color: "", visible: true, href: "" }),
  docs: linkStyle.extend({ href: href.default("") }).default({ label: "", color: "", visible: true, href: "" }),
  /** display order: built-in kinds and "custom:<id>"; links not listed follow in their usual order */
  order: z.array(z.string().max(60)).max(30).default([]),
});
export type ProjectLinkSettings = z.infer<typeof linkSettingsSchema>;
export const DEFAULT_LINK_SETTINGS: ProjectLinkSettings = linkSettingsSchema.parse({});

export function readLinkSettings(raw: unknown): ProjectLinkSettings {
  const parsed = linkSettingsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : DEFAULT_LINK_SETTINGS;
}

export const customLinkSchema = z.object({
  /** stable id, so the display order survives edits (older links get one when next saved) */
  id: z.string().trim().max(40).optional(),
  label: z.string().trim().min(1, "Every extra button needs a label.").max(40),
  href: href.refine((v) => v !== "", { message: "Every extra button needs an address." }),
  color: color.default(""),
  visible: z.boolean().default(true),
});
export const customLinksSchema = z.array(customLinkSchema).max(8, "At most 8 extra buttons.");
export type CustomLink = z.infer<typeof customLinkSchema>;

export function readCustomLinks(raw: unknown): CustomLink[] {
  const parsed = customLinksSchema.safeParse(raw ?? []);
  return parsed.success ? parsed.data : [];
}

/* ---------------------------------------------------------------- statuses */

export const PROJECT_STATUS_LIST = [
  "Live on Google Play",
  "Live on the web",
  "Web Live — Mobile App Release Pending",
  "Developed — Play Store Release Pending",
  "In development",
  "Portfolio project",
] as const;


/* ---------------------------------------------------------------- media roles */

export const PROJECT_MEDIA_SLOTS = [
  { role: "art", label: "Project poster", hint: "Portrait 2:3 key art for the Sabari Originals poster.", aspect: 2 / 3, multiple: false, kind: "image" },
  { role: "banner", label: "Project cover", hint: "Wide 16:9 image behind the project page title.", aspect: 16 / 9, multiple: false, kind: "image" },
  { role: "logo", label: "Project logo", hint: "Square app icon or logo (PNG with transparency works best).", aspect: 1, multiple: false, kind: "image" },
  { role: "thumbnail", label: "Project thumbnail", hint: "Used on compact cards and share previews (16:10).", aspect: 16 / 10, multiple: false, kind: "image" },
  { role: "mobile", label: "Mobile app screenshots", hint: "Phone screens, shown in a phone layout.", aspect: 9 / 19.5, multiple: true, kind: "image" },
  { role: "desktop", label: "Desktop website screenshots", hint: "Browser screens, shown wide.", aspect: 16 / 10, multiple: true, kind: "image" },
  { role: "gallery", label: "Gallery images", hint: "Any other pictures of the project.", aspect: 4 / 3, multiple: true, kind: "image" },
  { role: "video", label: "Project demo video", hint: "MP4 or WebM up to 40 MB, played on the project page.", aspect: 16 / 9, multiple: false, kind: "video" },
  { role: "videoThumb", label: "Video thumbnail (optional)", hint: "Shown before the video plays.", aspect: 16 / 9, multiple: false, kind: "image" },
] as const;
export type ProjectMediaRole = (typeof PROJECT_MEDIA_SLOTS)[number]["role"];
export const PROJECT_MEDIA_ROLE_SET = new Set<string>(PROJECT_MEDIA_SLOTS.map((s) => s.role));
/** most images one role may hold */
export const MAX_PER_ROLE = 24;

export const projectMediaItemSchema = z.object({
  mediaId: z.string().regex(/^[a-z0-9]{10,40}$/i, "Invalid file reference."),
  role: z.string().refine((r) => PROJECT_MEDIA_ROLE_SET.has(r), { message: "Unknown image role." }),
  alt: z.string().trim().max(200).default(""),
  caption: z.string().trim().max(200).default(""),
  focusX: z.number().min(0).max(100).default(50),
  focusY: z.number().min(0).max(100).default(50),
});
export const projectMediaListSchema = z.array(projectMediaItemSchema).max(120);
export type ProjectMediaItem = z.infer<typeof projectMediaItemSchema>;
