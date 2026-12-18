"use client";

import { Flip } from "gsap/Flip";
import { CINE, gsap } from "@/lib/gsap";
import { setArrival } from "./arrival";
import { boxOf, centre, doubleOf, mix, morph, pictureBox, pictureCopy, ramp, restingBox, type Box, type MorphLayer } from "./morph";
import { EASE, Shot, holdLoops, isLite, setScene, whenQuiet } from "./shot";

/*
 * Profile → world: the Profile-to-World Cinematic Morph.
 *
 * The chosen card is the bridge: it is pressed, comes forward, and then becomes an object of the destination.
 *   SABARI     Crimson Portrait Morph    its photograph is re-framed into the hero portrait
 *   RECRUITER  Professional Reveal       the résumé, with loose sheets behind it, unfolds into the first role; the
 *                                        screen lifts away in document-like bands with a silver edge
 *   PROJECTS   Digital Technology        the card splits into interface panels, each becomes a project poster; a blue
 *                                        scan crosses the screen and takes it away cell by cell
 *   CREATIVE   Immersive Creative        the planet swings along an orbit into the About photograph, its rings turning
 *                                        and its surface bending like a lens; the screen opens like an eye
 * The style belongs to the profile's artwork, the target to its start section, so both can be changed in the admin.
 */

gsap.registerPlugin(Flip);

export interface World {
  root: HTMLElement;
  card: HTMLElement;
  /** the profile's artwork key: which of the four styles */
  style: string;
  /** id of the start section */
  start: string;
}

/** What in the destination the card turns into (visible ones only). */
const TARGETS: Record<string, string> = {
  projects: '[data-testid="project-poster"]',
  experience: ".tl-card",
  about: '[data-testid="about-photo"]',
};
const clampToView = (b: Box) => b.w > 40 && b.h > 40 && b.x < window.innerWidth - 24 && b.x + b.w > 24 && b.y < window.innerHeight - 24 && b.y + b.h > 24;

/** First half: the card answers the click, the other scene parts leave. Plays wherever the visitor is. */
export function chooseProfile(root: HTMLElement, card: HTMLElement): Shot {
  const shot = new Shot();
  setScene("select");
  holdLoops(root, "leave");
  const item = card.closest<HTMLElement>(".pf-item");
  const items = [...root.querySelectorAll<HTMLElement>(".pf-item")];
  const at = item ? items.indexOf(item) : 0;
  const others = items.filter((li) => li !== item);
  const wide = window.innerWidth >= 640;
  shot
    // pressed, then it comes forward: the journey starts from wherever it is by then
    .play(item, [{ transform: "scale(1)" }, { transform: "scale(0.962)", offset: 0.2, easing: EASE.soft }, { transform: "scale(1.07)" }], { for: 520, ease: EASE.soft })
    .play(item?.querySelector(".pf-halo"), [{ opacity: 0.6, transform: "scale(1)" }, { opacity: 1, transform: "scale(1.22)", offset: 0.4 }, { opacity: 0, transform: "scale(1.5)" }], { for: 560, ease: EASE.land })
    // the others sink back into the depth, the far ones a moment later
    .play(
      others,
      (_, li) => {
        const d = items.indexOf(li as HTMLElement) - at;
        return [
          { transform: "perspective(1300px) translate3d(0, 0, 0) rotateY(0deg)", opacity: 1 },
          { transform: `perspective(1300px) translate3d(${wide ? d * 34 : 0}px, ${wide ? 0 : d * 10}px, -760px) rotateY(${wide ? Math.sign(d) * -20 : 0}deg)`, opacity: 0 },
        ];
      },
      { at: 30, for: 480, stagger: 35, ease: EASE.leave },
    )
    // the heading goes up through its mask
    .play(root.querySelectorAll(".pg-char"), [{ transform: "perspective(600px) translateY(0%) rotateX(0deg)" }, { transform: "perspective(600px) translateY(-122%) rotateX(60deg)" }], { at: 20, for: 360, stagger: 11, ease: EASE.leave })
    .play(root.querySelectorAll(".pg-rule, .pg-sub, .pg-foot, .pg-bar"), [{ opacity: 1 }, { opacity: 0 }], { for: 280, ease: EASE.soft })
    .play(root.querySelectorAll("[data-tint]"), [{}, { opacity: 0 }], { at: 220, for: 420, ease: EASE.soft });
  return shot;
}

