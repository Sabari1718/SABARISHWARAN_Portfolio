"use client";

import Link from "next/link";
import { useContext, useRef, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { PosterArt } from "./PosterArt";
import { colorStyle, SegmentedText } from "@/components/ui/SegmentedText";
import { ContentContextOptional } from "@/lib/content/context";
import type { ProjectView as Project } from "@/lib/content/types";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

const ease = [0.22, 1, 0.36, 1] as const;

interface ProjectPosterProps {
  project: Project;
  index: number;
  /** This poster was chosen and is expanding into its project page. */
  focused: boolean;
  /** The visitor just came back from this project's page. */
  returning: boolean;
  onOpen: (slug: string, el: HTMLElement) => void;
}

const isModified = (e: MouseEvent) => e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

/**
 * One numbered SABARI ORIGINAL: a large outlined number with the 2:3 poster overlapping it.
 * The poster is a real link to /projects/<slug> (new tab / middle click / no-JS all work).
 *   Hover (mouse): soft 3D tilt toward the pointer, lift + art zoom, light in the project's own accent colour
 *   around the card and along its border, the number
 *   slides, and a preview (title, summary, stack, "View Project") rises from the bottom.
 *   Touch: no hover dependency; the poster shows its title and a tap opens the project.
 *   Click: handed to onOpen, which plays the focus + full-screen transition.
 */
export function ProjectPoster({ project, index, focused, returning, onOpen }: ProjectPosterProps) {
  const number = String(index + 1).padStart(2, "0");
  const look = project.appearance;
  // the poster's small words (admin → Site text); the admin's poster preview has no site content, so the originals
  const text = useContext(ContentContextOptional)?.text;
  const title = <SegmentedText segments={project.titleSegments} fallback={project.title} />;
  const reduce = usePrefersReducedMotion();
  const tiltRef = useRef<HTMLDivElement>(null);
  const rect = useRef<DOMRect | null>(null);
  const frame = useRef(0);

  const onEnter = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") rect.current = e.currentTarget.getBoundingClientRect();
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = tiltRef.current;
    if (reduce || e.pointerType !== "mouse" || !el) return;
    const r = (rect.current ??= el.getBoundingClientRect());
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--ry", `${((x - 0.5) * 11).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${((0.5 - y) * 9).toFixed(2)}deg`);
      el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      el.dataset.tilting = "true";
    });
  };
  const onLeave = () => {
    const el = tiltRef.current;
    cancelAnimationFrame(frame.current);
    rect.current = null;
    if (!el) return;
    for (const p of ["--rx", "--ry", "--mx", "--my"]) el.style.removeProperty(p);
    delete el.dataset.tilting;
  };

  return (
    // The <li> is the scroll-snap target and must never be transformed (Chrome snaps to the transformed
    // box and does not re-snap afterwards), so the entrance slide and the tilt live on inner wrappers.
    <li
      className="poster-item relative flex shrink-0 snap-start"
      data-focus={focused ? "true" : undefined}
      data-returning={returning ? "true" : undefined}
      data-testid="poster-item"
    >
      <motion.div
        className="flex items-end"
        variants={{
          hidden: { opacity: 0, x: 60 },
          show: { opacity: 1, x: 0, transition: { duration: 0.9, ease } },
        }}
      >
        <span aria-hidden="true" className="poster-number relative z-0 -mr-[0.14em] text-[calc(var(--poster-w)*0.88)] select-none">
          {number}
        </span>

        <div
          ref={tiltRef}
          className="poster-tilt group relative z-10 w-[var(--poster-w)] shrink-0"
          style={{ "--poster-accent": project.theme.accent } as CSSProperties}
          onPointerEnter={onEnter}
          onPointerMove={onMove}
          onPointerLeave={onLeave}
        >
          <span aria-hidden="true" className="poster-glow" />
          <Link
            href={`/projects/${project.slug}`}
            onClick={(e) => {
              if (isModified(e)) return;
              e.preventDefault();
              onOpen(project.slug, e.currentTarget);
            }}
            aria-label={`${project.title}, ${project.category}. View project`}
            data-testid="project-poster"
            data-slug={project.slug}
            data-cursor="view"
            data-cursor-label={text?.["poster.cursor"] ?? "View"}
            className="poster-card relative block aspect-[2/3] w-full overflow-hidden rounded-md bg-card text-left outline-none"
          >
            <PosterArt project={project} />
            <span aria-hidden="true" className="poster-sheen" />

            {/* poster typography */}
            <span className="absolute top-3 left-3 flex items-center gap-1.5 text-[0.6rem] font-extrabold tracking-[0.22em] text-white/80 uppercase">
              <span className="font-display text-[1.15rem] leading-none tracking-normal text-accent-2">S</span>
              {text?.["poster.original"] ?? "Original"}
            </span>
            {look?.badgeText ? (
              <span
                className="absolute top-3 right-3 rounded-[3px] bg-accent px-1.5 py-0.5 text-[0.56rem] font-extrabold tracking-[0.14em] text-white uppercase shadow-lg"
                style={colorStyle(look.badgeColor, "backgroundColor")}
              >
                {look.badgeText}
              </span>
            ) : null}
            <span className="poster-caption absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
              <span className="font-display block text-[clamp(1.55rem,5.4vw,2.2rem)] leading-[0.92] tracking-[0.02em] text-white">{title}</span>
              <span className="mt-1.5 block text-[0.62rem] font-extrabold tracking-[0.16em] text-accent-2 uppercase" style={colorStyle(look?.categoryColor)}>
                {project.category}
              </span>
            </span>

            {/* hover / keyboard-focus preview (mouse devices only; touch shows the caption above) */}
            <span aria-hidden="true" className="poster-preview absolute inset-x-0 bottom-0 flex flex-col rounded-b-md bg-gradient-to-t from-black via-black/90 to-transparent p-3.5 pt-14 sm:p-4 sm:pt-16">
              <span className="pp-1 font-display block text-[1.65rem] leading-[0.92] tracking-[0.02em] text-white">{title}</span>
              <span className="pp-2 mt-1.5 line-clamp-2 text-[0.76rem] leading-snug text-muted">{project.summary}</span>
              <span className="pp-3 mt-2.5 flex flex-wrap gap-1">
                {project.stack.slice(0, 3).map((t) => (
                  <span key={t} className="rounded-[3px] bg-white/[0.1] px-1.5 py-0.5 text-[0.6rem] font-bold tracking-[0.04em] text-white/85 ring-1 ring-white/10 ring-inset">
                    {t}
                  </span>
                ))}
              </span>
              <span className="pp-4 mt-3 inline-flex h-9 w-fit items-center gap-1.5 rounded-[4px] bg-white px-3 text-[0.7rem] font-extrabold tracking-[0.1em] text-ink uppercase">
                {text?.["poster.view"] ?? "View Project"}
                <ArrowRight className="size-3.5" />
              </span>
            </span>

            {/* frame */}
            <span
              aria-hidden="true"
              className="poster-frame pointer-events-none absolute inset-0 rounded-md ring-1 ring-white/10 ring-inset"
              style={look?.borderColor ? { boxShadow: `inset 0 0 0 1px ${look.borderColor}` } : undefined}
            />
          </Link>
        </div>
      </motion.div>
    </li>
  );
}
