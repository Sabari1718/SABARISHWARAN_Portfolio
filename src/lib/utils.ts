export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

/** Two-letter badge for a technology name, e.g. "Next.js" → "Ne", "VS Code" → "VC". */
export function monogram(name: string): string {
  const cleaned = name.replace(/\.js$/i, "").replace(/[^A-Za-z0-9 ]/g, " ").trim();
  const words = cleaned.split(/\s+/);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  return cleaned.slice(0, 2).replace(/^./, (c) => c.toUpperCase());
}

/** next/image placeholder: "blur" when the image carries a blur preview (static imports, CMS uploads), else none. */
export function blurOf(image: { blurDataURL?: string } | null | undefined): "blur" | "empty" {
  return image?.blurDataURL ? "blur" : "empty";
}
