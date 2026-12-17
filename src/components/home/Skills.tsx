"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Database, Layers, Monitor, Server, Smartphone, Wrench, type LucideIcon } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { skillGroups } from "@/data/skills";
import { cn, monogram } from "@/lib/utils";

const groupStyle: Record<string, { icon: LucideIcon; from: string; to: string }> = {
  mobile: { icon: Smartphone, from: "#259EFF", to: "#1768D1" },
  frontend: { icon: Monitor, from: "#1F8BEA", to: "#14539F" },
  backend: { icon: Server, from: "#1B76C9", to: "#103F7A" },
  database: { icon: Database, from: "#2A6FB8", to: "#12345F" },
  tools: { icon: Wrench, from: "#3A6A9E", to: "#172E4D" },
};

type Filter = "all" | (typeof skillGroups)[number]["id"];

export function Skills() {
  const [filter, setFilter] = useState<Filter>("all");
  const tabs: { id: Filter; label: string; icon: LucideIcon }[] = [
    { id: "all", label: "All", icon: Layers },
    ...skillGroups.map((g) => ({ id: g.id, label: g.title, icon: groupStyle[g.id].icon })),
  ];

  const visible = skillGroups
    .filter((g) => filter === "all" || g.id === filter)
    .flatMap((g) => g.skills.map((s) => ({ name: s, group: g })));

  const activeGroup = skillGroups.find((g) => g.id === filter);

  return (
    <section id="skills" aria-labelledby="skills-heading" className="section-fade gutter relative py-24 sm:py-28">
      
      <SectionHeading
        id="skills-heading"
        eyebrow="The toolkit"
        title="Skills & technologies"
        description="The languages, frameworks and tools I use to take products from first screen to production."
      />

      <Reveal delay={0.05} className="mt-10">
        <div
          role="tablist"
          aria-label="Skill categories"
          className="no-scrollbar -mx-[clamp(1rem,4vw,3.5rem)] flex gap-2 overflow-x-auto px-[clamp(1rem,4vw,3.5rem)] pb-1"
        >
          {tabs.map((tab) => {
            const selected = filter === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="skills-panel"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "relative inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors duration-200",
                  selected ? "text-ink" : "bg-white/[0.05] text-muted ring-1 ring-white/10 ring-inset hover:text-white",
                )}
              >
                {selected ? (
                  <motion.span
                    layoutId="skill-tab"
                    className="absolute inset-0 rounded-full bg-white"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                ) : null}
                <Icon className="relative size-4" aria-hidden="true" />
                <span className="relative">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </Reveal>

      <div id="skills-panel" role="tabpanel" aria-label={activeGroup ? activeGroup.title : "All skills"} className="mt-8">
        <p className="mb-5 min-h-6 text-sm text-muted">
          {activeGroup ? activeGroup.description : `${visible.length} technologies across ${skillGroups.length} categories.`}
        </p>
        <motion.ul layout className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map(({ name, group }, i) => {
              const style = groupStyle[group.id];
              return (
                <motion.li
                  layout
                  key={`${group.id}-${name}`}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.35, delay: Math.min(i * 0.015, 0.25), ease: [0.22, 1, 0.36, 1] }}
                  className="group relative flex items-center gap-3 overflow-hidden rounded-xl bg-card p-3 ring-1 ring-white/[0.07] transition-[transform,box-shadow,background-color] duration-300 ring-inset hover:-translate-y-1 hover:bg-card hover:shadow-[0_18px_40px_-24px_rgba(37,158,255,0.6)] sm:p-4"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold text-white shadow-inner sm:size-11"
                    style={{ background: `linear-gradient(140deg, ${style.from}, ${style.to})` }}
                  >
                    {monogram(name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[0.95rem] font-bold text-white">{name}</span>
                    <span className="block truncate text-xs text-muted">{group.title}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100"
                    style={{ background: `linear-gradient(90deg, ${style.from}, transparent)` }}
                  />
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      </div>
    </section>
  );
}
