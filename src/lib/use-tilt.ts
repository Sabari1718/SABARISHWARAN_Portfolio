"use client";

import { useCallback, useRef, type PointerEvent } from "react";
import { useFinePointer, usePrefersReducedMotion } from "./use-reduced-motion";

/**
 * Pointer handlers for cards: write --mx / --my (where the pointer is, in %, for a spotlight or a lit border)
 * and --rx / --ry (a small 3D tilt, in deg) on the element. CSS does the rest (no re-render).
 * Mouse / trackpad only; the tilt is skipped with reduced motion.
 * Put the tilt on an element that has no other transform animation (e.g. inside the Framer reveal wrapper).
 */
export function useTilt<T extends HTMLElement>(maxX = 5, maxY = 7) {
  const frame = useRef(0);
  const fine = useFinePointer();
  const reduce = usePrefersReducedMotion();

  const onPointerMove = useCallback(
    (e: PointerEvent<T>) => {
      if (e.pointerType !== "mouse") return;
      const el = e.currentTarget;
      const { clientX, clientY } = e;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (clientX - r.left) / r.width;
        const y = (clientY - r.top) / r.height;
        el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        if (!reduce) {
          el.style.setProperty("--ry", `${((x - 0.5) * maxY).toFixed(2)}deg`);
          el.style.setProperty("--rx", `${((0.5 - y) * maxX).toFixed(2)}deg`);
        }
      });
    },
    [reduce, maxX, maxY],
  );

  const onPointerLeave = useCallback((e: PointerEvent<T>) => {
    cancelAnimationFrame(frame.current);
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  }, []);

  return fine ? { onPointerMove, onPointerLeave } : {};
}

/**
 * One pointermove handler for a whole list of cards: writes --mx / --my (in px) on the hovered card (the closest
 * `selector`), for a light that follows the pointer. Mouse / trackpad only; no re-render.
 */
export function spotlightMove(selector: string) {
  return (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = (e.target as Element).closest<HTMLElement>(selector);
    if (!el || !e.currentTarget.contains(el)) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${Math.round(e.clientX - r.left)}px`);
    el.style.setProperty("--my", `${Math.round(e.clientY - r.top)}px`);
  };
}
