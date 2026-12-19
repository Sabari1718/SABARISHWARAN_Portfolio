"use client";

import { ribbons } from "./ribbons";
import { Flip } from "gsap/Flip";
import { CINE, gsap } from "@/lib/gsap";
import { setArrival } from "./arrival";
import { boxOf, centre, doubleOf, mix, morph, pictureBox, pictureCopy, portraitPath, ramp, restingBox, type Box, type MorphLayer } from "./morph";
import { EASE, Shot, holdLoops, isLite, setScene } from "./shot";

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

const decoding = new WeakMap<HTMLImageElement, string>();
export function prepareDestination(start: string) {
  const section = document.getElementById(start);
  const selector = start === "home" ? '[data-testid="hero-portrait"]' : TARGETS[start];
  if (!section || !selector) return;
  const images = [...section.querySelectorAll<HTMLImageElement>(selector + " img")];
  for (const image of images.slice(0, isLite() ? 3 : 5)) {
    const src = image.currentSrc || image.src;
    if (decoding.get(image) === src) continue;
    decoding.set(image, src);
    image.loading = "eager";
    void image.decode().catch(() => decoding.delete(image));
  }
}

/** First half: the card answers the click, the other scene parts leave. Plays wherever the visitor is. */
export function chooseProfile(root: HTMLElement, card: HTMLElement): Shot {
  const shot = new Shot("realtime");
  setScene("select");
  holdLoops(root, "leave");
  const item = card.closest<HTMLElement>(".pf-item");
  const items = [...root.querySelectorAll<HTMLElement>(".pf-item")];
  const at = item ? items.indexOf(item) : 0;
  const others = items.filter((li) => li !== item);
  const wide = window.innerWidth >= 640;
  const c = centre(boxOf(card));
  const dx = (innerWidth / 2 - c.x) * .14;
  const dy = (innerHeight / 2 - c.y) * .055;
  const accent = getComputedStyle(card).getPropertyValue("--pf-glow");
  const glow = shot.layer("cine-key");
  Object.assign(glow.style, {
    position: "absolute", left: c.x + "px", top: c.y + "px",
    width: "min(95vw, 820px)", height: "min(88vh, 730px)",
    background: `radial-gradient(ellipse closest-side, ${accent}, transparent)`,
    maskImage: "radial-gradient(ellipse closest-side, transparent 32%, black 72%)",
  });
  shot.play(glow, [
    { opacity: 0, transform: "translate(-50%,-50%) scale(.82)" },
    { opacity: .7, offset: .36 },
    { opacity: 0, transform: `translate(calc(-50% + ${dx*3}px),calc(-50% + ${dy*3}px)) scale(1.38)` },
  ], { for: 720, ease: EASE.soft });
  shot
    // pressed, then it comes forward: the journey starts from wherever it is by then
    .play(item, [
      { transform: "translate(0,0) scale(1)" },
      { transform: "translate(0,0) scale(.972)", offset: .32, easing: EASE.soft },
      { transform: `translate(${dx}px,${dy}px) scale(${wide ? 1.16 : 1.035})` },
    ], { for: 360, ease: EASE.soft })
    .play(card.querySelector(".pf-border-hot"), [
      { opacity: .35, "--pf-angle": "0deg" }, { opacity: 1, offset: .4 },
      { opacity: 0, "--pf-angle": "300deg" },
    ], { for: 300, ease: "linear" })
    .play(card.querySelector(".pf-sweep"), [{ transform: "translateX(-75%)" }, { transform: "translateX(75%)" }], { for: 245 })
    .play(item?.querySelector(".pf-halo"), [{ opacity: 0.6, transform: "scale(1)" }, { opacity: 1, transform: "scale(1.22)", offset: 0.4 }, { opacity: 0, transform: "scale(1.5)" }], { for: 560, ease: EASE.land })
    // the others sink back into the depth, the far ones a moment later
    .play(
      others,
      (_, li) => {
        const d = items.indexOf(li as HTMLElement) - at;
        return [
          { transform: "perspective(1300px) translate3d(0, 0, 0) rotateY(0deg)", clipPath: "inset(0% 0% round 16px)", filter: "brightness(1) blur(0px)", opacity: 1 },
          { transform: `perspective(1300px) translate3d(${wide ? d * 34 : 0}px, ${wide ? 0 : d * 10}px, -760px) rotateY(${wide ? Math.sign(d) * -20 : 0}deg)`, clipPath: "inset(12% 6% round 16px)", filter: wide ? "brightness(.22) blur(6px)" : "brightness(.22) blur(2px)", opacity: 0 },
        ];
      },
      { at: 45, for: 595, stagger: 31, ease: EASE.soft },
    )
    // the heading goes up through its mask
    .play(root.querySelectorAll(".pg-char"), [{ transform: "perspective(600px) translateY(0%) rotateX(0deg)" }, { transform: "perspective(600px) translateY(-122%) rotateX(60deg)" }], { at: 20, for: 360, stagger: 11, ease: EASE.leave })
    .play(root.querySelectorAll(".pg-rule, .pg-sub, .pg-foot, .pg-bar"), [{ opacity: 1 }, { opacity: 0 }], { for: 280, ease: EASE.soft });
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
  shot.play(document.getElementById("site-header"), [{ transform: "translateY(-110%)" }, { transform: "translateY(0)" }], { at: 395, for: 600, ease: EASE.land });
  // the real card hands over to its double
  shot.play(item, [{ opacity: 1 }, { opacity: 0 }], { for: 120, ease: "linear" });

  if (hero && heroImg?.naturalWidth && photo?.naturalWidth) return portraitMorph(shot, { root, card, from, radius, photo, hero, heroImg });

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
  const duration = 925;
  const heading = section?.querySelector("h2");
  shot.play(heading, [
    { clipPath: "inset(0 100% 0 0)", translate: "0 12px" },
    { clipPath: "inset(0 0% 0 0)", translate: "0 0" },
  ], { at: 325, for: 510, ease: EASE.land });

  if (style !== "projects") {
    shot.play(targets.slice(1).map(t => t.el), [
      { opacity: 0, translate: "0 24px" }, { opacity: 1, translate: "0 0" },
    ], { at: 510, for: 415, stagger: 65, ease: EASE.land });
  }
  uncover(shot, root, style, to);

  /* ---- the card's artwork inside a travelling window, turning into the target's double ---- */
  const cardBox = boxOf(art);
  const artLayer = (alpha: (t: number) => number): MorphLayer => {
    const el = document.createElement("div");
    el.className = "cine-art";
    const copy = (card.querySelector(".pf-art-in") ?? art).cloneNode(true) as HTMLElement;
    // Keep the live SVG paint servers in the mounted card. A second defs
    // block would duplicate all gradient IDs during the handoff.
    copy.querySelectorAll("defs, animateMotion").forEach(node => node.remove());
    const groups = [...copy.querySelectorAll("svg > g")];
    groups.forEach((group, i) => {
      const sign = i % 2 ? -1 : 1;
      const turn = style === "creative" ? sign * 14 : sign * 2;
      const lift = style === "projects" ? sign * 6 : -3;
      shot.play(group, [
        { transform: "translateY(0) rotate(0deg) scale(1)" },
        { transform: `translateY(${lift}px) rotate(${turn}deg) scale(1.06)` },
      ], { for: 490, ease: EASE.soft });
    });
    el.append(copy);
    return {
      el,
      w: cardBox.w,
      h: cardBox.h,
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
    const count = lite ? 9 : 18;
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
      const delay = 29 + i * 29;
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
      artLayer(main ? t => 1 - ramp(t, .48, .82) : () => 1),
      ...(main ? [targetLayer(main.el, main.box, (t) => ramp(t, 0.35, 0.75))] : []),
      labels,
      rimLayer(to, rim),
    ],
  });
  if (style === "recruiter") {
    shot.play(win, [
      { clipPath: "polygon(0 0,100% 0,100% 0,100% 100%,0 100%)" },
      { clipPath: "polygon(0 0,79% 0,100% 18%,100% 100%,0 100%)" },
      { clipPath: "polygon(0 0,100% 0,100% 0,100% 100%,0 100%)" },
    ], { for: duration, ease: EASE.soft });
    const lines = win.querySelectorAll(".tl-card h3, .tl-card p, .tl-card li");
    shot.play([...lines].slice(0, 6), [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], { at: 405, for: 260, stagger: 28 });
  }
  if (main) land(shot, main.el, duration, win);
  shot.beat(duration, () => setScene("reveal"));
  return duration + (projects ? 29 * Math.max(0, targets.length - 1) : 0);
}

