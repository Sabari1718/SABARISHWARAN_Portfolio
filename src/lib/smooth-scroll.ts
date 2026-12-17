"use client";

import type Lenis from "lenis";

/*
 * One place for programmatic scrolling and scroll locking, shared by the navbar, command palette,
 * profile gate, project details and hero. Uses Lenis when it is running (desktop, motion allowed);
 * falls back to native scrolling otherwise.
 */

let lenis: Lenis | null = null;
let locks = 0;

export function registerLenis(instance: Lenis | null) {
  lenis = instance;
  if (instance && locks > 0) instance.stop();
}

const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Lock page scrolling (overlays: gate, drawer, palette, image viewer). Calls are counted. */
export function lockScroll() {
  locks += 1;
  if (locks === 1) {
    document.documentElement.setAttribute("data-scroll-lock", "");
    lenis?.stop();
  }
}

export function unlockScroll() {
  if (locks === 0) return;
  locks -= 1;
  if (locks === 0) {
    document.documentElement.removeAttribute("data-scroll-lock");
    lenis?.start();
  }
}

let inertCount = 0;

/**
 * Full-screen stages (series opening, profile screen) make the site behind them inert. Counted, because
 * the two hand over to each other: PLAY opens the profile screen before the opening is removed.
 */
export function inertShell() {
  inertCount += 1;
  if (inertCount === 1) document.getElementById("site-shell")?.setAttribute("inert", "");
}

export function releaseShell() {
  if (inertCount === 0) return;
  inertCount -= 1;
  if (inertCount === 0) document.getElementById("site-shell")?.removeAttribute("inert");
}

/** Document Y of an element, minus its CSS scroll-margin-top (clears the fixed navbar). */
function targetTop(el: HTMLElement) {
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return Math.max(0, el.getBoundingClientRect().top + window.scrollY - margin);
}

function scrollToY(top: number, immediate: boolean) {
  const instant = immediate || prefersReduced();
  if (lenis) {
    // Lenis clamps to its cached scroll limit, which lags a route change (e.g. a short project page
    // → the long home page) until its ResizeObserver fires: re-measure first.
    lenis.resize();
    lenis.scrollTo(top, { immediate: instant, force: true, duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4) });
  } else {
    window.scrollTo({ top, behavior: instant ? "instant" : "smooth" });
  }
}

/** Scroll to a home-page section by id ("home" = top). Returns false if the section is not on this page. */
export function scrollToSection(id: string, { immediate = false }: { immediate?: boolean } = {}) {
  if (id === "home") {
    scrollToY(0, immediate);
    return true;
  }
  const el = document.getElementById(id);
  if (!el) return false;
  scrollToY(targetTop(el), immediate);
  return true;
}

/** Bring an element fully into view if it is not (used when project details expand). */
export function revealElement(el: HTMLElement, { margin = 24 }: { margin?: number } = {}) {
  const r = el.getBoundingClientRect();
  const navH = 72;
  if (r.top >= navH && r.bottom <= window.innerHeight - margin) return;
  const fitsBelowNav = r.height <= window.innerHeight - navH - margin;
  const delta = fitsBelowNav && r.top >= navH ? r.bottom - (window.innerHeight - margin) : r.top - navH - 8;
  scrollToY(window.scrollY + delta, false);
}
