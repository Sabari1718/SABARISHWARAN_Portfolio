"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useSpring, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Role line that fades/slides to the next role every 2.5s.
 * With `active` false (reduced motion, or before the intro ends) it is a static "A | B | C" list.
 */
export function RoleRotator({ roles, active }: { roles: readonly string[]; active: boolean }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => setI((v) => (v + 1) % roles.length), 2500);
    return () => window.clearInterval(t);
  }, [active, roles.length]);

  if (!active) {
    return (
      <p data-testid="role-line" data-static="true" className="text-[1.02rem] font-semibold text-white/90 sm:text-lg">
        {roles.join(" | ")}
      </p>
    );
  }

  return (
    <p data-testid="role-line" className="flex items-center gap-3 text-[1.02rem] font-semibold text-white/90 sm:text-lg">
      <span aria-hidden="true" className="h-[2px] w-6 rounded-full bg-name-accent" />
      <span className="sr-only">{roles.join(", ")}</span>
      <span aria-hidden="true" className="relative inline-grid h-[1.6em] overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.span
            key={i}
            data-role={roles[i]}
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={{ duration: 0.5, ease }}
            className="col-start-1 row-start-1 leading-[1.6em] whitespace-nowrap"
          >
            {roles[i]}
          </motion.span>
        </AnimatePresence>
      </span>
    </p>
  );
}

/** Number that counts up from 0 the first time it scrolls into view. Server HTML (and reduced motion) show the final value. */
export function CountUp({ to, run }: { to: number; run: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const value = useMotionValue(to);
  const rounded = useTransform(value, (v) => Math.round(v));

  useEffect(() => {
    if (!run || !inView) return;
    value.set(0);
    const controls = animate(value, to, { duration: 1.3, ease: "easeOut" });
    return () => {
      controls.stop();
      value.set(to);
    };
  }, [run, inView, to, value]);

  return (
    <motion.span ref={ref} data-countup={to} className="tabular-nums">
      {rounded}
    </motion.span>
  );
}

/** Wrapper that pulls its child toward the cursor and springs back on leave (fine pointers only). */
export function Magnetic({
  enabled,
  children,
  strength = 1,
  className,
}: {
  enabled: boolean;
  children: ReactNode;
  /** 1 ≈ ±10px horizontally, ±7px vertically. */
  strength?: number;
  className?: string;
}) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 18 });
  const y = useSpring(my, { stiffness: 260, damping: 18 });

  const onMove = (e: PointerEvent<HTMLSpanElement>) => {
    if (!enabled) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width - 0.5) * 20 * strength);
    my.set(((e.clientY - r.top) / r.height - 0.5) * 14 * strength);
  };
  const reset = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.span
      data-magnetic
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={enabled ? { x, y } : undefined}
      className={cn("inline-flex", className)}
    >
      {children}
    </motion.span>
  );
}