/** The real element shows again underneath its identical double, which then melts away. */
function land(shot: Shot, el: HTMLElement, at: number, win: HTMLElement) {
  shot.beat(at, shot.hide(el));
  shot.play(win, [{ opacity: 1 }, { opacity: 0 }], { at: at + 15, for: 175, fill: "forwards" });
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
}

/** SABARI: the photograph is re-framed from the card into the hero portrait, and Home forms around it. */
function portraitMorph(shot: Shot, { root, card, from, radius, photo, hero, heroImg }: PortraitParts): number {
  const duration = 1020;
  ribbons(shot, 0, 940, true);
  const to = restingBox(hero);
  const start = pictureBox(photo, boxOf(photo));
  const end = pictureBox(heroImg, to);
  // The hero is a closer headshot. Match eye height through the dissolve.
  const path = portraitPath(start, end, photo.currentSrc === heroImg.currentSrc ? 1 : 1.18);
  setArrival("flying");
  shot.onEnd(() => setArrival(null));
  const side = Math.sign(centre(to).x - centre(from).x);

  // FLIP the shared backlight from the card to the hero. The two photographs
  // have different crops, so their own windows retain the aspect-aware morph.
  const light = shot.layer("cine-follow");
  Flip.fit(light, card.querySelector(".pf-art") ?? card, { scale: true });
  const follow = Flip.fit(light, hero, { scale: true, duration: duration / 1000, ease: CINE.move, paused: true });
  if (follow instanceof gsap.core.Tween) {
    shot.track(0, duration, t => follow.progress(t));
    shot.onEnd(() => follow.kill());
  }
  shot.play(light, [{ opacity: 0 }, { opacity: 0.68, offset: 0.35 }, { opacity: 0 }], { for: duration });

  // Both image treatments travel in one clip. A common transform keeps the
  // face aligned even when the browser composites masks on different layers.
  const overlay = (className: string, alpha: (t: number) => number): MorphLayer => {
    const el = document.createElement("span");
    el.className = className;
    return { el, w: to.w, h: to.h, at: (_, f) => f, alpha };
  };
  const grade = overlay("cine-card-grade", t => 1 - ramp(t, .05, .52));
  grade.el.style.setProperty("--pf-tint", getComputedStyle(card).getPropertyValue("--pf-tint"));
  const win = morph(shot, {
    from, to, duration, radius: [radius, 0], ease: CINE.move,
    path: t => ({
      ry: side * 5 * Math.sin(Math.PI*t),
      y: -20 * Math.sin(Math.PI*t),
      s: 1 + .065 * Math.sin(Math.PI*t),
    }),
    layers: () => [
      { el: pictureCopy(heroImg), w: end.w, h: end.h, at: path.incoming },
      overlay("hero-portrait-vignette", t => ramp(t, .18, .85)),
      overlay("hero-portrait-rim", t => ramp(t, .28, .87)),
      { el: pictureCopy(photo), w: start.w, h: start.h, at: path.outgoing, alpha: t => 1-ramp(t, .18, .64) },
      grade, labelLayer(card, from), rimLayer(to, t => 1-ramp(t, .05, .42)),
    ],
  });
  // Feather the edges as the card opens into the hero. Use the responsive
  // mask on a single layer once its boundaries have dissolved.
  const mask = hero.querySelector(".hero-portrait-mask");
  if (mask) {
    const finalMask = getComputedStyle(mask).maskImage;
    win.style.maskImage = finalMask;
    win.style.maskComposite = "intersect";
    win.style.maskRepeat = "no-repeat";
    win.style.maskPosition = "center";
    shot.play(win, [{ maskSize: "900% 900%" }, { maskSize: "100% 100%" }], { at: 255, for: 675 });
  }
  // Home comes up behind the moving picture
  shot.play(root, [{ opacity: 1 }, { opacity: 0 }], { at: 160, for: 530, ease: EASE.soft });
  shot.beat(duration, () => {
    setArrival("landed");
    setScene("reveal");
  });
  shot.play(win, [{ opacity: 1 }, { opacity: 0 }], { at: duration + 18, for: 170 });
  return duration;
}

