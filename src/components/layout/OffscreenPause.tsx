"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { watchFrameRate } from "@/lib/perf-tier";

/**
 * Pauses the looping CSS animations (embers, orbits, the What-I-Bring demos, pulses …) of every page section that is
 * off screen, and resumes them shortly before the section scrolls back into view. Off-screen loops still cost the
 * browser style, layout and paint work every frame; several of them animate layout properties, so a long page kept
 * the main thread busy even while the visitor read the hero. The pause itself is pure CSS
 * (`[data-offscreen] … { animation-play-state: paused }` in globals.css), so nothing restarts or jumps: a loop simply
 * continues from where it stopped. JS-driven animation (GSAP, Motion) is untouched.
 *
 * While the opaque series opening or the open profile screen covers the page, every section counts as off screen
 * (the hero's embers and beams kept animating unseen underneath them). The profile screen's own "leaving" state
 * already shows the page again, so its loops are running by the time it is seen.
 */
const TARGETS = "#main section, #site-footer";

export function OffscreenPause() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const html = document.documentElement;
    const observed = new Set<Element>();
    const visible = new Set<Element>();
    const covered = () => html.hasAttribute("data-opening") || html.getAttribute("data-gate") === "open";
    const apply = (el: Element) => el.toggleAttribute("data-offscreen", covered() || !visible.has(el));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target);
          else visible.delete(e.target);
          apply(e.target);
        }
      },
      // start again a little before the section arrives, so its loops are already moving when it is seen
      { rootMargin: "200px 0px" },
    );
    const scan = () => {
      for (const el of document.querySelectorAll(TARGETS)) {
        // a nested section is covered by its outer one
        if (observed.has(el) || el.parentElement?.closest("section")) continue;
        observed.add(el);
        io.observe(el);
      }
      for (const el of observed) {
        if (!el.isConnected) {
          io.unobserve(el);
          observed.delete(el);
          visible.delete(el);
        }
      }
    };
    scan();
    // sections that mount later (CMS-ordered sections, project pages streaming in)
    const main = document.getElementById("main");
    let queued = 0;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = window.setTimeout(() => {
        queued = 0;
        scan();
      }, 150);
    });
    if (main) mo.observe(main, { childList: true, subtree: true });
    const stage = new MutationObserver(() => observed.forEach(apply));
    stage.observe(html, { attributes: true, attributeFilter: ["data-opening", "data-gate"] });
    return () => {
      window.clearTimeout(queued);
      mo.disconnect();
      stage.disconnect();
      io.disconnect();
      observed.forEach((el) => el.removeAttribute("data-offscreen"));
    };
  }, [pathname]);

  // adaptive effect quality: measure this device's real frame rate once per page view (src/lib/perf-tier.ts)
  useEffect(() => watchFrameRate(), []);

  return null;
}
