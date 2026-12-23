"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

/*
 * Custom cursor for mouse / trackpad users on screens 768 px and wider, in two themes (root[data-theme]):
 *
 * "intro" — the series opening and the profile screen (html[data-opening] / html[data-gate]): a red cinematic
 * cursor:
 *   dot     sits exactly on the pointer
 *   ring    eases after it; over a link or button it wraps that element (its size and corner radius), pulled
 *           slightly towards the pointer — links get a thin red outline, buttons a lit red glass
 *   trail   eight particles of light chained behind the pointer, brighter the faster it moves
 *   aura    a soft red glow lagging further behind
 *   ripple  a ring expands from every click
 * Special states (data-cursor on an element or ancestor): "view" (project posters — red disc + label),
 * "card" (profile cards — a glass lens in that profile's accent colour + label), "play" (white play disc),
 * "art". Large clickable areas make the ring grow; text fields hand back the system caret. Wheel scrolling
 * stretches the ring vertically.
 *
 * "inner" — the portfolio and project pages: a dark-red play disc (white play mark, red neon glow, idle pulse) that glides after the pointer,
 * a thin red halo trailing it, a soft shadow and glow. Links: the disc shrinks to a point and the halo wraps the
 * link. Buttons: the halo wraps the button and the disc is drawn magnetically towards its centre. Project
 * posters: the halo becomes a large white disc with the play mark and "View". Clickable images and large
 * clickable areas: the disc grows and the halo turns into a slowly turning dashed ring.
 *
 * Never on touch screens, small screens or with prefers-reduced-motion. Everything is pointer-events: none
 * (clicks always reach the page) and moved with transforms; the rAF loop stops as soon as everything is still.
 */

type Mode = "default" | "link" | "button" | "grow" | "image" | "view" | "card" | "play" | "art" | "text";
type Theme = "intro" | "inner";

const DEVICE = "(hover: hover) and (pointer: fine) and (min-width: 768px)";
const REDUCE = "(prefers-reduced-motion: reduce)";
const TRAIL = 8;
const RIPPLES = 3;

function subscribeDevice(cb: () => void) {
  const queries = [window.matchMedia(DEVICE), window.matchMedia(REDUCE)];
  queries.forEach((q) => q.addEventListener("change", cb));
  return () => queries.forEach((q) => q.removeEventListener("change", cb));
}
const readDevice = () => window.matchMedia(DEVICE).matches && !window.matchMedia(REDUCE).matches;

const INTERACTIVE = "a[href], button:not([disabled]), [role=button], [role=tab], [role=option], label[for], select, summary";
const TEXT_INPUT = "input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), textarea, [contenteditable=true]";
const STICK_MAX = { w: 420, h: 120 };

interface Hit {
  mode: Mode;
  label: string;
  /** element the ring wraps (link / button modes) */
  el: HTMLElement | null;
  accent: string;
}

const NONE: Hit = { mode: "default", label: "", el: null, accent: "" };

/** true when the element paints a background of its own (a "button" look rather than a text link) */
function isFilled(cs: CSSStyleDeclaration) {
  if (cs.backgroundImage !== "none") return true;
  const bg = cs.backgroundColor;
  if (!bg || bg === "transparent") return false;
  const m = bg.match(/rgba?\(([^)]+)\)/);
  if (!m) return true;
  const parts = m[1].split(/[\s,/]+/).filter(Boolean);
  return parts.length < 4 || parseFloat(parts[3]) > 0.04;
}

