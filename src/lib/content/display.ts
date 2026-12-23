/*
 * The small, dependency-free helpers the public site needs to *render* CMS values (colour checks, title segments,
 * status badges). They live apart from the zod schemas in project-config.ts / site-config.ts so the visitor's
 * JavaScript never has to download or run the validation library; project-config.ts and site-config.ts re-export
 * everything here, so server and admin code keep importing from there.
 */

export const isSafeColorValue = (v: string) => /^#[0-9a-f]{3,8}$/i.test(v) || /^(rgb|hsl)a?\([\d\s.,%/]+\)$/i.test(v);

export const SEGMENT_WEIGHTS = ["", "400", "500", "600", "700", "800", "900"] as const;
export type SegmentWeight = (typeof SEGMENT_WEIGHTS)[number];

/** One coloured part of a title ("VA" white + "GROUPS" red). Validated by segmentSchema in project-config.ts. */
export interface TextSegment {
  text: string;
  color: string;
  weight: SegmentWeight;
}

/** The plain text of segments (used for the title column, alt text and search). */
export const segmentsText = (segments: TextSegment[]) =>
  segments
    .map((s) => s.text.trim())
    .filter(Boolean)
    .join(" ");

/** How a status is shown on badges (unknown statuses are shown as written). */
export const STATUS_META: Record<string, { label: string; dot: string }> = {
  "Live on Google Play": { label: "On Google Play", dot: "bg-emerald-400" },
  "Live on the web": { label: "Live", dot: "bg-accent-2" },
  "Web Live — Mobile App Release Pending": { label: "Web live · App release pending", dot: "bg-emerald-400" },
  "Developed — Play Store Release Pending": { label: "Play Store release pending", dot: "bg-amber-300" },
  "In development": { label: "In development", dot: "bg-amber-300" },
  "Portfolio project": { label: "Case study on request", dot: "bg-subtle" },
};
export const statusMeta = (status: string) => STATUS_META[status] ?? { label: status, dot: "bg-subtle" };

/** "#E50914" / "rgb(229 9 20)" → "229, 9, 20" (for rgba(var(--x-rgb), a)); null when it is not a plain colour. */
export function rgbChannels(value: string): string | null {
  const v = value.trim();
  let m = /^#([0-9a-f]{3})$/i.exec(v);
  if (m) return [...m[1]].map((c) => parseInt(c + c, 16)).join(", ");
  m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(v);
  if (m) return [0, 2, 4].map((i) => parseInt(m![1].slice(i, i + 2), 16)).join(", ");
  const r = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i.exec(v);
  return r ? [r[1], r[2], r[3]].join(", ") : null;
}
