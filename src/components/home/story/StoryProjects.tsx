"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Globe, Smartphone } from "lucide-react";
import { GitHubIcon, GooglePlayIcon } from "@/components/ui/BrandIcons";
import { Parallax } from "@/components/ui/Parallax";
import { ProjectArt } from "@/components/ui/ProjectArt";
import { TechIcon } from "@/components/ui/TechIcon";
import { SegmentedText } from "@/components/ui/SegmentedText";
import { useContent } from "@/lib/content/context";
import type { ProjectContent as Project } from "@/lib/content/types";
import { useTilt } from "@/lib/use-tilt";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;
type Vars = CSSProperties & Record<`--${string}`, string>;

const statusLook: Record<Project["status"], { label: string; tone: string; live: boolean }> = {
  "Live on Google Play": { label: "On Google Play", tone: "#34d399", live: true },
  "Live on the web": { label: "Live on the web", tone: "var(--brand-red)", live: true },
  "Web Live — Mobile App Release Pending": { label: "Web live · App release pending", tone: "#34d399", live: true },
  "Developed — Play Store Release Pending": { label: "Play Store release pending", tone: "#fcd34d", live: false },
  "In development": { label: "In development", tone: "#fcd34d", live: false },
  "Portfolio project": { label: "Case study on request", tone: "#b8b2b5", live: false },
};

function StatusPill({ status }: { status: Project["status"] }) {
  const s = statusLook[status];
  return (
    <span className="pj-status" style={{ "--st": s.tone } as Vars}>
      <span aria-hidden="true" className={cn("pj-status-dot", s.live && "pj-status-live")} />
      {s.label}
    </span>
  );
}

function ExternalLink({ link, project }: { link: Project["links"][number]; project: string }) {
  const icon =
    link.kind === "github" ? (
      <GitHubIcon size={16} />
    ) : link.kind === "playstore" ? (
      <GooglePlayIcon size={16} />
    ) : link.kind === "appstore" ? (
      <Smartphone className="size-4" aria-hidden="true" />
    ) : (
      <Globe className="size-4" aria-hidden="true" />
    );
  return (
    <a href={link.href} target="_blank" rel="noopener noreferrer" title={link.label} className="pj-ext">
      {icon}
      <span className="sr-only">
        {link.label} — {project} (opens in a new tab)
      </span>
    </a>
  );
}

/* bento widths on large screens: wide + narrow, narrow + wide… (two cards per row) */
const spans = ["lg:col-span-7", "lg:col-span-5", "lg:col-span-5", "lg:col-span-7", "lg:col-span-5", "lg:col-span-7"];

function ProjectTile({ project, index }: { project: Project; index: number }) {
  const tilt = useTilt<HTMLElement>(2.2, 3.2);
  const span = spans[index % spans.length];
  const wide = span.endsWith("7");
  const links = project.links.filter((l) => l.href);

  return (
    <motion.li
      initial={{ opacity: 0, y: 56 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.9, ease, delay: (index % 2) * 0.14 }}
      className={cn("min-w-0", span)}
    >
      <article {...tilt} className="pj-card group" style={{ "--pj": project.theme.accent } as Vars}>
        <div className="pj-media">
          <Parallax distance={0.04}>
            <ProjectArt
              project={project}
              sizes={wide ? "(min-width: 1024px) 56vw, (min-width: 768px) 48vw, 100vw" : "(min-width: 1024px) 40vw, (min-width: 768px) 48vw, 100vw"}
            />
          </Parallax>
          <span aria-hidden="true" className="pj-media-shade" />
          <div className="absolute bottom-4 left-4 sm:bottom-5 sm:left-5">
            <StatusPill status={project.status} />
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <p className="pt-1 text-[0.68rem] font-extrabold tracking-[0.24em] text-subtle uppercase">
              {project.category}
              <span aria-hidden="true" className="mx-2 text-white/20">
                /
              </span>
              {project.platform}
            </p>
            <span aria-hidden="true" className="pj-num font-display shrink-0">
              {String(index + 1).padStart(2, "0")}
            </span>
          </div>
          <h4 className="font-display mt-1 text-[clamp(2.2rem,3.5vw,3rem)] leading-[0.92] tracking-[0.015em] text-white uppercase">
            <Link href={`/projects/${project.slug}`} data-cursor="view" className="pj-link">
              <SegmentedText segments={project.titleSegments} fallback={project.title} />
              <span className="sr-only">, view project</span>
            </Link>
          </h4>
          <p className="mt-3 max-w-xl text-[0.94rem] leading-relaxed text-pretty text-muted">{project.summary}</p>

          <ul aria-label={`${project.title} technologies`} className="mt-5 flex flex-wrap gap-1.5">
            {project.stack.length ? (
              project.stack.map((s) => (
                <li key={s} className="pj-chip">
                  <TechIcon name={s} size={13} />
                  {s}
                </li>
              ))
            ) : (
              <li className="pj-chip text-subtle!">Details on request</li>
            )}
          </ul>

          <div className="mt-auto flex items-center justify-between gap-4 pt-7">
            <span aria-hidden="true" className="pj-cta">
              View project
              <span className="pj-arrow">
                <ArrowRight />
                <ArrowRight />
              </span>
            </span>
            {links.length ? (
              <div className="relative z-20 flex gap-2">
                {links.map((l) => (
                  <ExternalLink key={l.href} link={l} project={project.title} />
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <span aria-hidden="true" className="pj-sheen" />
      </article>
    </motion.li>
  );
}

/**
 * PROJECTS — a bento showcase: every project as a large card in its own accent colour, built from the project's
 * existing key art (with a gentle parallax and a zoom on hover), a status pill, its category, summary and stack
 * with brand marks. The whole card opens the project page (the cursor says VIEW); live-site and source links
 * sit on top as their own buttons. Cards rise in turn as you scroll and tilt a little under the pointer.
 */
export function StoryProjects() {
  const { projects } = useContent();
  if (!projects.length) return null;
  return (
    <ol aria-label="Projects" className="mt-10 grid gap-4 sm:mt-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
      {projects.map((p, i) => (
        <ProjectTile key={p.id} project={p} index={i} />
      ))}
    </ol>
  );
}
