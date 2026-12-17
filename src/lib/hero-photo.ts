import fs from "node:fs";
import path from "node:path";
import { HERO_PHOTO, HERO_PHOTO_PLACEHOLDER } from "@/data/profile";

export interface HeroPhoto {
  src: string;
  isPlaceholder: boolean;
}

/**
 * Uses public/sabari-hero.png when it exists, otherwise the abstract placeholder silhouette.
 * Runs on the server, so dropping the file in public/ is enough (dev: on reload, prod: on next build).
 */
export function resolveHeroPhoto(): HeroPhoto {
  const exists = fs.existsSync(path.join(process.cwd(), "public", HERO_PHOTO));
  return exists ? { src: HERO_PHOTO, isPlaceholder: false } : { src: HERO_PHOTO_PLACEHOLDER, isPlaceholder: true };
}