const heroPortrait = () => document.querySelector<HTMLElement>('[data-testid="hero-portrait"]');

/**
 * Second half, once the page underneath stands at the start section: the card travels into the destination.
 * Returns the moment (ms) at which it has landed.
 */
export function enterWorld(shot: Shot, { root, card, style, start }: World): number {
  setScene("morph");
  const item = card.closest<HTMLElement>(".pf-item");
  const art = card.querySelector<HTMLElement>(".pf-art") ?? card;
  const frameEl = art.offsetWidth >= card.offsetWidth ? card : art; // phones: the thumbnail
  const from = boxOf(frameEl);
  const radius = parseFloat(getComputedStyle(frameEl).borderTopLeftRadius) || 0;
  const photo = card.querySelector<HTMLImageElement>("img");
  const hero = start === "home" ? heroPortrait() : null;
  const heroImg = hero?.querySelector<HTMLImageElement>("img") ?? null;
  const lite = isLite();

  // the navbar slides into its place while the world builds up
  shot.play(document.getElementById("site-header"), [{ transform: "translateY(-110%)" }, { transform: "translateY(0)" }], { at: 420, for: 720, ease: EASE.land });
  // the real card hands over to its double
  shot.play(item, [{ opacity: 1 }, { opacity: 0 }], { for: 120, ease: "linear" });

  if (hero && heroImg?.naturalWidth && photo?.naturalWidth) return portraitMorph(shot, { root, card, from, radius, photo, hero, heroImg, lite });

  const section = document.getElementById(start);
  const found = TARGETS[start] ? [...(section?.querySelectorAll<HTMLElement>(TARGETS[start]) ?? [])] : [];
  const targets = found.map((el) => ({ el, box: restingBox(el) })).filter((t) => clampToView(t.box)).slice(0, lite ? 3 : 5);
  const centreOfView = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const main = targets[0] ?? null;
  // no object to become (a section without one): the card passes the camera instead
  const to: Box = main?.box ?? (() => {
    const k = Math.max((window.innerHeight * 1.5) / from.h, 2);
    return { w: from.w * k, h: from.h * k, x: centreOfView.x - (from.w * k) / 2, y: centreOfView.y - (from.h * k) / 2 };
  })();
  const duration = 980;

  cover(shot, { root, style, to, lite });

  /* ---- the card's artwork inside a travelling window, turning into the target's double ---- */
  const cardBox = boxOf(art);
  const artLayer = (alpha: (t: number) => number, lag = 0, className = ""): MorphLayer => {
    const el = document.createElement("div");
    el.className = `cine-art ${className}`;
    const copy = (card.querySelector(".pf-art-in") ?? art).cloneNode(true) as HTMLElement;
    el.append(copy);
    return {
      el,
      w: cardBox.w,
      h: cardBox.h,
      lag,
      alpha,
      at: (t, f) => {
        // covers the window at any shape, zooming in a little on the way
        const k = Math.max(f.w / from.w, f.h / from.h) * mix(1, 1.12, t);
        const w = cardBox.w * k;
        const h = cardBox.h * k;
        const ax = (cardBox.x + cardBox.w / 2 - from.x) / from.w;
        const ay = (cardBox.y + cardBox.h / 2 - from.y) / from.h;
        return { w, h, x: f.x + f.w * ax - w / 2, y: f.y + f.h * ay - h / 2 };
      },
    };
  };
  const targetLayer = (el: HTMLElement, box: Box, alpha: (t: number) => number): MorphLayer => ({
    el: doubleOf(el),
    w: box.w,
    h: box.h,
    alpha,
    at: (_, f) => {
      const k = f.w / box.w;
      return { x: f.x, y: f.y, w: f.w, h: box.h * k };
    },
  });
  const labels = labelLayer(card, from);
  const rim = (t: number) => 1 - ramp(t, 0.5, 1);
  const creative = style === "creative";
  const projects = style === "projects";
  const side = Math.sign(centre(to).x - centre(from).x) || 1;

  /* ---- what surrounds it, by profile (behind the card's window) ---- */
  // Staggered pin lights follow the moving frame. The orbit and digital
  // fragments are compositor animations scoped to this particular shot.
  if (projects || creative || style === "recruiter") {
    const a = centre(from), b = centre(to);
    const count = lite ? 10 : 26;
    for (let i = 0; i < count; i++) {
      const point = shot.layer("cine-spark");
      const color = creative ? "#b699ff" : projects ? "#67c5ff" : "#d9e2ed";
      const phi = i * 2.4;
      const radius = (0.48 + (i % 5) * 0.045) * Math.min(to.w, to.h, 460);
      Object.assign(point.style, {
        position: "absolute", width: projects ? "3px" : "2px", height: projects ? "3px" : creative ? "2px" : "18px",
        borderRadius: projects ? "0" : "8px", background: color, boxShadow: "0 0 6px " + color,
      });
      const path = Array.from({length: 12}, (_,j) => {
        const t = j/11;
        const k = CINE.move(t);
        const angle = phi + (creative ? 3.5*t : 0);
        const r = radius * (0.2 + k);
        const x = mix(a.x,b.x,k) + Math.cos(angle)*r;
        const y = mix(a.y,b.y,k) + Math.sin(angle)*r*(creative ? .46 : 1);
        return {transform: `translate3d(${x}px,${y}px,0)`,opacity: Math.sin(Math.PI*t)*.67};
      });
      shot.play(point,path,{at:(i%6)*18,for:duration-110,ease:"linear"});
    }
  }
  if (!lite && !projects && !creative) sheets(shot, from, to, duration);
  if (projects)
    targets.slice(1).forEach(({ el, box }, i) => {
      // interface panels slide out from behind the card; each one resolves into its project
      const delay = 70 + i * 60;
      const panelWin = morph(shot, {
        from: { ...from, x: from.x + 10 * (i + 1), y: from.y + 10 * (i + 1) },
        to: box,
        delay,
        duration,
        ease: CINE.move,
        radius: [radius, 6],
        className: "cine-window-blue",
        alpha: (t) => ramp(t, 0, 0.12),
        path: (t) => ({ ry: -16 * Math.sin(Math.PI * t), y: -26 * Math.sin(Math.PI * t) * (i % 2 ? -1 : 1) }),
        layers: () => {
          const panel = document.createElement("div");
          panel.className = "cine-panel";
          return [
            { el: panel, w: box.w, h: box.h, at: (_, f) => f },
            targetLayer(el, box, (t) => ramp(t, 0.45, 0.85)),
          ];
        },
      });
      land(shot, el, delay + duration, panelWin);
    });
  if (creative) rings(shot, from, to, duration, lite);

  const win = morph(shot, {
    from,
    to,
    duration,
    ease: CINE.move,
    radius: [radius, main ? parseFloat(getComputedStyle(main.el).borderTopLeftRadius) || 0 : radius],
    className: `cine-window-${style}`,
    alpha: main ? undefined : (t) => 1 - ramp(t, 0.45, 0.9),
    path: (t, time) =>
      creative
        ? // an orbit: a wide arc that comes in from outside, turning with the curve
          { x: side * -120 * Math.sin(Math.PI * t) * (lite ? 0.3 : 1), y: 110 * Math.sin(Math.PI * t) * (lite ? 0.4 : 1), rz: side * 7 * Math.sin(Math.PI * t), s: 1 + 0.1 * Math.sin(Math.PI * time) }
        : { ry: side * (projects ? 18 : -12) * Math.sin(Math.PI * t), y: -22 * Math.sin(Math.PI * t), s: 1 + 0.07 * Math.sin(Math.PI * Math.min(1, time * 1.5)) },
    layers: () => [
      ...(creative && !lite ? lens(artLayer, main ? (t) => 1 - ramp(t, 0.55, 0.88) : () => 1) : [artLayer(main ? (t) => 1 - ramp(t, 0.5, 0.85) : () => 1)]),
      // colour fringes while it is fastest (digital only)
      ...(projects && !lite
        ? [artLayer((t) => 0.4 * Math.sin(Math.PI * ramp(t, 0.1, 0.75)), 22, "cine-cyan"), artLayer((t) => 0.28 * Math.sin(Math.PI * ramp(t, 0.1, 0.75)), 44, "cine-violet")]
        : []),
      ...(main ? [targetLayer(main.el, main.box, (t) => ramp(t, 0.35, 0.75))] : []),
      labels,
      rimLayer(to, rim),
    ],
  });
  if (main) land(shot, main.el, duration, win);
  shot.beat(duration, () => setScene("reveal"));
  return duration + (projects ? 70 + Math.max(0, targets.length - 2) * 60 : 0);
}

