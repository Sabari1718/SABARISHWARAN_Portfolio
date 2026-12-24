import { z } from "zod";
import { isSafeColorValue } from "./display";

/*
 * PROFESSIONAL SUMMARY (home → Skills → after What I Bring): which details show, the statistics cards and the resume
 * banner. Stored as one JSON object in WebsiteSettings.summary; {} = the section exactly as designed.
 *
 * Statistics are independent of the Core Stack numbers. A card is either typed by the owner ("manual": its value is
 * kept exactly as entered, e.g. "1.5+" or "2 Years", and never recalculated) or counted automatically from the
 * content ("experience" = the profile's years of experience, "roles" = work experience entries, "projects" = published
 * projects, "play" = projects live on Google Play). An automatic card's label may be overridden; empty = the
 * automatic label.
 */

const color = z
  .string()
  .trim()
  .max(60)
  .refine((v) => v === "" || isSafeColorValue(v), { message: "Use a colour such as #E50914." });
const href = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^(https:\/\/[^\s<>"]+|mailto:[^\s<>"]+)$/i.test(v), { message: "Use mailto:you@example.com or a full https:// address." });

export const SUMMARY_STAT_SOURCES = ["manual", "experience", "roles", "projects", "play"] as const;
export type SummaryStatSource = (typeof SUMMARY_STAT_SOURCES)[number];
export const SUMMARY_SOURCE_LABELS: Record<SummaryStatSource, string> = {
  manual: "My own value",
  experience: "Automatic — years of experience (Personal Profile)",
  roles: "Automatic — number of roles (Experience)",
  projects: "Automatic — number of projects",
  play: "Automatic — apps live on Google Play",
};

export const summaryStatSchema = z.object({
  id: z.string().trim().min(1).max(40),
  source: z.enum(SUMMARY_STAT_SOURCES).default("manual"),
  /** the typed value (manual cards only) */
  value: z.string().trim().max(24, "A value has at most 24 characters.").default(""),
  /** "" = the automatic label (automatic cards) */
  label: z.string().trim().max(80, "A label has at most 80 characters.").default(""),
  valueColor: color.default(""),
  labelColor: color.default(""),
  accentColor: color.default(""),
  visible: z.boolean().default(true),
});
export type SummaryStat = z.infer<typeof summaryStatSchema>;

const showSchema = z.object({
  identity: z.boolean().default(true),
  summary: z.boolean().default(true),
  location: z.boolean().default(true),
  email: z.boolean().default(true),
  linkedin: z.boolean().default(true),
  github: z.boolean().default(true),
});
const bannerSchema = z.object({
  visible: z.boolean().default(true),
  showDownload: z.boolean().default(true),
  /** "" = the resume button label (admin → Resume) */
  downloadLabel: z.string().trim().max(40).default(""),
  showEmail: z.boolean().default(true),
  /** "" = "Email me" */
  emailLabel: z.string().trim().max(40).default(""),
  /** "" = your e-mail address with the contact section's subject */
  emailHref: href.default(""),
  /** the banner's glow colour; "" = the design's wine and burgundy */
  accentColor: color.default(""),
});

export const summarySchema = z.object({
  show: showSchema.default(showSchema.parse({})),
  showStats: z.boolean().default(true),
  /** absent = the original four automatic cards; [] = no cards (kept as chosen) */
  stats: z.array(summaryStatSchema).max(8, "At most 8 statistics cards.").optional(),
  banner: bannerSchema.default(bannerSchema.parse({})),
});
export type SummarySettings = z.infer<typeof summarySchema>;

export const DEFAULT_SUMMARY_STATS: SummaryStat[] = (["experience", "roles", "projects", "play"] as const).map((source) => ({
  id: source,
  source,
  value: "",
  label: "",
  valueColor: "",
  labelColor: "",
  accentColor: "",
  visible: true,
}));

export const DEFAULT_SUMMARY: SummarySettings = summarySchema.parse({});

/** Stored settings (any JSON) → valid settings; anything unreadable gives the original section. */
export function readSummary(raw: unknown): SummarySettings {
  const parsed = summarySchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : DEFAULT_SUMMARY;
}

/** The settings the public site receives: hidden cards are left out, so they never reach a visitor's browser. */
export function publicSummary(raw: unknown): SummarySettings {
  const s = readSummary(raw);
  return s.stats ? { ...s, stats: s.stats.filter((x) => x.visible) } : s;
}

export type AutoStats = Record<Exclude<SummaryStatSource, "manual">, { value: string; label: string } | null>;

/** The cards to show, in order: automatic values filled in, hidden and empty cards left out. */
export function summaryCards(settings: SummarySettings, auto: AutoStats) {
  if (!settings.showStats) return [];
  return (settings.stats ?? DEFAULT_SUMMARY_STATS)
    .filter((s) => s.visible)
    .map((s) => {
      const counted = s.source === "manual" ? null : auto[s.source];
      const value = s.source === "manual" ? s.value : (counted?.value ?? "");
      const label = s.label || counted?.label || "";
      return { id: s.id, value, label, valueColor: s.valueColor, labelColor: s.labelColor, accentColor: s.accentColor };
    })
    .filter((s) => s.value.trim() || s.label.trim());
}
