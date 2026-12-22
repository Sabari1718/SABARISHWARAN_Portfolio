import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProjectArt } from "@/components/ui/ProjectArt";
import { colorStyle, SegmentedText } from "@/components/ui/SegmentedText";
import { statusMeta } from "@/lib/content/project-config";
import type { ProjectView as Project } from "@/lib/content/types";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: Project["status"]; className?: string }) {
  const s = statusMeta(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[0.68rem] font-bold tracking-wide text-white/90 ring-1 ring-white/10 ring-inset",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", s.dot)} aria-hidden="true" />
      {s.label}
    </span>
  );
}

interface ProjectCardProps {
  project: Project;
  /** Kept for API compatibility; every poster uses the same proportions. */
  size?: "lg" | "md";
  priority?: boolean;
}

/**
 * Streaming-style project poster: 16:10 key art with the title set on it, synopsis underneath.
 * Hover (fine pointers): the card lifts, the art zooms, a red hairline frames the poster.
 * Width comes from the carousel's --card-w custom property.
 */
export function ProjectCard({ project, priority }: ProjectCardProps) {
  const status = statusMeta(project.status);
  const look = project.appearance;
  const stack = project.stack.slice(0, 3);

  return (
    <Link
      href={`/projects/${project.slug}`}
      aria-label={`${project.title} — ${project.category}. View details`}
      data-testid="project-card"
      className="group relative flex w-[var(--card-w,22rem)] shrink-0 flex-col outline-none"
    >
      <article className="flex flex-col">
        <div
          className={cn(
            "relative aspect-[16/10] overflow-hidden rounded-[0.9rem] bg-card",
            "shadow-[0_24px_48px_-30px_rgba(0,0,0,0.95)] transition-[transform,box-shadow] duration-500 ease-[var(--ease-cinema)]",
            "group-hover:-translate-y-1.5 group-hover:shadow-[0_34px_60px_-30px_rgba(229,9,36,0.55)]",
          )}
        >
          <ProjectArt project={project} priority={priority} sizes="(max-width: 640px) 82vw, 400px" />

          {/* legibility for the title on the art */}
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
            <p className="flex items-center gap-2 text-[0.66rem] font-bold tracking-[0.16em] text-white/65 uppercase">
              <span className={cn("size-1.5 rounded-full", status.dot)} aria-hidden="true" />
              {status.label}
            </p>
            <h3 className="font-display mt-1.5 text-[1.9rem] leading-[0.95] tracking-[0.015em] text-white uppercase sm:text-[2.1rem]">
              <SegmentedText segments={project.titleSegments} fallback={project.title} />
            </h3>
          </div>

          {/* frame: hairline at rest, red on hover/focus */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[0.9rem] ring-1 ring-white/[0.08] transition-[box-shadow] duration-500 ring-inset group-hover:ring-accent/55 group-focus-visible:ring-2 group-focus-visible:ring-accent"
            style={look?.borderColor ? { boxShadow: `inset 0 0 0 1px ${look.borderColor}` } : undefined}
          />
        </div>

        <div className="px-0.5 pt-4">
          <p className="text-[0.7rem] font-bold tracking-[0.16em] text-subtle uppercase" style={colorStyle(look?.categoryColor)}>
            {project.category}
            <span aria-hidden="true" className="mx-2 text-white/20">
              /
            </span>
            {project.platform}
          </p>
          <p className="mt-2 line-clamp-2 text-[0.9rem] leading-relaxed text-muted">{project.summary}</p>
          <div className="mt-3.5 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-xs font-semibold text-white/55">
              {stack.length ? stack.join(" · ") : "Details on request"}
              {project.stack.length > stack.length ? ` +${project.stack.length - stack.length}` : null}
            </p>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-accent-2">
              View details
              <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
