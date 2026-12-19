"use client";

import { gsap } from "@/lib/gsap";

// One document clock drives GSAP cues and the compositor tracks. Resolving
// a route or a decode can move the start of a new phase, never an individual
// layer within it. A slow React commit cannot desynchronise the portrait.

/** Named stages of the experience, on html[data-scene] (styling hooks and tests). */
export type Scene = "activate" | "portal" | "enter" | "profiles" | "select" | "morph" | "reveal";
export function setScene(scene: Scene | null) {
  if (scene) document.documentElement.dataset.scene = scene;
  else delete document.documentElement.dataset.scene;
}

/** The house curves (the same ones as CINE in src/lib/gsap.ts), as CSS easings for the compositor. */
export const EASE = {
  move: "cubic-bezier(0.45, 0, 0.2, 1)",
  land: "cubic-bezier(0.14, 0.82, 0.18, 1)",
  leave: "cubic-bezier(0.55, 0, 0.9, 0.5)",
  soft: "cubic-bezier(0.33, 0, 0.3, 1)",
  /** a spring's single, small overshoot */
  spring: "cubic-bezier(0.22, 1.2, 0.36, 1)",
} as const;

interface PlayOptions {
  /** ms after the call */
  at?: number;
  /** length, ms */
  for: number;
  ease?: string;
  /** ms between one element and the next */
  stagger?: number;
  fill?: FillMode;
}

type Target = Element | null | undefined | ArrayLike<Element>;
const listOf = (t: Target): Element[] => (!t ? [] : t instanceof Element ? [t] : Array.from(t));

/** The persistent layer both scenes share while a shot runs. */
function stageLayer() {
  let el = document.getElementById("cinema-stage");
  if (!el) {
    el = document.createElement("div");
    el.id = "cinema-stage";
    el.setAttribute("aria-hidden", "true");
    el.inert = true;
    document.body.append(el);
  }
  return el;
}

let current: Shot | null = null;
/** One shot at a time: a new one ends the one before. */
function takeOver(next: Shot) {
  current?.cancel();
  current = next;
}

export class Shot {
  private anims: { anim: Animation; at: number; end: number; offset: number }[] = [];
  private undo: (() => void)[] = [];
  private over = false;
  private master = gsap.timeline({ paused: true });
  private previous = Number(document.timeline.currentTime);
  private elapsed = 0;
  private lag = 0;
  private offset = 0;
  private frame = 0;

  private tick = (now: number) => {
    if (this.over) return;
    try {
      const before = this.elapsed;
      // Keep at least a few intermediate positions on a stalled frame.
      // Compute the same sample for masks, images, atmosphere and DOM cues.
      const delta = Math.max(0, now - this.previous);
      // PLAY can lose time compiling WebGL. Recover it gradually without
      // skipping the camera move or changing the timing of other shots.
      const step = Math.min(90, delta + Math.min(this.lag, delta * .2));
      if (this.recoverLag) this.lag = Math.max(0, Math.min(800, this.lag + delta - step));
      this.elapsed += step;
      this.previous = now;
      for (const { anim, at, end, offset } of this.anims) {
        if (this.elapsed >= at && before < end) anim.currentTime = this.elapsed - offset;
      }
      this.master.time(this.elapsed / 1000, false);
    } catch (error) {
      this.cancel();
      console.error("Transition interrupted", error);
    }
    if (!this.over) this.frame = requestAnimationFrame(this.tick);
  };

  /** Start the destination phase when the real layout is measurable. */
  nextPhase() {
    this.offset = this.elapsed;
  }

  constructor(private readonly recoverLag = false) {
    takeOver(this);
    this.frame = requestAnimationFrame(this.tick);
  }

  get ended() {
    return this.over;
  }

  /** Keep the browser keyframes paused. A single GSAP clock samples every layer. */
  play(target: Target, frames: Keyframe[] | ((i: number, el: Element) => Keyframe[]), { at = 0, for: duration, ease = EASE.move, stagger = 0, fill = "both" }: PlayOptions) {
    listOf(target).forEach((el, i) => {
      const anim = el.animate(typeof frames === "function" ? frames(i, el) : frames, { duration, delay: at + i * stagger, easing: ease, fill });
      anim.pause();
      anim.currentTime = 0;
      const begins = this.offset + at + i * stagger;
      this.anims.push({ anim, at: begins, end: begins + duration, offset: this.offset });
    });
    return this;
  }

  beat(ms: number, fn: () => void) {
    this.master.call(() => { if (!this.over) fn(); }, [], (this.offset + ms) / 1000);
    return this;
  }

  /** Sample procedural effects on the same clock as the moving windows. */
  track(at: number, duration: number, paint: (progress: number) => void) {
    const state = { t: 0 };
    this.master.to(state, { t: 1, ease: "none", duration: duration / 1000, onUpdate: () => paint(state.t) }, (this.offset + at) / 1000);
    return this;
  }

  /** An element on the stage; it goes when the shot ends. */
  layer(className: string, parent: Element = stageLayer()) {
    const el = document.createElement("div");
    el.className = className;
    parent.append(el);
    this.undo.push(() => el.remove());
    return el;
  }

  /** Hides a real element while its double is on the stage. Returns "show again" (also done when the shot ends). */
  hide(el: HTMLElement) {
    const before = el.style.visibility;
    el.style.visibility = "hidden";
    const show = () => {
      el.style.visibility = before;
    };
    this.undo.push(show);
    return show;
  }

  onEnd(fn: () => void) {
    this.undo.push(fn);
    return this;
  }

  /** Ends the shot: animations released, doubles removed, everything shown as it really is. */
  cancel() {
    if (this.over) return;
    this.over = true;
    cancelAnimationFrame(this.frame);
    this.master.kill();
    if (current === this) current = null;
    this.anims.forEach(({ anim }) => anim.cancel());
    for (const release of this.undo) {
      try { release(); } catch (error) { console.error("Transition cleanup", error); }
    }
    this.anims.length = this.undo.length = 0;
  }
}

/** Stops whatever is moving (browser Back / Forward in the middle of a shot). */
export function cancelShot() {
  current?.cancel();
}

/** Runs `fn` when the browser has a quiet moment (tidying up must never be visible). */
export function whenQuiet(fn: () => void, timeout = 600) {
  if ("requestIdleCallback" in window) window.requestIdleCallback(fn, { timeout });
  else setTimeout(fn, 60);
}

/** Touch screens and small machines get the same choreography without the extra layers (trails, sheets, dense grids). */
export function isLite() {
  return window.matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency || 8) <= 4;
}

/** Holds the looping artwork (CSS and SVG) of the profile screen while it moves: see [data-moving] in globals.css. */
export function holdLoops(root: HTMLElement, why: "enter" | "leave" | null) {
  if (why) root.dataset.moving = why;
  else delete root.dataset.moving;
  root.querySelectorAll("svg").forEach((svg) => (why ? svg.pauseAnimations() : svg.unpauseAnimations()));
}

/** The global cursor re-reads the element under a still pointer when the page scrolls; ask it to. */
export function nudgeCursor() {
  window.dispatchEvent(new Event("scroll"));
}