/** What is under the pointer. `data-cursor` on an element (or an ancestor) wins. */
function hitFor(target: Element | null): Hit {
  if (!target) return NONE;
  const tagged = target.closest<HTMLElement>("[data-cursor]");
  if (tagged) {
    const mode = tagged.dataset.cursor as Mode;
    const accent = mode === "card" ? getComputedStyle(tagged).getPropertyValue("--pf-accent").trim() : "";
    return { mode, label: tagged.dataset.cursorLabel ?? (mode === "view" ? "View" : ""), el: null, accent };
  }
  if (target.closest(TEXT_INPUT)) return { ...NONE, mode: "text" };
  const el = target.closest<HTMLElement>(INTERACTIVE);
  if (!el) return NONE;
  // a picture you can click (big enough to be the thing you are clicking, not an icon); overlays often sit
  // on top of the <img>, so look inside the clickable element too
  const img = target.closest("img") ?? el.querySelector("img");
  if (img && el.contains(img)) {
    const ir = img.getBoundingClientRect();
    if (ir.width >= 80 && ir.height >= 80) return { ...NONE, mode: "image" };
  }
  const r = el.getBoundingClientRect();
  if (r.width > STICK_MAX.w || r.height > STICK_MAX.h) return { ...NONE, mode: "grow" };
  const filled = el.matches("button, [role=button], [role=tab], summary") || isFilled(getComputedStyle(el));
  return { mode: filled ? "button" : "link", label: "", el, accent: "" };
}

