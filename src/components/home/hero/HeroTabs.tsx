"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
] as const;

/** Prime-style tab strip under the hero; the underline (layoutId) slides to the section in view. */
export function HeroTabs({ children }: { children?: ReactNode }) {
  const [active, setActive] = useState<string>("projects");

  useEffect(() => {
    const els = tabs.map((t) => document.getElementById(t.id)).filter((el): el is HTMLElement => Boolean(el));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) setActive(visible[0].target.id);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="gutter relative flex items-center justify-between gap-4 border-b border-white/[0.07]">
    <nav aria-label="Browse sections" className="min-w-0">
      <ul className="no-scrollbar flex gap-2 overflow-x-auto sm:gap-6">
        {tabs.map((tab) => {
          const isActive = active === tab.id;
          return (
            <li key={tab.id} className="shrink-0">
              <Link
                href={`/#${tab.id}`}
                onClick={() => setActive(tab.id)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "relative flex min-h-11 items-center px-2 py-3 text-[0.95rem] font-bold transition-colors sm:px-1 sm:text-base",
                  isActive ? "text-white" : "text-subtle hover:text-white",
                )}
              >
                {tab.label}
                {isActive ? (
                  <motion.span
                    layoutId="hero-tab"
                    aria-hidden="true"
                    data-testid="hero-tab-indicator"
                    className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-accent shadow-[0_0_12px_rgba(37,158,255,0.7)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
    {children}
    </div>
  );
}
