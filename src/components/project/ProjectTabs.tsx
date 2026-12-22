"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface TabItem {
  id: string;
  label: string;
}

/** Sticky in-page navigation for a project page, with an active indicator. */
export function ProjectTabs({ items }: { items: TabItem[] }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((el): el is HTMLElement => Boolean(el));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) setActive(visible[0].target.id);
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  return (
    // .project-tabs: sits flush under the fixed header and slides up with it when the header hides (globals.css)
    <nav aria-label="Project sections" data-testid="project-tabs" className="project-tabs sticky z-30 border-b border-white/[0.06] bg-ink/90 backdrop-blur-xl">
      <ul className="no-scrollbar gutter flex gap-1 overflow-x-auto">
        {items.map((item) => {
          const isActive = active === item.id;
          return (
            <li key={item.id} className="shrink-0">
              <a
                href={`#${item.id}`}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "relative block px-3.5 py-4 text-[0.74rem] font-extrabold tracking-[0.18em] uppercase transition-colors sm:px-4 sm:text-[0.8rem]",
                  isActive ? "text-white" : "text-muted hover:text-white",
                )}
              >
                {item.label}
                {isActive ? (
                  <motion.span
                    layoutId="project-tab"
                    className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-accent shadow-[0_0_14px_rgba(var(--brand-rgb),0.8)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