export function CustomCursor() {
  const enabled = useSyncExternalStore(subscribeDevice, readDevice, () => false);
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const recheck = useRef<() => void>(() => {});

  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    if (!root) return;
    const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
    const dot = q<HTMLDivElement>(".cursor-dot");
    const ring = q<HTMLDivElement>(".cursor-ring");
    const label = q<HTMLSpanElement>(".cursor-label");
    const aura = q<HTMLDivElement>(".cursor-aura");
    const trail = [...root.querySelectorAll<HTMLDivElement>(".cursor-trail")];
    const ripples = [...root.querySelectorAll<HTMLDivElement>(".cursor-ripple")];

    const html = document.documentElement;
    const mouse = { x: -200, y: -200 };
    const prev = { x: -200, y: -200 };
    const ringPos = { x: -200, y: -200 };
    const dotPos = { x: -200, y: -200 };
    const auraPos = { x: -200, y: -200 };
    const dots = Array.from({ length: TRAIL }, () => ({ x: -200, y: -200 }));
    let speed = 0;
    let wheel = 0;
    let pressed = false;
    let seen = false;
    let raf = 0;
    let last = 0;
    let rippleIndex = 0;
    let lastTarget: Element | null = null;
    let hit: Hit = NONE;
    let size = { w: 0, h: 0, r: 0 };
    /** keep tracking a wrapped element for a moment after sticking (it may lift / scale on hover) */
    let trackUntil = 0;
    /** the wrapped element's box: re-read only while it may still be moving (trackUntil), not on every frame */
    let elBox: DOMRect | null = null;
    const themeOf = (): Theme => (html.hasAttribute("data-opening") || html.hasAttribute("data-gate") ? "intro" : "inner");
    let theme = themeOf();
    root.dataset.theme = theme;

    const clearSize = () => {
      size = { w: 0, h: 0, r: 0 };
      ring.style.removeProperty("width");
      ring.style.removeProperty("height");
      ring.style.removeProperty("border-radius");
    };

    const apply = (next: Hit) => {
      const changed = next.mode !== hit.mode || next.el !== hit.el || next.accent !== hit.accent;
      hit = next;
      if (!changed && label.textContent === next.label) return;
      root.dataset.mode = next.mode;
      if (label.textContent !== next.label) label.textContent = next.label;
      if (next.accent) root.style.setProperty("--cursor-accent", next.accent);
      else root.style.removeProperty("--cursor-accent");
      if (!next.el) clearSize();
      else {
        trackUntil = performance.now() + 700;
        elBox = null;
      }
      if (next.mode === "text") root.dataset.hidden = "true";
      else if (seen) delete root.dataset.hidden;
    };

    const setTarget = (target: Element | null) => {
      if (target === lastTarget) return;
      lastTarget = target;
      apply(hitFor(target));
    };

    const ease = (base: number, dt: number) => 1 - Math.pow(1 - base, dt);

    const tick = (now: number) => {
      const dt = last ? Math.min(4, (now - last) / 16.667) : 1;
      last = now;

      // pointer speed (px per frame, smoothed) drives the trail and aura brightness
      const moved = Math.hypot(mouse.x - prev.x, mouse.y - prev.y) / dt;
      prev.x = mouse.x;
      prev.y = mouse.y;
      speed += (moved - speed) * ease(0.3, dt);
      wheel *= Math.pow(0.84, dt);

      // ring: follows the pointer, or wraps the hovered link / button
      let tx = mouse.x;
      let ty = mouse.y;
      let dx = mouse.x;
      let dy = mouse.y;
      let follow = 0.2;
      if (hit.el) {
        if (!hit.el.isConnected) {
          apply(NONE);
        } else {
          if (!elBox || now < trackUntil) elBox = hit.el.getBoundingClientRect();
          const r = elBox;
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          tx = cx + (mouse.x - cx) * 0.14;
          ty = cy + (mouse.y - cy) * 0.14;
          follow = 0.3;
          if (theme === "inner" && hit.mode === "button") {
            // magnetic: the disc is drawn towards the button's centre
            dx = mouse.x + (cx - mouse.x) * 0.3;
            dy = mouse.y + (cy - mouse.y) * 0.3;
          }
          const pad = hit.mode === "link" ? 7 : 5;
          const w = Math.round(r.width + pad * 2);
          const h = Math.round(r.height + pad * 2);
          if (Math.abs(w - size.w) > 1 || Math.abs(h - size.h) > 1) {
            const radius = parseFloat(getComputedStyle(hit.el).borderTopLeftRadius) || 0;
            size = { w, h, r: Math.min(h / 2, radius + pad) };
            ring.style.width = `${w}px`;
            ring.style.height = `${h}px`;
            ring.style.borderRadius = `${hit.mode === "link" ? Math.max(size.r, 10) : size.r}px`;
          }
        }
      }
      ringPos.x += (tx - ringPos.x) * ease(follow, dt);
      ringPos.y += (ty - ringPos.y) * ease(follow, dt);
      const stretch = Math.min(0.32, Math.abs(wheel) / 900);
      const press = pressed ? 0.86 : 1;
      ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0) translate(-50%, -50%) scale(${press * (1 - stretch * 0.45)}, ${press * (1 + stretch)})`;
      if (theme === "inner") {
        // the white disc glides after the pointer (tight enough to never feel late)
        dotPos.x += (dx - dotPos.x) * ease(0.5, dt);
        dotPos.y += (dy - dotPos.y) * ease(0.5, dt);
      } else {
        dotPos.x = dx;
        dotPos.y = dy;
      }
      dot.style.transform = `translate3d(${dotPos.x}px, ${dotPos.y}px, 0) translate(-50%, -50%) scale(${pressed ? (theme === "inner" ? 0.82 : 0.6) : 1})`;

      // lighter tier (src/lib/perf-tier.ts): the aura and the particle trail are hidden by CSS and not moved
      let tail = 0;
      if (html.getAttribute("data-perf") !== "lite") {
        // aura
        auraPos.x += (mouse.x - auraPos.x) * ease(0.09, dt);
        auraPos.y += (mouse.y - auraPos.y) * ease(0.09, dt);
        const energy = Math.min(1, speed / 26);
        aura.style.transform = `translate3d(${auraPos.x}px, ${auraPos.y}px, 0) translate(-50%, -50%) scale(${0.8 + energy * 0.35})`;
        aura.style.opacity = String(0.3 + energy * 0.5);

        // trail: each particle chases the one in front of it
        for (let i = 0; i < TRAIL; i++) {
          const lead = i === 0 ? mouse : dots[i - 1];
          const d = dots[i];
          d.x += (lead.x - d.x) * ease(0.42, dt);
          d.y += (lead.y - d.y) * ease(0.42, dt);
          const fade = 1 - i / TRAIL;
          trail[i].style.transform = `translate3d(${d.x}px, ${d.y}px, 0) translate(-50%, -50%) scale(${0.35 + fade * 0.75})`;
          trail[i].style.opacity = String(energy * fade * 0.85);
          tail = Math.max(tail, Math.abs(lead.x - d.x) + Math.abs(lead.y - d.y));
        }
      } else {
        auraPos.x = mouse.x;
        auraPos.y = mouse.y;
      }

      const busy =
        Math.abs(tx - ringPos.x) + Math.abs(ty - ringPos.y) > 0.2 ||
        Math.abs(dx - dotPos.x) + Math.abs(dy - dotPos.y) > 0.2 ||
        Math.abs(mouse.x - auraPos.x) + Math.abs(mouse.y - auraPos.y) > 0.4 ||
        tail > 0.2 ||
        speed > 0.05 ||
        Math.abs(wheel) > 1 ||
        (hit.el !== null && now < trackUntil);
      raf = busy ? requestAnimationFrame(tick) : 0;
      if (!raf) last = 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!seen) {
        // first movement: appear where the pointer is, without flying in from the corner
        seen = true;
        prev.x = ringPos.x = auraPos.x = dotPos.x = mouse.x;
        prev.y = ringPos.y = auraPos.y = dotPos.y = mouse.y;
        dots.forEach((d) => Object.assign(d, mouse));
        if (hit.mode !== "text") delete root.dataset.hidden;
      }
      // an element holding the pointer (the projects row while it is dragged) receives every move: look at
      // what is actually under the pointer instead, so the cursor keeps its look over the posters
      const target = e.target as Element;
      setTarget(target.hasPointerCapture?.(e.pointerId) ? document.elementFromPoint(e.clientX, e.clientY) : target);
      kick();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      pressed = true;
      root.dataset.pressed = "true";
      const rp = ripples[rippleIndex++ % RIPPLES];
      const at = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      rp.animate(
        [
          { transform: `${at} scale(0.25)`, opacity: 0.95 },
          { transform: `${at} scale(1)`, opacity: 0 },
        ],
        { duration: 620, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
      kick();
    };
    const onUp = () => {
      pressed = false;
      delete root.dataset.pressed;
      kick();
    };
    const onWheel = (e: WheelEvent) => {
      wheel = Math.max(-1600, Math.min(1600, wheel + e.deltaY));
      kick();
    };
    const onLeave = () => {
      root.dataset.hidden = "true";
    };
    const onEnter = () => {
      if (seen && hit.mode !== "text") delete root.dataset.hidden;
    };
    // content moves under a still pointer while scrolling (wheel, Lenis, keyboard): re-read what is underneath
    let scrollQueued = false;
    const reread = () => {
      scrollQueued = false;
      if (!seen) return;
      lastTarget = null;
      setTarget(document.elementFromPoint(mouse.x, mouse.y));
      if (hit.el) trackUntil = performance.now() + 300;
      kick();
    };
    const onScroll = () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(reread);
    };
    recheck.current = reread;
    const themeWatch = new MutationObserver(() => {
      const next = themeOf();
      if (next === theme) return;
      theme = next;
      root.dataset.theme = next;
      reread();
    });
    themeWatch.observe(html, { attributes: true, attributeFilter: ["data-opening", "data-gate"] });

    html.classList.add("cursor-on");
    root.dataset.hidden = "true";
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    // a resize moves things under a still pointer too (and re-measures the wrapped element)
    window.addEventListener("resize", onScroll, { passive: true });
    html.addEventListener("pointerleave", onLeave);
    html.addEventListener("pointerenter", onEnter);
    return () => {
      cancelAnimationFrame(raf);
      html.classList.remove("cursor-on");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onScroll);
      html.removeEventListener("pointerleave", onLeave);
      html.removeEventListener("pointerenter", onEnter);
      ripples.forEach((rp) => rp.getAnimations().forEach((a) => a.cancel()));
      themeWatch.disconnect();
      recheck.current = () => {};
    };
  }, [enabled]);

  // a route change swaps the content under the pointer
  useEffect(() => {
    const t = window.setTimeout(() => recheck.current(), 120);
    return () => window.clearTimeout(t);
  }, [pathname]);

  if (!enabled) return null;
  return (
    <div ref={rootRef} aria-hidden="true" className="cursor-root" data-mode="default" data-theme="intro" data-testid="custom-cursor">
      <div className="cursor-aura" />
      {Array.from({ length: TRAIL }, (_, i) => (
        <div key={i} className="cursor-trail" data-testid="cursor-trail" />
      ))}
      {Array.from({ length: RIPPLES }, (_, i) => (
        <div key={i} className="cursor-ripple" />
      ))}
      <div className="cursor-ring" data-testid="cursor-ring">
        <span className="cursor-label" />
        <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5Z" />
        </svg>
      </div>
      <div className="cursor-dot" data-testid="cursor-dot">
        <svg className="cursor-dot-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5Z" />
        </svg>
      </div>
    </div>
  );
}
