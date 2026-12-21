"use client";

import { EASE, Shot, holdLoops, isLite, setScene } from "./shot";

const TARGETS: Record<string, string> = {
  projects: '[data-testid="project-poster"]',
  experience: ".tl-card",
  about: '[data-testid="about-photo"]',
};

const decoding = new WeakMap<HTMLImageElement, string>();
export function prepareDestination(start: string) {
  const section = document.getElementById(start);
  const selector = start === "home" ? '[data-testid="hero-portrait"]' : TARGETS[start];
  if (!section || !selector) return;
  const images = [...section.querySelectorAll<HTMLImageElement>(selector + " img")];
  for (const image of images.slice(0, isLite() ? 3 : 5)) {
    const src = image.currentSrc || image.src;
    if (decoding.get(image) === src) continue;
    decoding.set(image, src);
    image.loading = "eager";
    void image.decode().catch(() => decoding.delete(image));
  }
}

/** Activate the existing card while the projector takes over the frame. */
export function chooseProfile(root: HTMLElement, card: HTMLElement): Shot {
  const shot = new Shot("realtime");
  setScene("select");
  holdLoops(root, "leave");
  const item = card.closest<HTMLElement>(".pf-item");
  const others = Array.from(root.querySelectorAll(".pf-item")).filter(el => el !== item);
  const rect = card.getBoundingClientRect();
  const dx = (innerWidth / 2 - rect.left - rect.width / 2) * 0.26;
  const dy = (innerHeight / 2 - rect.top - rect.height / 2) * 0.26;
  shot.play(item, [
    { transform: "translate3d(0,0,0) scale(1)" },
    { transform: "translate3d(0,0,0) scale(0.975)", offset: 0.16 },
    { transform: `translate3d(${dx}px,${dy}px,0) scale(1.26)` },
  ], { for: 400, ease: EASE.move })
    .play(others, [
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(0.92)", opacity: 0 },
    ], { for: 325, ease: EASE.soft })
    .play(root.querySelectorAll(".pg-head,.pg-foot,.pg-bar"), [
      { opacity: 1 }, { opacity: 0 },
    ], { for: 295 })
    // Once the theatre covers the gate, clear the way for the live section.
    .play(root, [{ opacity: 1 }, { opacity: 0 }], { at: 430, for: 1 });
  return shot;
}
