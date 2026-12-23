/* Kept on its own (not in assemble.ts) because the public content context uses it in the browser: importing it
   from assemble.ts pulled the whole server-side content assembly, and the zod schemas, into every page. */

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Case-sensitive whole-word matcher ("Provider" must not match "service providers"; "REST APIs" also matches "REST API"). */
export function skillMatcher(skill: string): RegExp {
  const names = skill === "REST APIs" ? ["REST API", "REST APIs"] : [skill];
  return new RegExp(`(^|[^A-Za-z0-9])(${names.map(escapeRe).join("|")})(?![A-Za-z0-9])`);
}
