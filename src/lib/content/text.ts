/* Small text helpers shared by the public site, the admin and the content assembly. No server-only imports. */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-04" → "Apr 2026" ("" stays ""; a plain year "2023" stays "2023"). */
export function formatMonth(value: string): string {
  const m = /^(\d{4})-(\d{1,2})/.exec(value ?? "");
  if (!m) return value ?? "";
  return `${MONTHS[Number(m[2]) - 1] ?? ""} ${m[1]}`.trim();
}

/** Start/end months → "Apr 2026 – Present" (en dash, like the resume). */
export function formatPeriod(start: string, end: string, current = false): string {
  const a = formatMonth(start);
  const b = current ? "Present" : formatMonth(end);
  return [a, b].filter(Boolean).join(" – ");
}

/** "Apr 2026 – Present" / "Jun 2025 – Jan 2026" → ["2026-04", ""] / ["2025-06", "2026-01"] (used by the seed). */
export function parsePeriod(period: string): { start: string; end: string; current: boolean } {
  const parts = period.split(/\s*[–-]\s*/);
  const toMonth = (s: string) => {
    const m = /^([A-Za-z]{3})[a-z]*\s+(\d{4})$/.exec(s.trim());
    if (!m) return s.trim();
    const i = MONTHS.findIndex((x) => x.toLowerCase() === m[1].toLowerCase());
    return i === -1 ? s.trim() : `${m[2]}-${String(i + 1).padStart(2, "0")}`;
  };
  const current = /present/i.test(parts[1] ?? "");
  return { start: toMonth(parts[0] ?? ""), end: current ? "" : toMonth(parts[1] ?? ""), current };
}

const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const numberWord = (n: number) => WORDS[n] ?? String(n);

/**
 * Replaces {tokens} in editable copy, so counts stay true when content changes. Unknown tokens are left as typed.
 * `{Roles}` → "Three", `{roles_word}` → "three", `{roles}` → "3" (same pattern for every count).
 */
export function fillTokens(text: string, vars: Record<string, string | number>): string {
  if (!text || !text.includes("{")) return text ?? "";
  return text.replace(/\{([A-Za-z_]+)\}/g, (all, key: string) => {
    if (key in vars) return String(vars[key]);
    const lower = key.toLowerCase();
    const base = lower.endsWith("_word") ? lower.slice(0, -5) : lower;
    if (typeof vars[base] === "number") {
      const n = vars[base] as number;
      if (lower.endsWith("_word")) return numberWord(n).toLowerCase();
      if (key[0] === key[0].toUpperCase()) return numberWord(n);
    }
    return all;
  });
}

