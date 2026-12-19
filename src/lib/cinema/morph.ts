"use client";

import { gsap } from "@/lib/gsap";
import type { Shot } from "./shot";

/*
 * Shared elements. A morph is a window that travels from one rectangle to another while the layers inside it keep
 * their own geometry: the picture is never stretched, it is re-framed, as a camera would.
 *
 * Everything is scale + translate. The window (overflow: hidden) is laid out once at its largest size and scaled;
 * each layer inside carries the inverse of that scale. The inverse is not linear, so the path is sampled into many
 * small steps; between two samples the error is far below a pixel.
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};
export const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixBox = (a: Box, b: Box, t: number): Box => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
export const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** Where an element will rest on screen: its layout box, without any entrance transform still running on it. */
export function restingBox(el: HTMLElement): Box {
  let x = 0;
  let y = 0;
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft + (n === el ? 0 : n.clientLeft);
    y += n.offsetTop + (n === el ? 0 : n.clientTop);
  }
  for (let n = el.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
    x -= n.scrollLeft;
    y -= n.scrollTop;
  }
  return { x: x - window.scrollX, y: y - window.scrollY, w: el.offsetWidth, h: el.offsetHeight };
}

/** The whole picture's rectangle for an <img> shown with object-fit: cover or contain inside `box`. */
export function pictureBox(img: HTMLImageElement, box: Box): Box {
  const ratio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
  const cs = getComputedStyle(img);
  const [px, py] = cs.objectPosition.split(" ").map((v) => parseFloat(v) / 100);
  const w = cs.objectFit === "contain" ? Math.min(box.w, box.h * ratio) : Math.max(box.w, box.h * ratio);
  const h = w / ratio;
  return { x: box.x + (box.w - w) * (Number.isFinite(px) ? px : 0.5), y: box.y + (box.h - h) * (Number.isFinite(py) ? py : 0.5), w, h };
}

/** Keep both crops on a single eye line. The optional ratio compensates
 * for a tighter headshot in the hero slot. Only uniform image scales change.
 * Both endpoints always match the measured object-position and object-fit. */
export function portraitPath(start: Box, end: Box, closeUp = 1) {
  const position = (source: Box, magnification: number) => (t: number) => {
    const h = mix(start.h, end.h * closeUp, t) / magnification;
    const w = h * source.w / source.h;
    const x = mix(centre(start).x, centre(end).x, t);
    const eye = mix(start.y + start.h * .31, end.y + end.h * .33, t);
    return { x: x - w / 2, y: eye - h * (.31 + .02 * t), w, h };
  };
  return { outgoing: position(start, 1), incoming: position(end, closeUp) };
}

/** A copy of a picture that is already loaded (painted in the same frame: no flash). */
export function pictureCopy(img: HTMLImageElement) {
  const copy = document.createElement("img");
  copy.decoding = "sync";
  copy.draggable = false;
  copy.src = img.currentSrc || img.src;
  copy.alt = "";
  copy.style.filter = getComputedStyle(img).filter;
  return copy;
}

/** A still double of a real element, ready to stand in for it at `el`'s own size. */
export function doubleOf(el: HTMLElement) {
  const copy = el.cloneNode(true) as HTMLElement;
  // entrance states still waiting inside the original (Framer inline styles) do not belong in the double
  copy.querySelectorAll<HTMLElement>("[style]").forEach((n) => {
    if (n.style.opacity) n.style.opacity = "";
    if (n.style.transform && !(n instanceof HTMLImageElement)) n.style.transform = "";
  });
  for (const n of [copy, ...copy.querySelectorAll("*")]) {
    if (!(n instanceof SVGElement)) n.removeAttribute("id");
    n.removeAttribute("data-testid");
  }
  copy.querySelectorAll("img").forEach((i) => {
    i.decoding = "sync";
    i.loading = "eager";
  });
  copy.style.visibility = "visible";
  const cs = getComputedStyle(el);
  for (const v of ["--poster-accent", "--poster-w"]) if (cs.getPropertyValue(v)) copy.style.setProperty(v, cs.getPropertyValue(v));
  Object.assign(copy.style, { width: `${el.offsetWidth}px`, height: `${el.offsetHeight}px`, margin: "0" });
  return copy;
}

