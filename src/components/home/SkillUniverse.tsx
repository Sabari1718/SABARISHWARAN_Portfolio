"use client";

import { Children, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SkillCategory } from "./skills/SkillCategory";
import { SkillCard } from "./skills/SkillCard";
import { SectionHeader } from "@/components/ui/CineTitle";
import { useContent } from "@/lib/content/context";
import { accentWords } from "@/lib/content/text";
import type { SkillCategoryContent } from "@/lib/content/types";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** Deterministic star field for the "universe" backdrop. */
const stars = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 91.17 + n * 37.71) * 24634.6345) % 1 + 1) % 1;
  return { x: +(r(1) * 100).toFixed(2), y: +(r(2) * 100).toFixed(2), s: +(0.8 + r(3) * 1.8).toFixed(2), o: +(0.15 + r(4) * 0.5).toFixed(2) };
});

function PanelHeader({ category, index, total, live = false }: { category: SkillCategoryContent; index: number; total: number; live?: boolean }) {
  return (
    <div className="flex min-h-[7.5rem] flex-col justify-end sm:min-h-[6.5rem]">
      <p className="text-[0.7rem] font-extrabold tracking-[0.26em] text-accent-2 uppercase">
        {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")} · {category.skills.length} technologies
      </p>
      <h3 className="font-display mt-1.5 text-[clamp(2.2rem,5vw,3.4rem)] leading-[0.92] tracking-[0.02em] text-white uppercase" data-testid={live ? "skill-panel-title" : undefined}>
        {category.title}
      </h3>
      <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted sm:text-base">{category.tagline}</p>
    </div>
  );
}

function SkillGrid({ children }: { children: ReactNode }) {
  return <ul className="mt-6 grid grid-cols-2 content-start gap-3 sm:grid-cols-3 sm:gap-4">{children}</ul>;
}

/**
 * SKILLS — "MY SKILL UNIVERSE": categories on the left (a horizontal strip on phones), animated
 * technology cards on the right. No percentages or proficiency bars; each card cites real usage.
 * An invisible sizer keeps the panel at the tallest category's height, so switching never shifts the page.
 * The section goes on with its children: Technical Skills, then What I Bring (see the home page).
 */
export function SkillUniverse({ children }: { children?: ReactNode }) {
  const { skills, sections } = useContent();
  const skillUniverse = skills.universe;
  const copy = sections.skills ?? { eyebrow: "", title: "Skills", accent: "", subtitle: "", description: "" };
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const category = skillUniverse[active];
  // what follows the universe inside this section (Technical Skills, What I Bring), when any of it is shown
  const hasMore = Children.toArray(children).length > 0;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // count from the focused tab (it can differ from the selected one, e.g. after a programmatic focus)
    const focused = tabRefs.current.findIndex((t) => t === document.activeElement);
    const from = focused >= 0 ? focused : active;
    let next = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (from + 1) % skillUniverse.length;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (from - 1 + skillUniverse.length) % skillUniverse.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = skillUniverse.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setActive(next);
    const tab = tabRefs.current[next];
    tab?.focus();
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  if (!category) {
    // no Skill Universe categories published: the section still carries whatever comes after them (Technical Skills)
    return hasMore ? (
      <section id="skills" aria-label={copy.title} data-testid="skills" className="relative isolate overflow-hidden pb-8">
        {children}
      </section>
    ) : null;
  }

  return (
    <section id="skills" aria-labelledby="skills-heading" data-testid="skills" className={cn("relative isolate overflow-hidden pt-10 sm:pt-14", hasMore ? "pb-0" : "pb-10 sm:pb-14")}>
      {/* universe backdrop: nebula, stars, slow orbit rings */}
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(50%_45%_at_78%_45%,rgba(var(--brand-rgb),0.209),transparent_70%),radial-gradient(40%_35%_at_10%_90%,rgba(var(--brand-rgb),0.128),transparent_70%)]" />
        {stars.map((s, i) => (
          <span key={i} className="absolute rounded-full bg-white" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, opacity: s.o }} />
        ))}
        <div className="absolute top-1/2 left-[72%] aspect-square w-[min(70rem,140vw)] -translate-x-1/2 -translate-y-1/2">
          <div className="animate-[spin_160s_linear_infinite] absolute inset-0 rounded-full border border-white/[0.05]">
            <span className="absolute top-[14%] left-[14%] size-2 rounded-full bg-accent-2 shadow-[0_0_14px_rgba(var(--brand-rgb),0.9)]" />
          </div>
          <div className="animate-[spin_110s_linear_infinite_reverse] absolute inset-[16%] rounded-full border border-white/[0.06]">
            <span className="absolute right-[6%] bottom-[22%] size-1.5 rounded-full bg-white/70" />
          </div>
          <div className="absolute inset-[32%] rounded-full border border-accent/15" />
        </div>
      </div>

      <div className="gutter">
        <SectionHeader
          id="skills-heading"
          eyebrow={copy.eyebrow}
          title={copy.title}
          accent={accentWords(copy.accent)}
          className="[&_h2]:uppercase"
          description={copy.description}
        />

        <div className="mt-10 grid gap-6 lg:mt-14 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
          {/* categories */}
          <div
            role="tablist"
            aria-label="Skill categories"
            aria-orientation="vertical"
            onKeyDown={onKeyDown}
            className="no-scrollbar -mx-[clamp(1rem,4vw,3.5rem)] flex gap-1 overflow-x-auto px-[clamp(1rem,4vw,3.5rem)] pb-1 lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:rounded-xl lg:bg-ink-2/70 lg:p-2 lg:ring-1 lg:ring-white/[0.06] lg:backdrop-blur-sm"
          >
            {skillUniverse.map((c, i) => (
              <SkillCategory
                key={c.id}
                category={c}
                index={i}
                selected={i === active}
                onSelect={() => setActive(i)}
                buttonRef={(el) => {
                  tabRefs.current[i] = el;
                }}
              />
            ))}
          </div>

          {/* selected category, stacked in one grid cell with an invisible copy of every category:
              the cell is always as tall as the tallest category, so switching never moves the page */}
          <div className="grid min-w-0">
            {skillUniverse.map((c, i) => (
              <div key={c.id} aria-hidden="true" inert className="invisible col-start-1 row-start-1 min-w-0">
                <PanelHeader category={c} index={i} total={skillUniverse.length} />
                <SkillGrid>
                  {c.items.map((s, j) => (
                    <SkillCard key={s.name} name={s.name} label={s.label} index={j} ghost />
                  ))}
                </SkillGrid>
              </div>
            ))}
            <div id="skill-panel" role="tabpanel" aria-labelledby={`skill-tab-${category.id}`} data-testid="skill-panel" className="col-start-1 row-start-1 min-w-0">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={category.id} initial="hidden" animate="show" exit="exit" variants={{ show: { transition: { staggerChildren: 0.05 } } }}>
                  <motion.div
                    variants={{
                      hidden: { opacity: 0, x: 24 },
                      show: { opacity: 1, x: 0, transition: { duration: 0.5, ease } },
                      exit: { opacity: 0, x: -16, transition: { duration: 0.2 } },
                    }}
                  >
                    <PanelHeader category={category} index={active} total={skillUniverse.length} live />
                  </motion.div>
                  <SkillGrid>
                    {category.items.map((s, i) => (
                      <SkillCard key={s.name} name={s.name} label={s.label} index={i} />
                    ))}
                  </SkillGrid>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
      {/* Technical Skills (server-rendered by SkillsSection) belongs to this same section */}
      {children}
    </section>
  );
}
