import { z } from "zod";
import { SITE_TEXT_KEYS, SITE_TEXT_MAX } from "./site-text";

/* The shape every saved Site text value must match: known keys only, short plain strings ("" = the original). */

const known = new Set<string>(SITE_TEXT_KEYS);

export const siteTextSchema = z
  .record(z.string().max(60), z.string().max(SITE_TEXT_MAX, `Each text: at most ${SITE_TEXT_MAX} characters.`))
  .refine((v) => Object.keys(v).every((k) => known.has(k)), { message: "Unknown text entry." });
