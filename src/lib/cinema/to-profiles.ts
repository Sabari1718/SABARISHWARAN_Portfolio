"use client";

import { flight } from "./portal";
import { scatterTitle } from "@/components/intro/title-cloud";
import { gsap } from "@/lib/gsap";
import { boxOf, centre } from "./morph";
import { EASE, Shot, holdLoops, isLite, nudgeCursor, setScene } from "./shot";

export const SETTLED = "profiles-settled";
type Entrance = { at: number; from?: { x: number; y: number } };

/** The same masked entrance serves PLAY, direct visits and Change profile. */
export function profilesArrive(shot: Shot, root: HTMLElement, { at, from }: Entrance) {
  const all = (s: string) => root.querySelectorAll<HTMLElement>(s);
  const items = [...all(".pf-item")];
  const portal = !!from;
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
    ], { at, for: portal ? 540 : 355, stagger: 195 / Math.max(1, chars.length-1), ease: EASE.land })
    .play(all(".pg-bar"), [{ opacity: 0 }, { opacity: 1 }], { at, for: 425 })
    .play(all(".pg-rule"), [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { at: at+140, for: 490 })
    .play(all(".pg-sub"), [
      { transform: "perspective(850px) translate3d(0,16px,-90px)", opacity: 0 },
      { transform: "perspective(850px) translate3d(0,0,0)", opacity: 1 },
    ], { at: at+185, for: 420, ease: EASE.land })
    .play(all(".pg-foot"), [{ opacity: 0 }, { opacity: 1 }], { at: at+470, for: 360 });

  items.forEach((li, i) => {
    const c = centre(boxOf(li));
    const dx = ((from?.x ?? innerWidth / 2) - c.x) * (wide ? .65 : .22);
    const dy = ((from?.y ?? innerHeight / 2) - c.y) * .23 + 30;
    const begin = at + 150 + i*(portal ? 85 : 55);
    const turn = wide ? Math.sign(dx) * -19 : 0;
    shot.play(li, [
      { opacity: 0, transform: `perspective(1200px) translate3d(${dx}px,${dy}px,-580px) rotateY(${turn}deg) rotateX(10deg)` },
      { opacity: 1, offset: .55 },
      { opacity: 1, transform: "perspective(1200px) translate3d(0,0,0) rotateY(0deg) rotateX(0deg)" },
    ], { at: begin, for: portal ? 660 : 490, ease: portal ? EASE.move : EASE.spring })
      .play(li.querySelector(".pf-art-in"), [
        { transform: "scale(1.18)", clipPath: "inset(0 0 74% 0)" },
        { transform: "scale(1)", clipPath: "inset(0 0 0% 0)" },
      ], { at: begin, for: 430, ease: EASE.land });
  });

  items.forEach((li, i) => {
    const t = at + (portal ? 430 + i*85 : 270 + i*44);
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

export function depthPortal({ opening, gate, button, swap, done }: PortalOptions) {
  const shot = new Shot(true);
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
  const from = actor ? centre(boxOf(actor)) : centre(boxOf(button));
  const lite = isLite();

  // The spring on pointer-up releases ownership when the button is pressed.
  gsap.killTweensOf(button);
  shot.play(button, [
    { transform: getComputedStyle(button).transform },
    { transform: "scale(.95,.89)", offset: .55 }, { transform: "scale(1.015)" },
  ], { for: 205, ease: EASE.soft })
    .play(one(".so-play-tri-in"), [
      { transform: "translateX(0)" }, { transform: "translateX(4px)", filter: "brightness(1.35)" },
    ], { for: 150 })
    .play(one(".so-play-glass"), [{ opacity: .5 }, { opacity: 1, offset: .45 }, { opacity: .4 }], { for: 165 })
    .play(one(".so-play-ring"), [{ opacity: .55 }, { opacity: 1, offset: .5 }, { opacity: .35 }], { for: 170 })
    .play(one(".so-play-wrap"), [{ opacity: 1, scale: "1" }, { opacity: 0, scale: "1.08" }], { at: 210, for: 420 })
    .play(one(".so-far"), [{ scale: "1" }, { scale: "1.085" }], { at: 100, for: 710 })
    .play(one(".so-mist"), [{ scale: "1" }, { scale: "1.27" }], { at: 115, for: 605 })
    .play(one(".so-near"), [{ scale: "1", opacity: 1 }, { scale: "2.1", opacity: 0 }], { at: 110, for: 660 })
    .play(one(".so-name-layer"), [{ scale: "1" }, { scale: "1.06" }], { at: 130, for: 390 })
    .play(opening.querySelectorAll(".so-ch"), [
      { opacity: 1 }, { opacity: 0, transform: "translateY(-10%)" },
    ], { at: 255, for: 360, stagger: 6, ease: EASE.soft })
    .play(opening.querySelectorAll(".so-credits,.so-label"), [
      { clipPath: "inset(0 0% 0 0%)", opacity: 1 }, { clipPath: "inset(0 50% 0 50%)", opacity: 0 },
    ], { at: 190, for: 315 })
    .play(opening.querySelectorAll(".so-edge,.so-haze"), [{}, { opacity: 0 }], { at: 210, for: 190 });

  const floor = shot.layer("cine-floor");
  const bc = centre(boxOf(button));
  Object.assign(floor.style, { left: `${bc.x}px`, top: `${bc.y}px` });
  shot.play(floor, [
    { transform: "translate(-50%,-50%) scaleX(.08)", opacity: 0 },
    { opacity: .38, offset: .23 },
    { transform: "translate(-50%,-50%) scaleX(.72)", opacity: 0 },
  ], { for: 465, ease: EASE.soft });
  const pulse = shot.layer("cine-ignition");
  pulse.style.cssText = `position:absolute;left:${bc.x}px;top:${bc.y}px;width:80vmax;height:80vmax;background:radial-gradient(closest-side,#ffb8b8,#ff2438 6%,#e5091466 24%,#83101022 52%,transparent)`;
  shot.play(pulse, [
    { transform: "translate(-50%,-50%) scale(.025)", opacity: 0 },
    { opacity: .86, offset: .24 },
    { transform: "translate(-50%,-50%) scale(1)", opacity: 0 },
  ], { for: 740, ease: EASE.soft });
  const dust = scatterTitle(opening, lite);
  if (dust) shot.track(255, 540, dust.draw).onEnd(dust.dispose);

  // The shot owns both the renderer and the destination handoff.
  const shutter = shot.layer("cine-shutter");
  shutter.style.cssText = "position:absolute;inset:0;background:#080808";
  let entered = false;
  const enter = () => {
    if (entered) return;
    entered = true;
    swap();
  };
  flight(shot, shutter, lite, () => {
    enter();
    shot.cancel();
  });
  shot.play(one(".so-actor"), [
    { transformOrigin: "50% 28%", scale: "1" },
    { transformOrigin: "50% 28%", scale: lite ? "1.22" : "1.42" },
  ], { at: 90, for: 980, ease: EASE.leave })
    .play(one(".so-portrait-glow"), [
      { opacity: 1 }, { opacity: .45, offset: .5 }, { opacity: 0 },
    ], { at: 250, for: 600 })
    .play(shutter, [
      { opacity: 0 }, { opacity: 1, offset: .094 }, { opacity: 1, offset: .89 }, { opacity: 0 },
    ], { at: 320, for: 5480, ease: "linear" })
    .play(opening, [{ opacity: 1 }, { opacity: 0 }], { at: 865, for: 42, ease: "linear" });
  profilesArrive(shot, gate, { at: 5310, from });
  shot.beat(110, () => setScene("portal"))
    .beat(5310, () => setScene("enter"))
    .beat(5700, enter)
    .beat(6460, () => shot.cancel());
}
