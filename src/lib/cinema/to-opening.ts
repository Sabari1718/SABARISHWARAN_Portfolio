"use client";

import { replayIntro } from "@/lib/intro";
import { scrollToSection } from "@/lib/smooth-scroll";
import { EASE, Shot, cancelShot } from "./shot";

const LEAVE_MS = 640;
const ENTER_MS = 420;

/**
 * HOME → SERIES OPENING (the hero's PLAY): the camera leans into the hero while its light goes down to black; in the
 * dark the opening starts from its first frame (itself black), so there is no cut. The opening is a new history entry:
 * Back returns to the hero.
 */
export function heroToOpening({ reduce }: { reduce: boolean }) {
  const start = () => {
    scrollToSection("home", { immediate: true });
    replayIntro();
  };
  if (reduce) {
    cancelShot();
    start();
    return;
  }
  const shot = new Shot();
  const dark = shot.layer("");
  dark.style.cssText = "position:absolute;inset:0;background:#000;opacity:0";
  shot
    .play(document.getElementById("home"), [{ transform: "scale(1)", transformOrigin: "50% 45%" }, { transform: "scale(1.06)", transformOrigin: "50% 45%" }], { for: LEAVE_MS, ease: EASE.move })
    .play(dark, [{ opacity: 0 }, { opacity: 1 }], { for: LEAVE_MS - 40, ease: EASE.soft })
    .beat(LEAVE_MS, () => {
      start();
      // the opening is on screen underneath: lift the dark off it
      dark.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ENTER_MS, easing: EASE.soft, fill: "forwards" }).finished.then(
        () => shot.cancel(),
        () => {},
      );
    });
}
