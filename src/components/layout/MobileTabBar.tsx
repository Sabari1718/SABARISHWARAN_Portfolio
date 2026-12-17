"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { isSectionLink, navIcon } from "./nav-items";
import type { NavItemContent } from "@/lib/content/types";
import { cn } from "@/lib/utils";

interface MobileTabBarProps {
  /** the navigation items (admin → Navigation); those marked "show in tab bar" appear here */
  items: NavItemContent[];
  active: string | null;
  /** Section suggested for the chosen profile (red dot). */
  focus?: string | null;
  /** Returns the click handler for a section link (smooth scroll on the home page). */
  onNavigate?: (id: string, href?: string) => (e: MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * Bottom tab bar for phones (Home, Projects, Skills, About, Contact): solid black glass, a red bar
 * slides to the active section. 56px targets, safe-area aware.
 */
export function MobileTabBar({ items: all, active, focus = null, onNavigate }: MobileTabBarProps) {
  const items = all.filter((i) => i.showInTabBar).slice(0, 6);
  if (!items.length) return null;
  return (
    <nav
      aria-label="Quick sections"
      data-testid="mobile-tabbar"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.07] bg-ink/90 backdrop-blur-xl md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const isActive = active === item.id;
          const Icon = navIcon(item.icon).icon;
          return (
            <li key={item.key}>
              <Link
                href={isSectionLink(item) ? `/#${item.id}` : item.href}
                onClick={onNavigate?.(item.id, item.href)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "relative flex min-h-14 flex-col items-center justify-center gap-1 text-[0.62rem] font-bold tracking-[0.08em] uppercase transition-colors duration-300",
                  isActive ? "text-white" : "text-subtle",
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId="tabbar-active"
                    aria-hidden="true"
                    data-testid="tabbar-active"
                    className="absolute inset-x-[30%] top-0 h-[3px] rounded-b-full bg-accent shadow-[0_0_12px_rgba(229,9,36,0.9)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                ) : null}
                <span className="relative">
                  <Icon className={cn("size-5 transition-transform duration-300", isActive && "-translate-y-px")} aria-hidden="true" />
                  {focus === item.id ? <span aria-hidden="true" className="absolute -top-0.5 -right-1.5 size-1.5 rounded-full bg-accent-2" /> : null}
                </span>
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
