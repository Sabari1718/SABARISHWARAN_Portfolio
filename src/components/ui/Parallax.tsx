"use client";

import { useRef, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

/**
 * Fills its (positioned) parent and drifts the content vertically as the block scrolls through the viewport
 * (transform only). The content is scaled up just enough that its edges never show. Off with reduced motion.
 */
export function Parallax({ children, className, distance = 0.05 }: { children: ReactNode; className?: string; distance?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${-distance * 100}%`, `${distance * 100}%`]);
  return (
    <div ref={ref} className={cn("absolute inset-0 overflow-hidden", className)}>
      <motion.div style={reduce ? undefined : { y, scale: 1 + distance * 2.2 }} className="absolute inset-0">
        {children}
      </motion.div>
    </div>
  );
}
