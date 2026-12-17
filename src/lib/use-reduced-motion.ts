"use client";

import { useSyncExternalStore } from "react";

/**
 * Hydration-safe media query. Returns false on the server and during hydration, then the real
 * value — so markup that depends on it never mismatches the server HTML.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Hydration-safe "prefers reduced motion" (also true when the site's "Reduce motion" setting is on: html[data-reduce-motion]). */
export function usePrefersReducedMotion(): boolean {
  const query = useMediaQuery("(prefers-reduced-motion: reduce)");
  const forced = useSyncExternalStore(
    () => () => {},
    () => document.documentElement.hasAttribute("data-reduce-motion"),
    () => false,
  );
  return query || forced;
}

/** Mouse/trackpad users only (tilt, spotlight and magnetic effects are skipped on touch). */
export function useFinePointer(): boolean {
  return useMediaQuery("(hover: hover) and (pointer: fine)");
}
