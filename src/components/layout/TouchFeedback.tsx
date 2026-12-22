"use client";

import { useEffect } from "react";
import { spring } from "framer-motion";
import { usePathname } from "next/navigation";

const cards = ".poster-card, .tl-card, .edx-card, .wbx-card, .sk-tile, #skill-panel li, .contact-channels > *, #about article";

/** Decorate a touch without taking pointer capture or delaying the underlying click. */
export function TouchFeedback() {
  const path = usePathname();
  useEffect(() => {
    const query = matchMedia("(max-width: 1024px) and (pointer: coarse) and (prefers-reduced-motion: no-preference)");
    const shell = document.getElementById("site-shell");
    if (!shell || document.documentElement.hasAttribute("data-reduce-motion")) return;

    function attach(root: HTMLElement) {
      // Animate individual scale so existing GSAP/Motion transforms remain intact.
      const bounce = spring({ keyframes: [0.975, 1], stiffness: 470, damping: 23 });
      const rebound = Array.from({ length: 26 }, (_, i) => ({ scale: String(bounce.next(i * 16).value) }));
      const controller = new AbortController();
      const options = { passive: true, signal: controller.signal };
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("touch-enter");
          observer.unobserve(entry.target);
        }
      }, { rootMargin: "0px 0px -6%" });
      root.querySelectorAll("#site-footer > div, .contact-channels > *, #skill-panel li, .edx-media, .project-tabs").forEach(el => observer.observe(el));

      const light = document.createElement("div");
      light.setAttribute("aria-hidden", "true");
      light.style.cssText = "position:fixed;pointer-events:none;inset:0 auto auto 0;z-index:55;overflow:hidden;display:none";
      const spot = document.createElement("div");
      spot.style.cssText = "width:160px;height:160px;background:radial-gradient(circle,rgba(var(--brand-rgb),0.325),transparent 70%)";
      light.append(spot);
      document.body.append(light);

      let press: { id: number; el: HTMLElement; box: DOMRect; tilt: boolean } | undefined;
      function move(event: PointerEvent) {
        if (!press || event.pointerId !== press.id) return;
        const { box, el, tilt } = press;
        const x = event.clientX - box.left;
        const y = event.clientY - box.top;
        spot.style.translate = (x - 80) + "px " + (y - 80) + "px";
        if (tilt) el.style.setProperty("--tilt", (0.5 - y / box.height) + " " + (x / box.width - 0.5) + " 0 2deg");
      }
      function release() {
        if (!press) return;
        const { el } = press;
        press = undefined;
        delete el.dataset.press;
        el.style.removeProperty("--tilt");
        el.animate(rebound, 400);
        light.style.display = "none";
      }
      root.addEventListener("pointerdown", event => {
        release();
        if (!event.isPrimary || event.pointerType !== "touch" || !(event.target instanceof Element)) return;
        const el = event.target.closest<HTMLElement>("button, a, " + cards);
        if (!el) return;
        const box = el.getBoundingClientRect();
        press = { id: event.pointerId, el, box, tilt: el.matches(cards) };
        el.dataset.press = "";
        Object.assign(light.style, {
          display: "block", width: box.width + "px", height: box.height + "px",
          translate: box.left + "px " + box.top + "px", borderRadius: getComputedStyle(el).borderRadius,
        });
        move(event);
        spot.animate([{ scale: "0.25" }, { scale: "1" }], { duration: 260, easing: "ease-out" });
      }, options);
      window.addEventListener("pointermove", move, options);
      for (const name of ["pointerup", "pointercancel", "blur", "scroll"]) window.addEventListener(name, release, options);
      return () => {
        controller.abort();
        observer.disconnect();
        release();
        light.remove();
      };
    }
    let cleanup: (() => void) | undefined;
    const sync = () => {
      cleanup?.();
      cleanup = query.matches ? attach(shell) : undefined;
    };
    sync();
    query.addEventListener("change", sync);
    return () => {
      query.removeEventListener("change", sync);
      cleanup?.();
    };
  }, [path]);
  return null;
}
