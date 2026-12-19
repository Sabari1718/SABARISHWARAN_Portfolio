"use client";

import { ribbons } from "./ribbons";
import { CINE, gsap } from "@/lib/gsap";
import { boxOf, centre, morph, pictureBox, pictureCopy, portraitPath, ramp } from "./morph";
import { EASE, Shot, holdLoops, isLite, nudgeCursor, setScene } from "./shot";

export const SETTLED = "profiles-settled";
type Entrance = { at: number; from?: { x: number; y: number }; shared?: HTMLElement | null };

/** The same masked entrance serves PLAY, direct visits and Change profile. */
export function profilesArrive(shot: Shot, root: HTMLElement, { at, from, shared }: Entrance) {
  const all = (s: string) => root.querySelectorAll<HTMLElement>(s);
  const items = [...all(".pf-item")];
  const others = items.filter(li => li !== shared);
  const wide = window.innerWidth >= 1024;
  root.dataset.entered = "";
  holdLoops(root, "enter");
  shot.onEnd(() => {
    if (root.dataset.moving === "enter") holdLoops(root, null);
    if (document.documentElement.dataset.gate !== "open") {
      delete root.dataset.entered;
      setScene(null);
      return;
    }
    setScene("profiles");
    // A queued click cannot interrupt cleanup of the previous shot.
    queueMicrotask(() => {
      if (document.documentElement.dataset.gate === "open") root.dispatchEvent(new Event(SETTLED));
    });
  });

  if (!from) {
    // Change profile can be invoked above any page. Keep it visible until
    // the first masked characters have reached the screen.
    shot.play(root, [{ opacity: 0 }, { opacity: 1 }], { for: 295, ease: EASE.soft });
  }
  const chars = all(".pg-char");
  shot
    .play(chars, [
      { transform: "perspective(600px) translate3d(0,112%,-80px) rotateX(-50deg)", opacity: .1 },
      { transform: "perspective(600px) translate3d(0,0,0) rotateX(0deg)", opacity: 1 },
    ], { at, for: from ? 530 : 355, stagger: 195 / Math.max(1, chars.length-1), ease: EASE.land })
    .play(all(".pg-bar"), [{ opacity: 0 }, { opacity: 1 }], { at, for: 425 })
    .play(all(".pg-rule"), [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { at: at+140, for: 490 })
    .play(all(".pg-sub"), [
      { transform: "perspective(850px) translate3d(0,16px,-90px)", opacity: 0 },
      { transform: "perspective(850px) translate3d(0,0,0)", opacity: 1 },
    ], { at: at+185, for: 420, ease: EASE.land })
    .play(all(".pg-foot"), [{ opacity: 0 }, { opacity: 1 }], { at: at+470, for: 360 });

  others.forEach((li, i) => {
    const c = centre(boxOf(li));
    const dx = ((from?.x ?? innerWidth / 2) - c.x) * (wide ? .65 : .22);
    const dy = ((from?.y ?? innerHeight / 2) - c.y) * .23 + 30;
    const begin = at + 150 + i*(from ? 100 : 55);
    const turn = wide ? Math.sign(dx) * -19 : 0;
    shot.play(li, [
      { opacity: 0, transform: `perspective(1200px) translate3d(${dx}px,${dy}px,-580px) rotateY(${turn}deg) rotateX(10deg)` },
      { opacity: 1, offset: .55 },
      { opacity: 1, transform: "perspective(1200px) translate3d(0,0,0) rotateY(0deg) rotateX(0deg)" },
    ], { at: begin, for: from ? 685 : 490, ease: from ? EASE.move : EASE.spring })
      .play(li.querySelector(".pf-art-in"), [
        { transform: "scale(1.18)", clipPath: "inset(0 0 74% 0)" },
        { transform: "scale(1)", clipPath: "inset(0 0 0% 0)" },
      ], { at: begin, for: 430, ease: EASE.land });
  });

  items.forEach((li, i) => {
    const t = at + (li === shared ? 674 : from ? 510 + i*88 : 270 + i*44);
    shot
      .play(li.querySelectorAll(".pf-sub, .pf-name, .pf-desc, .pf-go"), [
        { transform: "translateY(14px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 },
      ], { at: t, for: 310, stagger: 28, ease: EASE.land })
      .play(li.querySelector(".pf-sweep"), [
        { transform: "translateX(-75%)" }, { transform: "translateX(75%)" },
      ], { at: t, for: 365, ease: EASE.soft })
      .play(li.querySelector(".pf-border-hot"), [
        { opacity: 0 }, { opacity: .65, offset: .45 }, { opacity: 0 },
      ], { at: t, for: 390 });
  });
}

interface PortalOptions {
  opening: HTMLElement;
  gate: HTMLElement;
  button: HTMLElement;
  swap: () => void;
  done: () => void;
}

export function playToProfiles({ opening, gate, button, swap, done }: PortalOptions) {
  const shot = new Shot("realtime");
  const one = (s: string) => opening.querySelector<HTMLElement>(s);
  setScene("activate");
  opening.inert = true;
  shot.onEnd(() => {
    opening.inert = false;
    done();
  });
  gate.scrollTop = 0;
  shot.beat(470, nudgeCursor);
  // Both screens stay mounted. Carry the smoke across while the incoming
  // screen is inert, then commit the React gate state during the settle.
  const mist = opening.querySelector<HTMLCanvasElement>(".so-mist");
  const backdrop = gate.querySelector<HTMLCanvasElement>(".pg-mist");
  if (mist && mist.width === 512 && backdrop) {
    backdrop.width = backdrop.height = 512;
    backdrop.getContext("2d")?.drawImage(mist, 0, 0);
  }
  const actor = opening.querySelector<HTMLImageElement>(".so-portrait-mask img");
  const card = gate.querySelector<HTMLElement>('.pf-card[data-artwork="sabari"]');
  const item = card?.closest<HTMLElement>(".pf-item");
  const art = card?.querySelector<HTMLElement>(".pf-art");
  const photo = art?.querySelector<HTMLImageElement>("img");
  const from = actor ? centre(boxOf(actor)) : centre(boxOf(button));
  const lite = isLite();

  // The spring on pointer-up releases ownership when the button is pressed.
  gsap.killTweensOf(button);
  shot.play(button, [
    { transform: getComputedStyle(button).transform },
    { transform: "scale(.95,.89)", offset: .55 }, { transform: "scale(1.015)" },
  ], { for: 225, ease: EASE.soft })
    .play(one(".so-play-tri-in"), [
      { transform: "translateX(0)" }, { transform: "translateX(4px)", filter: "brightness(1.35)" },
    ], { for: 150 })
    .play(one(".so-play-glass"), [{ opacity: .5 }, { opacity: 1, offset: .45 }, { opacity: .4 }], { for: 245 })
    .play(one(".so-play-ring"), [{ opacity: .55 }, { opacity: 1, offset: .5 }, { opacity: .35 }], { for: 170 })
    .play(one(".so-play-wrap"), [{ opacity: 1, scale: "1" }, { opacity: 0, scale: "1.08" }], { at: 205, for: 375 })
    .play(one(".so-far"), [{ scale: "1" }, { scale: "1.085" }], { at: 100, for: 710 })
    .play(one(".so-mist"), [{ scale: "1" }, { scale: "1.27" }], { at: 115, for: 605 })
    .play(one(".so-near"), [{ scale: "1", opacity: 1 }, { scale: "2.1", opacity: 0 }], { at: 110, for: 660 })
    .play(one(".so-name-layer"), [{ scale: "1" }, { scale: "1.06" }], { at: 130, for: 390 })
    .play(opening.querySelectorAll(".so-ch"), [
      { opacity: 1 }, { opacity: 0, transform: "translateY(-10%)" },
    ], { at: 230, for: 390, stagger: 6, ease: EASE.soft })
    .play(opening.querySelectorAll(".so-credits,.so-label"), [
      { clipPath: "inset(0 0% 0 0%)", opacity: 1 }, { clipPath: "inset(0 50% 0 50%)", opacity: 0 },
    ], { at: 190, for: 315 })
    .play(opening.querySelectorAll(".so-edge,.so-haze"), [{}, { opacity: 0 }], { at: 210, for: 190 });

  const floor = shot.layer("cine-floor");
  const bc = centre(boxOf(button));
  Object.assign(floor.style, { left: `${bc.x}px`, top: `${bc.y}px` });
  shot.play(floor, [
    { transform: "translate(-50%,-50%) scaleX(.08)", opacity: 0 },
    { opacity: .56, offset: .23 },
    { transform: "translate(-50%,-50%) scaleX(.72)", opacity: 0 },
  ], { for: 465, ease: EASE.soft });
  ribbons(shot, 550, 1000);
  // Keep the portrait sharp. Only the receding background takes the blur.
  if (!lite) shot.play(one(".so-far"), [
    { filter: "blur(0px)" }, { filter: "blur(5px)" },
  ], { at: 350, for: 500 });

  let shared: HTMLElement | null = null;
  if (actor?.naturalWidth && card && item && art && art.offsetWidth) {
    shared = item;
    const frame = art.offsetWidth >= card.offsetWidth ? card : art;
    const start = pictureBox(actor, boxOf(actor));
    const to = boxOf(frame);
    // On a fast skip, keep the decoded cutout moving until the actual card
    // takes over. Never size the travelling portrait from an unloaded image.
    const incoming = photo?.naturalWidth ? photo : actor;
    const end = incoming === actor ? pictureBox(actor, to) : pictureBox(incoming, boxOf(incoming));
    const path = portraitPath(start, end);
    const radius = parseFloat(getComputedStyle(frame).borderTopLeftRadius);
    // On phones just the thumbnail is shared. The rest of the row builds
    // around it, while desktop gets an edge-to-edge photographic card.
    if (frame === art) shot.play(item, [
      { opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "translateY(0)" },
    ], { at: 1530, for: 360 });
    shot.play(frame === art ? art : item, [{ opacity: 0 }, { opacity: 1 }], { at: 1780, for: 120 });

    const figure = pictureCopy(actor);
    figure.className = "cine-figure";
    const grade = document.createElement("span");
    grade.className = "cine-card-grade";
    grade.style.setProperty("--pf-tint", getComputedStyle(card).getPropertyValue("--pf-tint"));
    // The push is part of the same window as the flight. Its first frame
    // matches the exact current mouse parallax, its last the CMS card crop.
    const win = morph(shot, {
      from: start, to, duration: 1900, radius: [0, radius],
      ease: p => CINE.move(ramp(p*1900, 750, 1900)),
      path: (t, time) => {
        const push = CINE.move(ramp(time*1900, 150, 850)) * (1-t);
        return { s: 1 + .16 * push, y: start.h * .016 * push - 18 * Math.sin(Math.PI*t),
          ry: Math.sign(centre(to).x-from.x) * 6 * Math.sin(Math.PI*t) };
      },
      layers: () => [
        { el: pictureCopy(incoming), w: end.w, h: end.h, at: path.incoming, alpha: t => ramp(t,.15,.66) },
        // Delayed exposures only on the moving outer edge, away from the face.
        ...(lite ? [] : [12, 24].map(lag => {
          const edge = pictureCopy(incoming);
          edge.style.maskImage = "linear-gradient(90deg, black, transparent 32%, transparent 68%, black)";
          return { el: edge, w: end.w, h: end.h, at: path.incoming, lag,
            alpha: (t: number) => .28 * Math.sin(Math.PI * ramp(t, .22, .85)) };
        })),
        { el: figure, w: start.w, h: start.h, at: path.outgoing, alpha: t => 1-ramp(t,.55,.9) },
        { el: grade, w: to.w, h: to.h, at: (_, f) => f, alpha: t => ramp(t,.55,1) },
      ],
    });

    shot.hide(actor);
    shot.play(win, [{ opacity: 1 }, { opacity: 0 }], { at: 1830, for: 220, ease: "linear" });
  } else {
    shot.play(one(".so-portrait-zoom"), [{ scale: "1" }, { scale: "1.08" }, { scale: ".8", opacity: 0 }], { at: 150, for: 1150 });
  }
  profilesArrive(shot, gate, { at: 1200, from, shared });
  shot.play(opening, [{ opacity: 1 }, { opacity: 0 }], { at: 640, for: 645, ease: EASE.soft })
    .beat(550, () => setScene("ribbons"))
    .beat(1200, () => setScene("enter"))
    .beat(1990, swap)
    .beat(2500, () => shot.cancel());
}
