"use client";

import { useSyncExternalStore } from "react";

/*
 * The visitor's path through the site ("stages"), all on the home URL:
 *
 *   SERIES OPENING  ──PLAY──▶  PROFILE SCREEN (/#profiles)  ──choose──▶  PORTFOLIO (/#<start section>)
 *        ▲                              │  ▲                                   │
 *        └──────────── Back ────────────┘  └───────────────── Back ────────────┘ (via the opening entry)
 *
 * Visibility is CSS-driven by attributes on <html> (set before first paint by the boot script below), so
 * nothing flashes while React loads:  html[data-opening]  →  .series-opening,  html[data-gate]  →  .profile-gate.
 * The history entry that shows the opening carries { sabariStage: "opening" } in history.state
 * (Next.js keeps extra keys when it merges its own router state into native pushState/replaceState).
 */

export const INTRO_DONE_EVENT = "sabari:intro-done";
export const INTRO_REPLAY_EVENT = "sabari:intro-replay";
export const GATE_EVENT = "sabari:gate";
export const PROFILE_EVENT = "sabari:profile";
export const OPENING_EVENT = "sabari:opening";

/** localStorage — legacy wordmark intro (src/components/intro/CinematicIntro.tsx, no longer rendered). */
export const INTRO_STORAGE_KEY = "sabari-intro-seen";
/** localStorage — the last chosen viewer profile (a lightweight preference, nothing else is stored). */
export const PROFILE_STORAGE_KEY = "sabari-profile";
/** sessionStorage — once a profile is chosen, the opening and the profile screen are skipped for the rest of the visit. */
export const GATE_SESSION_KEY = "sabari-profile-chosen";
/** URL hash of the profile screen (deep-linkable, and a real history entry so Back works). */
export const PROFILES_HASH = "#profiles";
/** history.state key that marks the opening's history entry. */
export const STAGE_KEY = "sabariStage";

/** Length of the legacy CSS wordmark intro (kept for CinematicIntro.tsx). */
export const INTRO_MS = 2900;
/**
 * html attribute set while PLAY crossfades the opening into the profile screen: the profile screen is already open
 * underneath and starts its entrance while the opening dissolves over it.
 */
export const HANDOFF_ATTR = "data-handoff";

/**
 * html attribute set once the opening has played: the profile screen is laid out and its pictures are loaded, unseen,
 * so PLAY does not have to stop for that in the middle of its transition.
 */
export const GATE_WARM_ATTR = "data-gate-warm";

/** The distressed SABARISHWARAN title artwork the opening draws (src/components/intro/CinematicBloodIntro.tsx). */
export const OPENING_WORDMARK_SRC = "/cinema/sabarishwaran-distressed.webp";

/**
 * Runs before first paint (inline in <body>), on the home page only:
 *  - "/#profiles"                         → profile screen;
 *  - "/" on the first page view of a visit, or a reload of the opening's own history entry
 *                                         → series opening ("intro" plays the title sequence, "show" is static
 *                                           for reduced motion);
 *  - any other hash (deep link to a section) or a later page view in the same visit → straight to the portfolio.
 * Only when the opening plays does it fetch the title artwork, at once and first in line (a preload); every other page
 * leaves the bandwidth to its own pictures and warms the artwork later (SeriesOpening.tsx).
 */
export const introBootScript = `(function(){try{var d=document.documentElement;if(location.pathname!=="/")return;var h=location.hash;if(h==="${PROFILES_HASH}"){d.setAttribute("data-gate","open");return;}if(h)return;var s=history.state;var own=s&&s.${STAGE_KEY}==="opening";if(!own&&sessionStorage.getItem("${GATE_SESSION_KEY}"))return;d.setAttribute("data-opening",window.matchMedia("(prefers-reduced-motion: reduce)").matches||d.hasAttribute("data-reduce-motion")?"show":"intro");var l=document.createElement("link");l.rel="preload";l.as="image";l.href="${OPENING_WORDMARK_SRC}";l.setAttribute("fetchpriority","high");document.head.appendChild(l);}catch(e){}})();`;

const subscribeTo = (event: string) => (cb: () => void) => {
  window.addEventListener(event, cb);
  return () => window.removeEventListener(event, cb);
};

/* ---------- series opening (html[data-opening]) ---------- */

const subscribeOpening = subscribeTo(OPENING_EVENT);

/** True while the "SABARISHWARAN — THE SERIES" opening covers the page. */
export function useOpeningVisible() {
  return useSyncExternalStore(subscribeOpening, () => document.documentElement.hasAttribute("data-opening"), () => false);
}

/** Show the opening. "intro" replays the title sequence; "show" brings it back already revealed (Back button). */
export function showOpening(mode: "intro" | "show") {
  const d = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || d.hasAttribute("data-reduce-motion");
  if (mode === "intro" && d.getAttribute("data-opening") === "intro") {
    // restart the CSS sequence
    d.removeAttribute("data-opening");
    void d.offsetWidth;
  }
  d.setAttribute("data-opening", reduce ? "show" : mode);
  window.dispatchEvent(new Event(OPENING_EVENT));
}

export function hideOpening() {
  document.documentElement.removeAttribute("data-opening");
  window.dispatchEvent(new Event(OPENING_EVENT));
}

/** Mark the current history entry as the opening's, so Back from the profile screen / portfolio returns to it. */
export function tagOpeningEntry() {
  const state = (window.history.state ?? {}) as Record<string, unknown>;
  if (state[STAGE_KEY] === "opening") return;
  window.history.replaceState({ ...state, [STAGE_KEY]: "opening" }, "");
}

function subscribeHandoff(cb: () => void) {
  const observer = new MutationObserver(cb);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [HANDOFF_ATTR] });
  return () => observer.disconnect();
}

/** True while the opening hands over to the profile screen (see HANDOFF_ATTR). */
export function useOpeningHandoff() {
  return useSyncExternalStore(subscribeHandoff, () => document.documentElement.hasAttribute(HANDOFF_ATTR), () => false);
}

/* ---------- legacy wordmark intro (html[data-intro]) ---------- */

/** True once the legacy intro has finished (it is no longer started, so this is true after hydration). */
export function useIntroReady() {
  return useSyncExternalStore(
    subscribeTo(INTRO_DONE_EVENT),
    () => document.documentElement.getAttribute("data-intro") !== "play",
    () => false,
  );
}

/** Footer "Replay intro": scrolls home to the top and replays the series opening as a new history entry. */
export function replayIntro() {
  window.history.pushState({ [STAGE_KEY]: "opening" }, "", "/");
  showOpening("intro");
}
