"use client";

import { useEffect } from "react";
import { INTRO_DONE_EVENT } from "@/lib/intro";
import { Wordmark } from "@/components/ui/Logo";

const INTRO_MS = 1200;

/**
 * Wordmark reveal: the swoosh draws itself and a light sweep passes over. Hidden by CSS unless the boot script set html[data-intro="play"].
 * Max 1.2s, skippable with a click or Esc.
 */
export function IntroSequence() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.getAttribute("data-intro") !== "play") return;

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      root.setAttribute("data-intro", "done");
      window.dispatchEvent(new Event(INTRO_DONE_EVENT));
      window.setTimeout(() => root.removeAttribute("data-intro"), 220);
    };
    // Count from the moment the boot script showed the overlay (first paint), not from hydration.
    const t0 = (window as Window & { __sabariIntroT0?: number }).__sabariIntroT0 ?? performance.now();
    const timer = window.setTimeout(finish, Math.max(0, INTRO_MS - (performance.now() - t0)));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    const overlay = document.getElementById("intro");
    window.addEventListener("keydown", onKey);
    overlay?.addEventListener("click", finish);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      overlay?.removeEventListener("click", finish);
    };
  }, []);

  return (
    <div id="intro" className="intro-overlay" aria-hidden="true" data-testid="intro">
      <div className="intro-logo">
        <Wordmark deferred={false} />
      </div>
      <p className="intro-hint">Click or press Esc to skip</p>
    </div>
  );
}
