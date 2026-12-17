"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { SmoothScroll } from "./SmoothScroll";

/**
 * Honour the OS "reduce motion" setting for every Framer Motion animation (or reduce it for everyone when the
 * admin turns on Website Settings → "Reduce motion"), and run Lenis.
 */
export function Providers({ children, reduceMotion = false }: { children: ReactNode; reduceMotion?: boolean }) {
  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      <SmoothScroll />
      {children}
    </MotionConfig>
  );
}
