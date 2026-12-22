"use client";

import { motion } from "framer-motion";
import type { SkillCategoryContent as Category } from "@/lib/content/types";
import { cn } from "@/lib/utils";

interface SkillCategoryProps {
  category: Category;
  index: number;
  selected: boolean;
  onSelect: () => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
}

/** A category tab: number, title and count. The selected tab gets the sliding red bar and a wine glow. */
export function SkillCategory({ category, index, selected, onSelect, buttonRef }: SkillCategoryProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      role="tab"
      id={`skill-tab-${category.id}`}
      aria-selected={selected}
      aria-controls="skill-panel"
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      data-testid="skill-category"
      className={cn(
        "group relative flex shrink-0 items-center gap-3 rounded-md px-4 text-left transition-colors duration-300 max-lg:h-12 lg:w-full lg:py-3.5",
        selected ? "text-white" : "text-muted hover:bg-white/[0.04] hover:text-white",
      )}
    >
      {selected ? (
        <motion.span
          layoutId="skill-category-active"
          aria-hidden="true"
          className="absolute inset-0 rounded-md bg-[linear-gradient(90deg,rgba(var(--brand-rgb),0.323),rgba(var(--brand-rgb),0.075))] ring-1 ring-accent/35 ring-inset"
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
        >
          <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-accent shadow-[0_0_12px_rgba(var(--brand-rgb),0.95)] max-lg:inset-x-3 max-lg:top-auto max-lg:bottom-0 max-lg:h-[3px] max-lg:w-auto" />
        </motion.span>
      ) : null}
      <span className={cn("relative text-[0.7rem] font-bold tabular-nums", selected ? "text-accent-2" : "text-subtle")}>{String(index + 1).padStart(2, "0")}</span>
      <span className="relative text-sm font-bold whitespace-nowrap lg:text-[0.98rem]">{category.title}</span>
      <span className="relative ml-auto hidden text-xs font-semibold text-subtle tabular-nums lg:inline">{category.skills.length}</span>
    </button>
  );
}
