"use client";

import { CINE, gsap } from "@/lib/gsap";
import { boxOf, centre, morph, pictureBox, pictureCopy, ramp, type Box } from "./morph";
import { EASE, Shot, holdLoops, isLite, setScene, whenQuiet } from "./shot";

/** Fired on the profile screen once its cards stand still and can be chosen. */
export const SETTLED = "profiles-settled";

/** The profile screen's own arrival. `from`: the point the cards come out of (the portrait in flight), if any. */
export function profilesArrive(shot: Shot, root: HTMLElement, { at = 0, from, shared }: { at?: number; from?: { x: number; y: number }; shared?: HTMLElement | null } = {}) {
  const all = (s: string) => root.querySelectorAll<HTMLElement>(s);
  const items = [...all(".pf-item")];
  const others = items.filter((li) => li !== shared);
  const boxes = new Map(items.map((li) => [li, boxOf(li)]));
  const middle = (items.length - 1) / 2;
  const wide = window.innerWidth >= 1024;
  root.dataset.entered = ""; // the CSS starting states hand over to the keyframes below
  holdLoops(root, "enter");
  const settled = () => {
    if (root.dataset.moving !== "enter") return;
    holdLoops(root, null);
    setScene("profiles");
    root.dispatchEvent(new Event(SETTLED));
  };
  shot.beat(at + 900, settled).onEnd(settled);

  shot
    .play(all(".pg-char"), [{ transform: "perspective(600px) translateY(118%) rotateX(-70deg)" }, { transform: "perspective(600px) translateY(0%) rotateX(0deg)" }], { at, for: 760, stagger: 24, ease: EASE.land })
    .play(all(".pg-bar"), [{ opacity: 0 }, { opacity: 1 }], { at, for: 500, ease: EASE.soft })
    .play(all(".pg-rule"), [{ transform: "scaleX(0)", opacity: 0 }, { transform: "scaleX(1)", opacity: 1 }], { at: at + 220, for: 800 })
    .play(all(".pg-sub"), [{ transform: "translateY(18px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], { at: at + 300, for: 620, ease: EASE.land })
    // the cards: from behind the portrait (after PLAY) or from a fan around the middle, out of the depth, into the row
    .play(
      others,
      (_, li) => {
        const b = boxes.get(li as HTMLElement) as Box;
        const i = items.indexOf(li as HTMLElement);
        const c = centre(b);
        const dx = from ? (from.x - c.x) * (wide ? 1.15 : 0.4) : wide ? (i - middle) * 60 : 0;
        const dy = from ? (from.y - c.y) * 0.35 : wide ? 150 : 60;
        const turn = wide ? (from ? 34 : (i - middle) * -16) : 0;
        return [
          { transform: `perspective(1300px) translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, ${from ? -900 : -320}px) rotateX(${from ? 8 : 24}deg) rotateY(${turn}deg)` },
          { transform: "perspective(1300px) translate3d(0px, 0px, 0px) rotateX(0deg) rotateY(0deg)" },
        ];
      },
      { at: at + 40, for: 900, stagger: 75, ease: EASE.spring },
    )
    .play(others, [{ opacity: 0 }, { opacity: 1 }], { at: at + 40, for: 320, stagger: 75, ease: "linear" })
    // pictures slide up into their frames and settle from a slight zoom
    .play(others.map((li) => li.querySelector(".pf-art-in")).filter((n): n is Element => !!n), [{ transform: "translateY(64%) scale(1.3)" }, { transform: "translateY(0%) scale(1)" }], { at: at + 90, for: 950, stagger: 75, ease: EASE.land })
    .play(all(".pg-foot"), [{ opacity: 0 }, { opacity: 1 }], { at: at + 700, for: 500, ease: EASE.soft });

  items.forEach((li, i) => {
    const t = at + (li === shared ? 420 : 300 + i * 75);
    shot
      .play(li.querySelectorAll(".pf-sub, .pf-name, .pf-desc, .pf-go"), [{ transform: "translateY(20px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], { at: t, for: 560, stagger: 45, ease: EASE.land })
      // one light passes over the whole row, card after card
      .play(li.querySelector(".pf-sweep"), [{ transform: "translateX(-75%)" }, { transform: "translateX(75%)" }], { at: at + 620 + i * 110, for: 760, ease: EASE.soft })
      .play(li.querySelector(".pf-border-hot"), [{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { at: at + 560 + i * 110, for: 820, ease: "linear" });
  });
}

interface PortalOptions {
  opening: HTMLElement;
  gate: HTMLElement;
  button: HTMLElement;
  /** swaps the scenes underneath (React, history): called once the movement is running */
  swap: () => void;
  /** everything has settled */
  done: () => void;
}

/** When the portrait leaves its place, and how long it travels (ms after the click). */
const TAKE_OFF = 170;
const FLIGHT = 860;

/**
 * PLAY → WHO'S EXPLORING?: the Cinematic Depth Portal.
 *
 *     0  activation: the button is drawn in and released, its play mark shoots forward, a crimson light wells up
 *        under the portrait and runs out along the floor; the camera starts to push in, each layer at its own speed
 *   170  the portrait leaves the scene and travels towards the SABARI card: the cut-out figure is re-framed while
 *        its photograph (garden and all) forms around it; the name goes up through its mask
 *   400  WHO'S EXPLORING? turns up; the other cards come out of the depth from behind the portrait
 *  1030  the portrait is the card
 */
export function depthPortal({ opening, gate, button, swap, done }: PortalOptions): Shot {
  const shot = new Shot();
  const $ = <T extends Element = HTMLElement>(s: string) => opening.querySelector<T>(s);
  const $$ = (s: string) => opening.querySelectorAll<HTMLElement>(s);
  setScene("activate");
  opening.inert = true; // the pointer and the keyboard already belong to the next scene
  // also when the visitor is faster than the shot: the old scene goes before its movement is released
  shot.onEnd(() => {
    done();
    opening.inert = false;
  });

  const lite = isLite();
  const actor = $<HTMLImageElement>(".so-portrait-mask img");
  const card = gate.querySelector<HTMLImageElement>('.pf-card [data-testid="profile-photo"] img')?.closest<HTMLElement>(".pf-card") ?? null;
  const item = card?.closest<HTMLElement>(".pf-item") ?? null;
  const photo = card?.querySelector<HTMLImageElement>("img") ?? null;
  const shared = actor?.naturalWidth && photo?.naturalWidth && card && item ? { actor, card, item, photo } : null;
  const b = boxOf(button);
  const bc = centre(b);

  /* ---- activation ---- */
  gsap.killTweensOf(button);
  const tri = button.querySelector(".so-play-tri-in");
  shot
    .play(button, [{ transform: `scale(${gsap.getProperty(button, "scale")})` }, { transform: "scale(0.93, 0.84)", offset: 0.3, easing: EASE.land }, { transform: "scale(1.05, 1.07)", offset: 0.7 }, { transform: "scale(1.02)" }], { for: 380, ease: EASE.soft })
    .play(tri, [{ transform: "translateX(0) scale(1)" }, { transform: "translateX(-3px) scale(0.8)", offset: 0.24, easing: EASE.land }, { transform: "translateX(16px) scale(1.9)", opacity: 1, offset: 0.7 }, { transform: "translateX(34px) scale(2.2)", opacity: 0 }], { for: 460, ease: EASE.soft })
    .play(button.querySelector(".so-play-ring"), [{ opacity: 1 }, { opacity: 0.35, offset: 0.25 }, { opacity: 1 }], { for: 360, ease: "linear" })
    .play($(".so-play-wrap"), [{ opacity: 1 }, { opacity: 0 }], { at: 300, for: 240, ease: EASE.soft });

  // light: it wells up where the button is and runs out along the floor (soft, low, gone in half a second)
  const well = shot.layer("cine-well");
  const floor = shot.layer("cine-floor");
  for (const el of [well, floor]) Object.assign(el.style, { left: `${bc.x}px`, top: `${bc.y}px` });
  shot
    .play(well, [{ transform: "translate(-50%, -50%) scale(0.55, 0.4)", opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: "translate(-50%, -62%) scale(1.25, 1.1)", opacity: 0 }], { at: 40, for: 620, ease: EASE.land })
    .play(floor, [{ transform: "translate(-50%, -50%) scaleX(0.08)", opacity: 0 }, { opacity: 0.9, offset: 0.25 }, { transform: "translate(-50%, -50%) scaleX(1)", opacity: 0 }], { at: 60, for: 640, ease: EASE.land });

  /* ---- the camera pushes in: near things move most ---- */
  shot
    .play($(".so-near"), [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(1.9)", opacity: 0 }], { at: 40, for: 900, ease: EASE.leave })
    .play($(".so-far"), [{ transform: "scale(1)" }, { transform: "scale(1.14)" }], { for: 1000, ease: EASE.soft })
    // the name leaves upwards through its own mask, from the middle outwards
    .play($$(".so-ch"), [{ transform: "perspective(620px) translateY(0%) rotateX(0deg)" }, { transform: "perspective(620px) translateY(-140%) rotateX(62deg)" }], { at: 150, for: 420, stagger: 13, ease: EASE.leave })
    .play($$(".so-rc"), [{ transform: "translateY(0%)" }, { transform: "translateY(-130%)" }], { at: 110, for: 320, stagger: 4, ease: EASE.leave })
    .play($$(".so-role-sep, .so-label"), [{ opacity: 1 }, { opacity: 0 }], { at: 100, for: 260, ease: EASE.soft });

  /* ---- the portrait becomes the SABARI card ---- */
  let from = actor ? centre(boxOf(actor)) : bc;
  if (shared) {
    const start = pictureBox(shared.actor, boxOf(shared.actor));
    const art = shared.card.querySelector<HTMLElement>(".pf-art") as HTMLElement;
    // the window: the whole card where the picture fills it, the thumbnail on phones
    const frameEl = art.offsetWidth >= shared.card.offsetWidth ? shared.card : art;
    const to = boxOf(frameEl);
    const end = pictureBox(shared.photo, boxOf(shared.photo));
    const radius = parseFloat(getComputedStyle(frameEl).borderTopLeftRadius) || 0;
    const side = Math.sign(centre(to).x - centre(start).x);
    const showActor = shot.hide(shared.actor); // its double takes over in the same frame
    from = centre(start);
    // the real card waits unseen until its double has arrived on top of it
    // (on phones only its thumbnail waits: the row around it comes in with the other rows)
    if (frameEl === art) shot.play(shared.item, [{ opacity: 0, transform: "translateY(40px)" }, { opacity: 1, transform: "translateY(0)" }], { at: 560, for: 520, ease: EASE.land });
    shot.play(frameEl === art ? art : shared.item, [{ opacity: 0 }, { opacity: 0, offset: 0.999 }, { opacity: 1 }], { for: TAKE_OFF + FLIGHT - 10, ease: "linear" });

    // the picture's path: both photographs show the same man at the same size, so one path carries both
    const picture = (t: number): Box => {
      const h = start.h + (end.h - start.h) * t;
      const w = end.w * (h / end.h);
      const c = { x: start.x + start.w / 2 + (end.x + end.w / 2 - start.x - start.w / 2) * t, y: start.y + start.h / 2 + (end.y + end.h / 2 - start.y - start.h / 2) * t };
      return { x: c.x - w / 2, y: c.y - h / 2, w, h };
    };
    const total = TAKE_OFF + FLIGHT;
    const lean = TAKE_OFF / total;
    morph(shot, {
      from: start,
      to,
      duration: total,
      // a breath before take-off: the progress stays at 0 while the camera already leans in (path)
      ease: (p) => (p < lean ? 0 : CINE.move((p - lean) / (1 - lean))),
      radius: [0, radius],
      path: (t, time) => ({ s: 1 + 0.055 * Math.sin(Math.PI * time), y: -18 * Math.sin(Math.PI * t), ry: side * 13 * Math.sin(Math.PI * t) }),
      layers: () => {
        const behind = pictureCopy(shared.photo);
        const figure = pictureCopy(shared.actor);
        figure.className = "cine-figure";
        const grade = document.createElement("span");
        grade.className = "cine-card-grade";
        grade.style.setProperty("--pf-tint", getComputedStyle(shared.card).getPropertyValue("--pf-tint"));
        const size = { w: start.w, h: start.h };
        const ratio = end.w / end.h;
        const trail = (lag: number, strength: number) => {
          const el = pictureCopy(shared.photo);
          return { el, w: size.h * ratio, h: size.h, at: picture, lag, alpha: (t: number) => strength * Math.sin(Math.PI * ramp(t, 0.2, 0.9)) };
        };
        return [
          { el: behind, w: size.h * ratio, h: size.h, at: picture, alpha: (t) => ramp(t, 0.12, 0.55) },
          // directional blur: two faint echoes of the picture while it is fastest
          ...(lite ? [] : [trail(12, 0.3), trail(24, 0.16)]),
          {
            el: figure,
            ...size,
            at: (t) => {
              const p = picture(t);
              const w = p.h * (start.w / start.h);
              return { ...p, x: p.x + (p.w - w) / 2, w };
            },
            alpha: (t) => 1 - ramp(t, 0.6, 0.92),
          },
          { el: grade, w: to.w, h: to.h, at: (_, f) => f, alpha: (t) => ramp(t, 0.55, 1) },
        ];
      },
    })
      // the real card is underneath now, identical: the double melts into it
      .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, delay: total, fill: "forwards" });
    shot.onEnd(showActor);
  } else {
    // no picture to carry over: the portrait falls back into the depth
    shot.play($(".so-portrait-zoom"), [{ transform: "perspective(1200px) translateZ(0) rotateX(0deg)", opacity: 1 }, { transform: "perspective(1200px) translateZ(-520px) rotateX(8deg)", opacity: 0 }], { at: 120, for: 640, ease: EASE.leave });
  }
  shot
    .play($(".so-portrait-glow"), [{ opacity: 1 }, { opacity: 0 }], { at: 220, for: 520, ease: EASE.soft })
    // the stage itself dissolves; the next one is already there, equally dark
    .play(opening, [{ opacity: 1 }, { opacity: 0 }], { at: 380, for: 420, ease: EASE.soft });

  profilesArrive(shot, gate, { at: shared ? 400 : 340, from, shared: shared?.item });

  void shot.rolling().then((alive) => {
    if (!alive) return;
    setScene("portal");
    swap();
  });
  // the last light has crossed the row: release everything (what is shown is already the real thing)
  shot.beat(1980, () => whenQuiet(() => shot.cancel()));
  return shot;
}

/**
 * On a first visit the graphics driver compiles a program for every kind of layer it meets (masks, blends, rounded
 * clips): a few hundred ms, in the middle of the first transition. So once the opening has played, the same layers are
 * drawn once in advance, on top but at 0.5% opacity: nothing to see, and PLAY finds everything ready.
 * PLAY itself ends it at any moment (one shot at a time).
 */
export function rehearse(gate: HTMLElement) {
  const html = document.documentElement;
  const shot = new Shot();
  html.dataset.rehearsal = "profiles";
  profilesArrive(shot, gate);
  shot.onEnd(() => {
    delete html.dataset.rehearsal;
    delete gate.dataset.entered;
    gate.querySelectorAll("svg").forEach((svg) => svg.pauseAnimations());
    setScene(null);
  });
  const card = gate.querySelector<HTMLElement>(".pf-card");
  const pictures = [".so-portrait-mask img", '.pf-card [data-testid="profile-photo"] img', '[data-testid="hero-portrait"] img']
    .map((s) => document.querySelector<HTMLImageElement>(s))
    .filter((img): img is HTMLImageElement => Boolean(img?.naturalWidth));
  if (card) {
    const from = boxOf(card);
    const to: Box = { x: 0, y: 0, w: window.innerWidth * 0.54, h: window.innerHeight };
    pictures.forEach((img, i) =>
      morph(shot, {
        from,
        to,
        duration: 900,
        ease: CINE.move,
        radius: i === 2 ? [0, 0] : [16, 16],
        className: i === 2 ? "hero-portrait-mask" : "",
        path: (t) => ({ ry: 12 * Math.sin(Math.PI * t) }),
        alpha: i === 2 ? undefined : (t) => 1 - t / 2,
        layers: () => {
          const copy = pictureCopy(img);
          if (i === 0) copy.className = "cine-figure";
          return [
            { el: copy, w: to.w, h: to.w, at: (_, f) => ({ ...f, h: f.w }) },
            ...["cine-card-grade", "hero-portrait-vignette", "hero-portrait-rim", "cine-rim"].map((name) => {
              const el = document.createElement("span");
              el.className = name;
              return { el, w: to.w, h: to.h, at: (_: number, f: Box) => f, alpha: (t: number) => 1 - t / 2 };
            }),
          ];
        },
      }),
    );
  }
  for (const name of ["cine-well", "cine-floor", "cine-follow"]) shot.play(shot.layer(name), [{ transform: "scale(0.5)", opacity: 0.5 }, { transform: "scale(1)", opacity: 1 }], { for: 900 });
  shot.beat(1000, () => shot.cancel());
}