export interface MorphLayer {
  el: HTMLElement;
  /** laid-out size */
  w: number;
  h: number;
  /** where the layer lies on screen at progress t, given the window at that moment */
  at: (t: number, frame: Box) => Box;
  /** opacity over the eased progress (constant 1 if left out) */
  alpha?: (t: number) => number;
  /** runs this many ms behind the window (motion trails) */
  lag?: number;
}

interface MorphOptions {
  from: Box;
  to: Box;
  delay?: number;
  duration: number;
  /** progress curve (GSAP ease) */
  ease: gsap.EaseFunction;
  /** corner radius at the start and the end, px on screen */
  radius?: [number, number];
  /** extra movement on top of the straight line: offset in px, rotation in deg, scale around the centre.
   *  t: eased progress, time: 0 → 1 of the duration */
  path?: (t: number, time: number) => { x?: number; y?: number; ry?: number; rz?: number; s?: number };
  layers: (window: HTMLElement) => MorphLayer[];
  className?: string;
  /** the window's own opacity over progress */
  alpha?: (t: number) => number;
}

const STEPS = 48;
const px = (n: number) => `${n.toFixed(2)}px`;

export function morph(shot: Shot, { from, to, delay = 0, duration, ease, radius = [0, 0], path, layers, className = "", alpha }: MorphOptions) {
  const W = Math.max(from.w, to.w);
  const H = Math.max(from.h, to.h);
  const win = shot.layer(`cine-window ${className}`);
  win.style.width = px(W);
  win.style.height = px(H);
  const steps = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = ease(i / STEPS);
    const b = mixBox(from, to, t);
    const p = path?.(t, i / STEPS) ?? {};
    const s = p.s ?? 1;
    const c = centre(b);
    const f: Box = { w: b.w * s, h: b.h * s, x: 0, y: 0 };
    f.x = c.x + (p.x ?? 0) - f.w / 2;
    f.y = c.y + (p.y ?? 0) - f.h / 2;
    return { o: i / STEPS, t, f, b, s, ry: p.ry ?? 0, rz: p.rz ?? 0 };
  });

  shot.play(
    win,
    steps.map(({ o, t, f, ry, rz }) => ({
      offset: o,
      // Inverse scale on each axis keeps corners circular as the window changes shape.
      borderRadius: `${px(mix(...radius, t) * W / f.w)} / ${px(mix(...radius, t) * H / f.h)}`,
      transform: `translate(${px(f.x + f.w / 2)}, ${px(f.y + f.h / 2)}) perspective(1400px) rotateY(${ry.toFixed(3)}deg) rotateZ(${rz.toFixed(3)}deg) translate(${px(-f.w / 2)}, ${px(-f.h / 2)}) scale(${(f.w / W).toFixed(5)}, ${(f.h / H).toFixed(5)})`,
      ...(alpha ? { opacity: alpha(t) } : {}),
    })),
    { at: delay, for: duration, ease: "linear" },
  );

  for (const layer of layers(win)) {
    Object.assign(layer.el.style, { position: "absolute", left: "0", top: "0", width: px(layer.w), height: px(layer.h), maxWidth: "none", transformOrigin: "0 0", willChange: "transform, opacity" });
    if (!layer.el.parentElement) win.append(layer.el);
    const lag = (layer.lag ?? 0) / duration;
    shot.play(
      layer.el,
      steps.map(({ o, t, f, b, s }) => {
        // a trailing layer lies where the picture was a moment ago
        const then = lag ? ease(Math.max(0, o - lag)) : t;
        const l = layer.at(then, b);
        // the window's extra scale applies to its content too
        const lx = (l.x - b.x) * s;
        const ly = (l.y - b.y) * s;
        const sx = f.w / W;
        const sy = f.h / H;
        return {
          offset: o,
          transform: `translate(${px(lx / sx)}, ${px(ly / sy)}) scale(${((l.w * s) / layer.w / sx).toFixed(5)}, ${((l.h * s) / layer.h / sy).toFixed(5)})`,
          opacity: layer.alpha ? layer.alpha(t) : 1,
        };
      }),
      { at: delay, for: duration, ease: "linear" },
    );
  }
  return win;
}