/** The real element shows again underneath its identical double, which then melts away. */
function land(shot: Shot, el: HTMLElement, at: number, win: HTMLElement) {
  shot.beat(at, shot.hide(el)).beat(at + 30, () => win.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }));
}

/** The card's text, carried along at its own size and dissolved early. */
function labelLayer(card: HTMLElement, from: Box): MorphLayer {
  const body = card.querySelector<HTMLElement>(".pf-body") ?? card;
  // phones: the thumbnail travels alone, the text beside it stays behind with its row
  if (from.w < card.offsetWidth * 0.6) return { el: document.createElement("div"), w: 1, h: 1, at: (_, f) => f, alpha: () => 0 };
  const b = boxOf(body);
  const el = document.createElement("div");
  el.className = "cine-labels";
  const copy = doubleOf(body);
  copy.style.cssText += `;position:static;translate:none;width:${body.offsetWidth}px;height:${body.offsetHeight}px`;
  el.append(copy);
  el.style.cssText += `--pf-accent:${getComputedStyle(card).getPropertyValue("--pf-accent")};--pf-accent-2:${getComputedStyle(card).getPropertyValue("--pf-accent-2")};--pf-glow:${getComputedStyle(card).getPropertyValue("--pf-glow")}`;
  return {
    el,
    w: b.w,
    h: b.h,
    alpha: (t) => 1 - ramp(t, 0.02, 0.3),
    at: (t, f) => ({ x: f.x + (b.x - from.x), y: f.y + f.h - (from.y + from.h - b.y) + 26 * t, w: b.w, h: b.h }),
  };
}