// Reveal the page through the outgoing scene itself. No opaque intermediate
// screen, hundreds of tiles, or oversized scaled texture over the viewport.
function uncover(shot: Shot, root: HTMLElement, style: string, to: Box) {
  const c = centre(to);
  const destination = style === "creative"
    ? `ellipse(0% 0% at ${c.x}px ${c.y}px)`
    : style === "projects" ? "inset(0 0 0 100%)" : "inset(100% 0 0 0)";
  const source = style === "creative" ? `ellipse(150% 150% at ${c.x}px ${c.y}px)` : "inset(0% 0% 0% 0%)";
  shot.play(root, [
    { clipPath: source, opacity: 1 }, { opacity: .82, offset: .43 },
    { clipPath: destination, opacity: 0 },
  ], { at: 170, for: 635, ease: EASE.soft });
  if (style === "projects") {
    const line = shot.layer("cine-scan");
    shot.play(line, [
      { transform: "translateX(-8vw)", opacity: 0 }, { opacity: .55, offset: .45 },
      { transform: "translateX(102vw)", opacity: 0 },
    ], { at: 170, for: 635, ease: EASE.soft });
  }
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

export function settleWorld(shot: Shot, at: number, done: () => void) {
  shot.onEnd(() => {
    done();
    setScene(null);
  });
  shot.beat(at, () => shot.cancel());
}

