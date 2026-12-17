"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { ChevronsRight } from "lucide-react";
import { SmileCurve } from "@/components/ui/SmileCurve";
import { profile } from "@/data/profile";
import { INTRO_DONE_EVENT, INTRO_MS, INTRO_REPLAY_EVENT } from "@/lib/intro";

const letters = [...profile.brand];

/** The word, one span per letter, so every layer (glow, letters, shine) lines up exactly. */
function Word({ className, animated }: { className?: string; animated?: boolean }) {
  return (
    <span className={className} aria-hidden="true">
      {letters.map((ch, i) => (
        <span key={i} className={animated ? "intro-letter" : "inline-block"} style={animated ? ({ "--i": i } as CSSProperties) : undefined}>
          {ch}
        </span>
      ))}
    </span>
  );
}

/**
 * First-visit cinematic intro. The whole timeline is CSS (globals.css → "01 · Cinematic intro"), so it
 * starts on first paint, before hydration. This component only ends it: after ~2.9s, on "Skip intro",
 * or with Esc. The boot script never starts it for reduced-motion users or deep links.
 */
export function CinematicIntro() {
  const finishRef = useRef<(skipped: boolean) => void>(() => {});

  useEffect(() => {
    const root = document.documentElement;
    let running = false;
    let timer = 0;
    let cleanupTimer = 0;

    const finish = (skipped: boolean) => {
      if (!running) return;
      running = false;
      window.clearTimeout(timer);
      if (skipped) {
        // fade out from wherever the timeline is
        root.setAttribute("data-intro", "done");
        cleanupTimer = window.setTimeout(() => root.removeAttribute("data-intro"), 320);
      } else {
        root.removeAttribute("data-intro");
      }
      window.dispatchEvent(new Event(INTRO_DONE_EVENT));
    };
    finishRef.current = finish;

    const run = () => {
      if (root.getAttribute("data-intro") !== "play") return;
      running = true;
      window.clearTimeout(cleanupTimer);
      // count from the moment the boot script showed the overlay (first paint), not from hydration
      const t0 = (window as Window & { __sabariIntroT0?: number }).__sabariIntroT0 ?? performance.now();
      timer = window.setTimeout(() => finish(false), Math.max(0, INTRO_MS - (performance.now() - t0)));
    };
    const onKey = (e: KeyboardEvent) => {
      if (running && e.key === "Escape") finish(true);
    };

    run();
    window.addEventListener(INTRO_REPLAY_EVENT, run);
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(cleanupTimer);
      window.removeEventListener(INTRO_REPLAY_EVENT, run);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div id="intro" className="intro" data-testid="intro" role="region" aria-label={`${profile.brand} intro`}>
      <div className="intro-bloom" aria-hidden="true" />
      <div className="intro-beam" aria-hidden="true" />

      <div className="intro-stage">
        <p className="sr-only">{profile.brand}</p>
        <div className="intro-word [font-kerning:none]">
          <Word className="intro-glow" />
          <Word animated />
          <Word className="intro-shine" />
          <span className="intro-swoosh" aria-hidden="true">
            <SmileCurve variant="mark" className="h-full w-full" />
          </span>
        </div>
        <p className="intro-tag" aria-hidden="true">
          {profile.name} · Developer Portfolio
        </p>
      </div>

      <button
        type="button"
        onClick={() => finishRef.current(true)}
        data-testid="skip-intro"
        className="intro-skip inline-flex h-11 items-center gap-1.5 rounded-md bg-white/10 px-4 text-sm font-bold text-white ring-1 ring-white/45 backdrop-blur-md transition-colors ring-inset hover:bg-white/20"
      >
        Skip intro
        <ChevronsRight className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