/** The card's lit border: dissolves as the card stops being a card. */
function rimLayer(to: Box, alpha: (t: number) => number): MorphLayer {
  const el = document.createElement("span");
  el.className = "cine-rim";
  return { el, w: to.w, h: to.h, at: (_, f) => f, alpha };
}

interface PortraitParts {
  root: HTMLElement;
  card: HTMLElement;
  from: Box;
  radius: number;
  photo: HTMLImageElement;
  hero: HTMLElement;
  heroImg: HTMLImageElement;
  lite: boolean;
}

/** SABARI: the photograph is re-framed from the card into the hero portrait, and Home forms around it. */
function portraitMorph(shot: Shot, { root, card, from, radius, photo, hero, heroImg, lite }: PortraitParts): number {
  const duration = 1080;
  const to = boxOf(hero);
  const start = pictureBox(photo, boxOf(photo));
  const end = pictureBox(heroImg, to);
  const picture = (t: number): Box => {
    const h = mix(start.h, end.h, t);
    const w = h * (end.w / end.h);
    const c = { x: mix(start.x + start.w / 2, end.x + end.w / 2, t), y: mix(start.y + start.h / 2, end.y + end.h / 2, t) };
    return { x: c.x - w / 2, y: c.y - h / 2, w, h };
  };
  setArrival("flying");
  shot.onEnd(() => setArrival(null));
  const side = Math.sign(centre(to).x - centre(from).x);

  // FLIP the shared backlight from the card to the hero. The two photographs
  // have different crops, so their own windows retain the aspect-aware morph.
  const light = shot.layer("cine-follow");
  Flip.fit(light, card.querySelector(".pf-art") ?? card, { scale: true });
  Flip.fit(light, hero, { scale: true, duration: duration / 1000, ease: CINE.move });
  shot.onEnd(() => gsap.killTweensOf(light));
  shot.play(light, [{ opacity: 0 }, { opacity: 0.68, offset: 0.35 }, { opacity: 0 }], { for: duration });

  // two windows on one path: the hero portrait with its own soft edges, and above it the card, dissolving into it
  const journey = {
    from,
    to,
    duration,
    ease: CINE.move,
    path: (t: number, time: number) => ({ ry: side * 12 * Math.sin(Math.PI * t), y: -20 * Math.sin(Math.PI * t), s: 1 + 0.06 * Math.sin(Math.PI * Math.min(1, time * 1.6)) }),
  };
  const overlay = (className: string, alpha: (t: number) => number): MorphLayer => {
    const el = document.createElement("span");
    el.className = className;
    return { el, w: to.w, h: to.h, at: (_, f) => f, alpha };
  };
  const echo = (lag: number, strength: number): MorphLayer => ({ el: pictureCopy(heroImg), w: end.w, h: end.h, at: picture, lag, alpha: (t) => strength * Math.sin(Math.PI * ramp(t, 0.12, 0.85)) });
  const win = morph(shot, {
    ...journey,
    className: "hero-portrait-mask",
    layers: () => [
      { el: pictureCopy(heroImg), w: end.w, h: end.h, at: picture },
      ...(lite ? [] : [echo(11, 0.3), echo(22, 0.16)]),
      overlay("hero-portrait-vignette", () => 1),
      overlay("hero-portrait-rim", () => 1),
    ],
  });
  morph(shot, {
    ...journey,
    radius: [radius, 0],
    alpha: (t) => 1 - ramp(t, 0.22, 0.72),
    layers: () => {
      const grade = overlay("cine-card-grade", (t) => 1 - ramp(t, 0.05, 0.5));
      grade.el.style.setProperty("--pf-tint", getComputedStyle(card).getPropertyValue("--pf-tint"));
      return [{ el: pictureCopy(photo), w: start.w, h: start.h, at: t => {
        const frame = picture(t);
        const w = frame.h * start.w / start.h;
        return { ...frame, x: frame.x + (frame.w - w)/2, w };
      } }, grade, labelLayer(card, from), rimLayer(to, (t) => 1 - ramp(t, 0.05, 0.5))];
    },
  });
  // Home comes up behind the moving picture
  shot.play(root, [{ opacity: 1 }, { opacity: 0 }], { at: 200, for: 560, ease: EASE.soft });
  shot.beat(duration, () => {
    setArrival("landed");
    setScene("reveal");
  });
  shot.beat(duration + 60, () => win.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" }));
  return duration;
}

/* ---------- how the profile screen gives way: pieces of its own darkness, moved away in the profile's manner ---------- */

function cover(shot: Shot, { root, style, to, lite }: { root: HTMLElement | null; style: string; to: Box; lite: boolean }) {
  const layer = shot.layer(`cine-cover cine-cover-${style}`);
  // the pieces close over the (already empty) dark screen, then it can go: nothing changes to the eye
  shot.play(layer, [{ opacity: 0 }, { opacity: 1 }], { at: 60, for: 190, ease: "linear" }).play(root, [{ opacity: 1 }, { opacity: 0 }], { at: 255, for: 1, ease: "linear" });

  if (style === "recruiter") {
    // a document, lifted line by line from the top; each band carries a silver edge
    const n = lite ? 5 : 9;
    for (let i = 0; i < n; i++) {
      const band = shot.layer("cine-band", layer);
      band.style.top = `calc(${(i * 100) / n}% - 1px)`;
      band.style.height = `calc(${100 / n}% + 2px)`;
      shot.play(band, [{ transform: "perspective(900px) scaleY(1) rotateX(0deg)", opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: "perspective(900px) scaleY(0.02) rotateX(-40deg)", opacity: 0 }], { at: 260 + i * 48, for: 420 });
    }
    return;
  }
  if (style === "projects") {
    // a scan crosses the screen; behind it the cells switch off
    const cols = lite ? 6 : 12;
    const rows = lite ? 5 : 6;
    for (let x = 0; x < cols; x++)
      for (let y = 0; y < rows; y++) {
        const cell = shot.layer("cine-cell", layer);
        Object.assign(cell.style, { left: `calc(${(x * 100) / cols}% - 1px)`, top: `calc(${(y * 100) / rows}% - 1px)`, width: `calc(${100 / cols}% + 2px)`, height: `calc(${100 / rows}% + 2px)` });
        const noise = (((x * 7 + y * 13) % 5) - 2) * 18;
        shot.play(cell, [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.86)" }], { at: 290 + (x / cols) * 440 + noise, for: 240, ease: EASE.soft });
      }
    const line = shot.layer("cine-scan", layer);
    shot.play(line, [{ transform: "translateX(-12vw)", opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.85 }, { transform: "translateX(104vw)", opacity: 0 }], { at: 240, for: 620, ease: "linear" });
    return;
  }
  // an eye: a soft opening grows out of the point the card is heading for. Drawn once, small; the GPU scales it
  const eye = document.createElement("canvas");
  const c = centre(to);
  const side = 2.1 * Math.hypot(Math.max(c.x, window.innerWidth - c.x), Math.max(c.y, window.innerHeight - c.y));
  eye.className = "cine-eye";
  eye.width = eye.height = 640;
  Object.assign(eye.style, { width: `${side}px`, height: `${side}px`, left: `${c.x - side / 2}px`, top: `${c.y - side / 2}px` });
  const pen = eye.getContext("2d");
  if (pen) {
    const g = pen.createRadialGradient(320, 320, 0, 320, 320, 320);
    g.addColorStop(0.03, "rgba(11, 11, 13, 0)");
    g.addColorStop(0.065, "rgba(58, 26, 104, 0.55)");
    g.addColorStop(0.11, "rgba(16, 10, 26, 0.97)");
    g.addColorStop(0.16, "rgb(11, 11, 13)");
    pen.fillStyle = g;
    pen.fillRect(0, 0, 640, 640);
  }
  layer.append(eye);
  shot.play(eye, [{ transform: "scale(1) rotate(0deg)" }, { transform: "scale(34) rotate(24deg)" }], { at: 270, for: 820, ease: "cubic-bezier(0.7, 0, 0.75, 0.35)" });
}

/** RECRUITER: two loose sheets that follow the résumé and slip underneath it. */
function sheets(shot: Shot, from: Box, to: Box, duration: number) {
  [2, 1].forEach((n) =>
    morph(shot, {
      from,
      to,
      delay: n * 34,
      duration,
      ease: CINE.move,
      radius: [14, 14],
      className: "cine-window-sheet",
      alpha: (t) => Math.min(ramp(t, 0, 0.15), 1 - ramp(t, 0.7, 1)),
      path: (t) => ({ x: n * 34 * Math.sin(Math.PI * t), y: n * 20 * Math.sin(Math.PI * t), rz: n * 3.2 * Math.sin(Math.PI * t), ry: -10 * Math.sin(Math.PI * t) }),
      layers: () => {
        const el = document.createElement("div");
        el.className = "cine-sheet";
        return [{ el, w: to.w, h: to.h, at: (_, f) => f }];
      },
    }),
  );
}

/** CREATIVE: orbit rings travelling with the planet. */
function rings(shot: Shot, from: Box, to: Box, duration: number, lite: boolean) {
  const a = centre(from);
  const z = centre(to);
  const side = Math.sign(z.x - a.x) || 1;
  const reach = lite ? 0.3 : 1;
  (lite ? [1] : [1, 2, 3]).forEach((n) => {
    const ring = shot.layer("cine-ring");
    const frames = Array.from({ length: 25 }, (_, i) => {
      const t = CINE.move(i / 24);
      const arc = Math.sin(Math.PI * t) * reach;
      const x = mix(a.x, z.x, t) + side * -120 * arc;
      const y = mix(a.y, z.y, t) + 110 * arc;
      return {
        offset: i / 24,
        transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotateZ(${(-24 + n * 22 + 50 * t * (n % 2 ? 1 : -1)).toFixed(1)}deg) scale(${(0.55 + n * 0.22 + t * 0.75).toFixed(3)}, ${((0.55 + n * 0.22 + t * 0.75) * 0.3).toFixed(3)})`,
        opacity: 0.9 * Math.sin(Math.PI * ramp(t, 0, 0.94)),
      };
    });
    shot.play(ring, frames, { at: n * 20, for: duration, ease: "linear" });
  });
}

/** CREATIVE: the picture in concentric discs that turn and swell by different amounts — space bending around it. */
function lens(make: (alpha: (t: number) => number, lag?: number, className?: string) => MorphLayer, alpha: (t: number) => number): MorphLayer[] {
  const bend = (n: number): MorphLayer => {
    const base = make(alpha, 0, n ? `cine-disc cine-disc-${n}` : "");
    if (!n) return base;
    const at = base.at;
    return {
      ...base,
      at: (t, f) => {
        const b = at(t, f);
        const k = 1 + 0.16 * n * Math.sin(Math.PI * ramp(t, 0.02, 0.8));
        return { w: b.w * k, h: b.h * k, x: b.x - (b.w * (k - 1)) / 2, y: b.y - (b.h * (k - 1)) / 2 };
      },
    };
  };
  return [0, 1, 2, 3].map(bend);
}

/**
 * The same idea as rehearse() in to-profiles.ts, for the second transition: while the visitor is looking at the
 * profiles, the layers of every world are drawn once, unseen. A choice ends it at once.
 */
export function rehearseWorlds(root: HTMLElement) {
  const html = document.documentElement;
  const shot = new Shot();
  html.dataset.rehearsal = "worlds";
  shot.onEnd(() => delete html.dataset.rehearsal);
  const to: Box = { x: window.innerWidth * 0.2, y: window.innerHeight * 0.2, w: window.innerWidth * 0.3, h: window.innerHeight * 0.6 };
  for (const style of ["recruiter", "projects", "creative"]) cover(shot, { root: null, style, to, lite: true });
  const fade = (t: number) => 1 - t / 2;
  root.querySelectorAll<HTMLElement>(".pf-card").forEach((card, i) => {
    const from = boxOf(card);
    const el = Object.values(TARGETS).map((s) => document.querySelector<HTMLElement>(s))[i % 3];
    morph(shot, {
      from,
      to,
      duration: 800,
      ease: CINE.move,
      radius: [16, 8],
      path: (t) => ({ ry: 14 * Math.sin(Math.PI * t), rz: 5 * Math.sin(Math.PI * t) }),
      alpha: fade,
      layers: () => {
        const part = (className: string, inner?: Node | null): MorphLayer => {
          const box = document.createElement("div");
          box.className = className;
          if (inner) box.append(inner);
          return { el: box, w: from.w, h: from.h, at: (_, f) => f, alpha: fade };
        };
        const art = () => card.querySelector(".pf-art-in")?.cloneNode(true);
        return [
          ...["cine-art", "cine-art cine-cyan", "cine-art cine-violet", "cine-art cine-disc-1"].map((name) => part(name, art())),
          part("cine-panel"),
          part("cine-sheet"),
          ...(el ? [{ el: doubleOf(el), w: el.offsetWidth || 1, h: el.offsetHeight || 1, at: (_: number, f: Box) => f, alpha: fade }] : []),
          labelLayer(card, from),
        ];
      },
    });
  });
  shot.beat(900, () => shot.cancel());
}

/** Leaves the destination as it really is, in a quiet moment after the landing. */
export function settleWorld(shot: Shot, at: number, done: () => void) {
  shot.onEnd(() => {
    done();
    setScene(null);
  });
  shot.beat(at, () => whenQuiet(() => shot.cancel()));
}

