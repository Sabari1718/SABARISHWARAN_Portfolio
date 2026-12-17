"use client";

import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

// GSAP drives the series opening and the profile screen (the rest of the site uses Framer Motion).
// SplitText splits the opening's name and titles into letters.
gsap.registerPlugin(useGSAP, SplitText, CustomEase);

/** The house curves: one family of movement from the opening to the destination page. */
export const CINE = {
  /** a camera move: eases away, glides, settles slowly */
  move: CustomEase.create("cineMove", "M0,0 C0.45,0 0.2,1 1,1"),
  /** an arrival: fast in, long soft landing */
  land: CustomEase.create("cineLand", "M0,0 C0.14,0.82 0.18,1 1,1"),
  /** a departure: hesitates, then goes */
  leave: CustomEase.create("cineLeave", "M0,0 C0.55,0 0.9,0.5 1,1"),
};

export { gsap, useGSAP, SplitText };
