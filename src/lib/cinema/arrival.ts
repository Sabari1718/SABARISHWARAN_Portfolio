"use client";

import { useSyncExternalStore } from "react";

/*
 * html[data-arrival]: the photograph on the SABARI card is on its way to the hero.
 *   "flying"  the hero keeps its own portrait hidden (there is only ever one on screen)
 *   "landed"  the hero shows it at once, underneath the double, which is then removed
 */
const ARRIVAL_ATTR = "data-arrival";
export type Arrival = "flying" | "landed";

export function setArrival(state: Arrival | null) {
  if (state) document.documentElement.setAttribute(ARRIVAL_ATTR, state);
  else document.documentElement.removeAttribute(ARRIVAL_ATTR);
}

function subscribe(cb: () => void) {
  const observer = new MutationObserver(cb);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [ARRIVAL_ATTR] });
  return () => observer.disconnect();
}

export function usePortraitArrival(): Arrival | null {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.getAttribute(ARRIVAL_ATTR) as Arrival | null,
    () => null,
  );
}
