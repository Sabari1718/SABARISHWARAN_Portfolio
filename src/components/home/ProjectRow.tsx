"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProjectCard } from "./ProjectCard";
import { Reveal } from "@/components/ui/Reveal";
import type { ProjectView as Project } from "@/lib/content/types";
import { cn } from "@/lib/utils";

/* Card width per breakpoint, shared by the cards and the arrow placement. */
const carouselVars = "[--card-w:min(82vw,22rem)] sm:[--card-w:22rem] lg:[--card-w:24rem] 2xl:[--card-w:26rem]";

interface ProjectCarouselProps {
  projects: Project[];
  label: string;
  priority?: boolean;
  /** Changing this replays the staggered card entrance (e.g. when a filter changes). */
  animationKey?: string;
}

/**
 * Streaming-style horizontal carousel of project posters.
 * Touch: native swipe with scroll-snap. Desktop: arrows fade in on hover at the row edges.
 */
export function ProjectCarousel({ projects, label, priority, animationKey = "all" }: ProjectCarouselProps) {
  const scroller = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
    // The list remounts (fresh element, scrolled to the start) whenever animationKey changes.
  }, [update, animationKey]);

  const scrollBy = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className={cn("group/row relative", carouselVars)}>
      {/* edge fades signal more content */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 z-10 w-[clamp(1rem,4vw,3.5rem)] bg-gradient-to-r from-ink to-transparent transition-opacity duration-300",
          canPrev ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 z-10 w-[clamp(1rem,4vw,3.5rem)] bg-gradient-to-l from-ink to-transparent transition-opacity duration-300",
          canNext ? "opacity-100" : "opacity-0",
        )}
      />

      <ArrowButton dir={-1} visible={canPrev} onClick={() => scrollBy(-1)} label={`Scroll ${label} left`} />
      <ArrowButton dir={1} visible={canNext} onClick={() => scrollBy(1)} label={`Scroll ${label} right`} />

      <motion.ul
        key={animationKey}
        ref={scroller}
        aria-label={label}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        variants={{ show: { transition: { staggerChildren: 0.07 } } }}
        className="no-scrollbar gutter flex snap-x snap-mandatory scroll-px-[clamp(1rem,4vw,3.5rem)] gap-4 overflow-x-auto overscroll-x-contain pt-6 pb-6 sm:gap-6"
      >
        {projects.map((project, i) => (
          <motion.li
            key={project.slug}
            className="flex snap-start"
            variants={{
              hidden: { opacity: 0, x: 36 },
              show: { opacity: 1, x: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } },
            }}
          >
            <ProjectCard project={project} priority={priority && i < 3} />
          </motion.li>
        ))}
      </motion.ul>
    </div>
  );
}

function ArrowButton({ dir, visible, onClick, label }: { dir: 1 | -1; visible: boolean; onClick: () => void; label: string }) {
  const Icon = dir === 1 ? ChevronRight : ChevronLeft;
  // Vertically centred on the posters (1.5rem top padding + half a 16:10 poster).
  const style: CSSProperties = { top: "calc(1.5rem + var(--card-w) * 0.3125)" };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!visible}
      aria-label={label}
      style={style}
      className={cn(
        "absolute z-20 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-ink/80 text-white ring-1 ring-white/15 backdrop-blur-md transition-[opacity,background-color,box-shadow,transform] duration-300 ring-inset md:inline-flex",
        "hover:bg-white hover:text-ink hover:ring-white active:scale-90",
        dir === 1 ? "right-[clamp(0.5rem,2vw,1.75rem)]" : "left-[clamp(0.5rem,2vw,1.75rem)]",
        visible ? "opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  );
}

interface ProjectRowProps {
  id: string;
  title: string;
  description?: string;
  projects: Project[];
  size?: "lg" | "md";
  priority?: boolean;
  /** Small label above the title; turns the row title into the section heading (h2). */
  eyebrow?: string;
}

/** A titled carousel row (used for "More projects" on detail pages). */
export function ProjectRow({ id, title, description, projects, priority, eyebrow }: ProjectRowProps) {
  const headingId = `${id}-title`;
  const Heading = eyebrow ? "h2" : "h3";

  return (
    <section aria-labelledby={headingId} className="relative">
      <Reveal className="gutter mb-1">
        {eyebrow ? <p className="mb-1.5 text-[0.7rem] font-bold tracking-[0.22em] text-accent-2 uppercase">{eyebrow}</p> : null}
        <Heading id={headingId} className="font-display text-[2rem] leading-none tracking-[0.015em] text-white uppercase sm:text-[2.4rem]">
          {title}
        </Heading>
        {description ? <p className="mt-1.5 text-sm text-muted">{description}</p> : null}
      </Reveal>
      <ProjectCarousel projects={projects} label={title} priority={priority} />
    </section>
  );
}
