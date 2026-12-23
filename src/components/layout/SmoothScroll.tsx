"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { registerLenis, scrollToSection } from "@/lib/smooth-scroll";
import { PERF_ATTR } from "@/lib/perf-tier";

/** sessionStorage: this visit scrolls natively because Lenis was measured too slow on this device. */
const NATIVE_SCROLL_KEY = "sabari-native-scroll";

/**
 * Lenis smooth scrolling for wheel/trackpad input. Touch keeps native scrolling (Lenis default),
 * and Lenis is never created when the user prefers reduced motion or on the lighter performance tier. Nested scrollers (drawer,
 * palette, carousels) scroll natively.
 */
export function SmoothScroll() {
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const html = document.documentElement;
    // Lighter tier (src/lib/perf-tier.ts): Lenis drives every scroll frame from the main thread, which on a slow
    // device competes with the page's own animation; the browser's native (compositor-threaded, OS-smoothed)
    // scrolling stays fluid there.
    // A device whose Lenis scrolling is measured below ~42 fps (median frame of a smooth-scroll run) also switches
    // to native scrolling for the rest of the visit; its other effects keep their full quality.
    const nativeChosen = () => {
      try {
        return sessionStorage.getItem(NATIVE_SCROLL_KEY) === "1";
      } catch {
        return false;
      }
    };
    const lite = () => html.getAttribute(PERF_ATTR) === "lite" || nativeChosen();
    let lenis: Lenis | null = null;
    let frames: number[] = [];
    let last = 0;

    const onLenisScroll = () => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      if (dt > 120) return; // a new gesture, not a frame
      frames.push(dt);
      if (frames.length < 60) return;
      const median = [...frames].sort((a, b) => a - b)[frames.length >> 1];
      frames = [];
      if (median <= 24) return;
      try {
        sessionStorage.setItem(NATIVE_SCROLL_KEY, "1");
      } catch {}
      // hand over where it stands: Lenis stops at the current position and the browser carries on from there.
      // After this frame: Lenis emits from inside its own frame callback, which schedules the next frame after this
      // listener returns; destroying it a microtask later cancels that frame instead of the one already running.
      queueMicrotask(stop);
    };

    const start = () => {
      if (lenis || mq.matches || lite()) return;
      lenis = new Lenis({ autoRaf: true, lerp: 0.09, allowNestedScroll: true, stopInertiaOnNavigate: true });
      lenis.on("scroll", onLenisScroll);
      registerLenis(lenis);
    };
    const stop = () => {
      registerLenis(null);
      lenis?.destroy();
      lenis = null;
    };
    const onChange = () => (mq.matches ? stop() : start());

    start();
    mq.addEventListener("change", onChange);
    // the frame-rate check can move this device to the lighter tier after load
    const tier = new MutationObserver(() => (lite() ? stop() : start()));
    tier.observe(html, { attributes: true, attributeFilter: [PERF_ATTR] });
    return () => {
      mq.removeEventListener("change", onChange);
      tier.disconnect();
      stop();
    };
  }, []);

  // A direct link or a refresh on /#section: the browser jumps (or restores the old scroll position) while the
  // page is still settling: fonts, images, and the route fade-in (src/app/(site)/template.tsx lifts the page
  // 14px over 0.55s). Once that is over, line the section up again under the fixed navbar (scroll-margin-top).
  useEffect(() => {
    if (window.location.pathname !== "/") return;
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id || !/^[a-z][\w-]*$/i.test(id) || !document.querySelector(`section#${id}`)) return;
    let cancelled = false;
    const align = () => {
      // only if the visitor has not scrolled away in the meantime
      if (cancelled || window.location.hash.slice(1) !== id) return;
      const el = document.getElementById(id);
      if (!el || Math.abs(el.getBoundingClientRect().top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)) > window.innerHeight * 0.5) return;
      scrollToSection(id, { immediate: true });
    };
    const FADE_IN_MS = 650;
    const timers: number[] = [];
    const settle = () => timers.push(window.setTimeout(() => requestAnimationFrame(align), FADE_IN_MS));
    document.fonts.ready.then(settle);
    timers.push(window.setTimeout(align, 1500));
    window.addEventListener("load", settle, { once: true });
    const stopOnInput = () => (cancelled = true);
    window.addEventListener("wheel", stopOnInput, { once: true, passive: true });
    window.addEventListener("touchstart", stopOnInput, { once: true, passive: true });
    window.addEventListener("keydown", stopOnInput, { once: true });
    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("load", settle);
      window.removeEventListener("wheel", stopOnInput);
      window.removeEventListener("touchstart", stopOnInput);
      window.removeEventListener("keydown", stopOnInput);
    };
  }, []);

  return null;
}
