"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ProjectCarousel } from "./ProjectRow";
import { Reveal } from "@/components/ui/Reveal";
import { getCollectionProjects, projects } from "@/data/projects";
import type { CollectionId } from "@/lib/types";
import { cn } from "@/lib/utils";

type Filter = "all" | Exclude<CollectionId, "featured">;

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "flutter", label: "Flutter Apps" },
  { id: "fullstack", label: "Full-Stack" },
  { id: "published", label: "Published" },
];

/** Featured Projects: one cinematic poster carousel with category tabs (no duplicate rows). */
export function ProjectsSection() {
  const [filter, setFilter] = useState<Filter>("all");
  const visible = filter === "all" ? projects : getCollectionProjects(filter);

  return (
    <section id="projects" aria-labelledby="projects-heading" className="relative pt-8 pb-20 sm:pt-10 sm:pb-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-[radial-gradient(55%_60%_at_15%_0%,rgba(23,104,209,0.13),transparent_70%)]" />

      <Reveal className="gutter flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h2 id="projects-heading" className="font-heading text-[clamp(2rem,5vw,2.9rem)] leading-[1.05] font-extrabold tracking-[-0.035em] text-white">
            Featured Projects
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">Selected applications and digital products I&rsquo;ve built.</p>
        </div>

        <div role="tablist" aria-label="Filter projects" className="no-scrollbar -mx-[clamp(1rem,4vw,3.5rem)] flex shrink-0 overflow-x-auto px-[clamp(1rem,4vw,3.5rem)] md:mx-0 md:px-0">
          {filters.map((f) => {
            const selected = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="projects-panel"
                onClick={() => setFilter(f.id)}
                className={cn(
                  "relative flex h-11 shrink-0 items-center px-3.5 text-sm font-semibold transition-colors duration-300",
                  selected ? "text-white" : "text-subtle hover:text-white",
                )}
              >
                {f.label}
                {selected ? (
                  <motion.span
                    layoutId="project-filter"
                    aria-hidden="true"
                    className="absolute inset-x-3.5 bottom-1 h-[2px] rounded-full bg-accent"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </Reveal>

      <div id="projects-panel" role="tabpanel" aria-labelledby="projects-heading" className="mt-4 sm:mt-6">
        <ProjectCarousel projects={visible} label="Featured projects" animationKey={filter} />
      </div>
    </section>
  );
}
