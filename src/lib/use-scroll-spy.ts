"use client";

import { useEffect, useState } from "react";

/**
 * IntersectionObserver scroll-spy: returns the id of the section crossing the middle band of the viewport.
 * Pass `enabled = false` (e.g. off the home page) to stop observing.
 */
export function useScrollSpy<T extends string>(ids: readonly T[], initial: T, enabled = true): T {
  const [active, setActive] = useState<T>(initial);
  const key = ids.join("|");

  useEffect(() => {
    if (!enabled) return;
    const sections = key
      .split("|")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) setActive(visible[0].target.id as T);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [key, enabled]);

  return active;
}
