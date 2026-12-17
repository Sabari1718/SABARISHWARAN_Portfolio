import { CinematicHero } from "./hero/CinematicHero";
import { resolveHeroPhoto } from "@/lib/hero-photo";

/**
 * Server wrapper: decides on the server whether public/sabari-hero.png exists (else the placeholder),
 * so dropping the photo in needs no code change.
 */
export function Hero() {
  return <CinematicHero photo={resolveHeroPhoto()} />;
}
