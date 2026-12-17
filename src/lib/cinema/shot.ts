"use client";

/*
 * The cinematic transition controller.
 *
 * A "shot" is one continuous camera move between two scenes (opening → profiles, profile → world). Both scenes stay
 * mounted while it runs; what travels between them lives on a persistent stage above everything (#cinema-stage).
 *
 * Why not simply a GSAP timeline on the elements: opening the next scene means React updates, style and layout for
 * the whole page. On the main thread that work lands in the middle of the movement and the picture freezes. So:
 *   - every movement is choreographed up front and handed to the compositor (Web Animations, transform / opacity
 *     only): it keeps running while the main thread is busy
 *   - the curves are the GSAP ones of the rest of the site (CINE); GSAP itself animates what happens inside a scene
 *     (the opening, hover), so no property ever has two owners
 *   - the beats (swap scenes, land, clean up) run on the same clock as the movement, not on a timer: however busy
 *     the page is, the double is never taken away before it has arrived
 *   - the heavy work starts after the movement is under way (`rolling`) and the tidying up waits for a quiet moment
 */

/** Named stages of the experience, on html[data-scene] (styling hooks and tests). */
export type Scene = "activate" | "portal" | "profiles" | "select" | "morph" | "reveal";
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
  private anims: Animation[] = [];
  private undo: (() => void)[] = [];
  private over = false;

  constructor() {
    takeOver(this);
  }

  get ended() {
    return this.over;
  }

  /** Keyframes on the compositor. They hold their first frame while waiting and their last one until the shot ends. */
  play(target: Target, frames: Keyframe[] | ((i: number, el: Element) => Keyframe[]), { at = 0, for: duration, ease = EASE.move, stagger = 0 }: PlayOptions) {
    listOf(target).forEach((el, i) => {
      this.anims.push(el.animate(typeof frames === "function" ? frames(i, el) : frames, { duration, delay: at + i * stagger, easing: ease, fill: "both" }));
    });
    return this;
  }

  /** Something to do `ms` after the call, measured on the animation clock. */
  beat(ms: number, fn: () => void) {
    const beat = new Animation(new KeyframeEffect(null, null, { duration: ms }));
    beat.onfinish = () => {
      if (!this.over) fn();
    };
    beat.play();
    this.anims.push(beat);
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

  /** Resolves once everything started so far is running on the compositor: from here on heavy work is harmless. */
  async rolling() {
    await Promise.race([Promise.all(this.anims.map((a) => a.ready.catch(() => {}))), new Promise((r) => window.setTimeout(r, 120))]);
    await new Promise((r) => requestAnimationFrame(r));
    return !this.over;
  }

  /** Ends the shot: animations released, doubles removed, everything shown as it really is. */
  cancel() {
    if (this.over) return;
    this.over = true;
    this.undo.forEach((f) => f());
    this.anims.forEach((a) => a.cancel());
    if (current === this) current = null;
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