/** Tokens available in editable copy (shown as help text in the admin). */
export const TOKEN_HELP =
  "Tokens: {name} {shortName} {location} {title} {experience} {year}, and counts {roles} {projects} {play} {web} {categories} — write {Roles} for “Three”, {roles_word} for “three”.";

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function mailto(email: string, subject?: string): string {
  if (!email) return "";
  return `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
}

/** Splits a heading into its plain part and the accented words, e.g. ("Sabari Originals", "Originals"). */
export function accentWords(accent: string): string[] {
  return accent
    .split(/[,\s]+/)
    .map((w) => w.trim())
    .filter(Boolean);
}

export type HeadingColor = "white" | "red";
export type HeadingWeight = "" | "400" | "500" | "600" | "700" | "800" | "900";
/**
 * One coloured part of a heading. `color` is the design's white or brand red (red follows the theme's accent);
 * `hex` — when set — is an exact colour chosen in the admin and wins over `color`; `weight` "" = the font's own.
 */
export type HeadingSegment = { text: string; color: HeadingColor; hex?: string; weight?: HeadingWeight };

const HEADING_WEIGHTS: readonly string[] = ["400", "500", "600", "700", "800", "900"];
/** Only plain #RGB / #RRGGBB colours are accepted in headings (nothing that could carry CSS or markup). */
export const isHeadingHex = (v: unknown): v is string => typeof v === "string" && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);

/** Inline style of a segment: its exact colour and weight, when chosen (undefined = the design's). */
export function headingSegmentStyle(seg: HeadingSegment): { color?: string; fontWeight?: number } | undefined {
  const color = isHeadingHex(seg.hex) ? seg.hex : undefined;
  const weight = seg.weight && HEADING_WEIGHTS.includes(seg.weight) ? Number(seg.weight) : undefined;
  return color || weight ? { ...(color ? { color } : {}), ...(weight ? { fontWeight: weight } : {}) } : undefined;
}

/** Class of a segment: brand red, or `white` (pass undefined to inherit); none when an exact colour is set. */
export function headingSegmentClass(seg: HeadingSegment, white: string | undefined = "text-white", red = "text-accent-2"): string | undefined {
  if (isHeadingHex(seg.hex)) return undefined;
  return seg.color === "red" ? red : white;
}

/** True when the accent value holds explicit coloured parts (JSON), not legacy accent words or nothing. */
export const hasExplicitSegments = (accent?: string | null) => (accent ?? "").trim().startsWith("[");

/** The last word of a heading — the default accent of headings whose design colours their last word. */
export const lastWord = (heading: string) => heading.trim().split(/\s+/).at(-1) ?? "";

/**
 * Parses a heading + accent pair into ordered colored segments.
 * Supports both JSON-encoded segments in `accent` and legacy plain-text `accent` strings.
 */
export function parseHeadingSegments(heading: string, accent?: string | null): HeadingSegment[] {
  const rawAccent = (accent ?? "").trim();
  if (rawAccent.startsWith("[")) {
    try {
      const parsed = JSON.parse(rawAccent) as unknown;
      if (Array.isArray(parsed)) {
        const valid = parsed
          .filter((item): item is { text: string; color?: unknown; hex?: unknown; weight?: unknown } =>
            Boolean(item && typeof item === "object" && typeof (item as { text?: unknown }).text === "string"),
          )
          .map((item) => {
            // an exact colour may be stored as `hex`, or (older editors) as the colour itself
            const hex = isHeadingHex(item.hex) ? item.hex : isHeadingHex(item.color) ? item.color : undefined;
            const weight = typeof item.weight === "string" && HEADING_WEIGHTS.includes(item.weight) ? (item.weight as HeadingWeight) : undefined;
            const seg: HeadingSegment = { text: item.text, color: (item.color === "red" ? "red" : "white") as HeadingColor };
            if (hex) seg.hex = hex.toUpperCase();
            if (weight) seg.weight = weight;
            return seg;
          })
          .filter((item) => item.text.trim().length > 0);
        if (valid.length > 0) return valid;
      }
    } catch {
      /* fall back to plain text parsing */
    }
  }

  const text = (heading ?? "").trim();
  if (!text) return [];
  if (!rawAccent) return [{ text, color: "white" }];

  const accentSet = new Set(accentWords(rawAccent));
  const words = text.split(/\s+/);
  const segments: HeadingSegment[] = [];
  for (const w of words) {
    const color: HeadingColor = accentSet.has(w) ? "red" : "white";
    const last = segments[segments.length - 1];
    if (last && last.color === color) {
      last.text = `${last.text} ${w}`;
    } else {
      segments.push({ text: w, color });
    }
  }
  return segments;
}

/** Serializes heading segments into `{ text, accent }` for backward-compatible storage. */
export function serializeHeadingSegments(segments: HeadingSegment[]): { text: string; accent: string } {
  const clean = segments
    .map((s) => {
      const out: HeadingSegment = { text: s.text.trim(), color: (s.color === "red" ? "red" : "white") as HeadingColor };
      if (isHeadingHex(s.hex)) out.hex = s.hex.toUpperCase();
      if (s.weight && HEADING_WEIGHTS.includes(s.weight)) out.weight = s.weight;
      return out;
    })
    .filter((s) => s.text.length > 0);
  return {
    text: clean.map((s) => s.text).join(" "),
    accent: clean.length > 0 ? JSON.stringify(clean) : "",
  };
}

/** "About your project: <title>" e-mail link (project pages). */
export function projectEnquiryHref(email: string, projectTitle: string): string {
  return mailto(email, `About your project: ${projectTitle}`);
}
