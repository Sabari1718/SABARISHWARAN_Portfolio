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

/** "About your project: <title>" e-mail link (project pages). */
export function projectEnquiryHref(email: string, projectTitle: string): string {
  return mailto(email, `About your project: ${projectTitle}`);
}
