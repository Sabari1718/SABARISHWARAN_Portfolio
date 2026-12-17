"use client";

import type { RefObject } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CircleCheck, Globe, MessageSquareText, Smartphone, X } from "lucide-react";
import { ProjectArt } from "@/components/ui/ProjectArt";
import { GitHubIcon, GooglePlayIcon } from "@/components/ui/BrandIcons";
import { StatusBadge } from "@/components/home/ProjectCard";
import { projectEnquiryHref } from "@/data/profile";
import type { Project, ProjectLink } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;

function linkIcon(kind: ProjectLink["kind"]) {
  if (kind === "github") return <GitHubIcon size={17} />;
  if (kind === "playstore") return <GooglePlayIcon size={17} />;
  return <Globe className="size-[17px]" aria-hidden="true" />;
}

interface ProjectDetailsProps {
  project: Project | null;
  number: string;
  onClose: () => void;
  /** Receives focus when the panel opens (keyboard users land on the title). */
  headingRef: RefObject<HTMLHeadingElement | null>;
}

/**
 * Expandable details under the poster row: overview, key features, stack, verified links and the way
 * into the full case study. Height expands/collapses; switching posters cross-fades the content.
 */
export function ProjectDetails({ project, number, onClose, headingRef }: ProjectDetailsProps) {
  return (
    <AnimatePresence initial={false}>
      {project ? (
        <motion.div
          key="details"
          id="project-details"
          role="region"
          aria-label={`${project.title} details`}
          data-testid="project-details"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.55, ease }}
          className="overflow-hidden"
        >
          <div className="gutter pt-2 pb-6">
            <div className="relative isolate overflow-hidden rounded-xl bg-card ring-1 ring-white/10">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={project.slug}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.32, ease }}
                  className="grid lg:min-h-[26rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
                >
                  {/* art: top on phones, right on desktop */}
                  <div className="relative aspect-[16/9] lg:order-2 lg:aspect-auto">
                    <ProjectArt project={project} variant="hero" sizes="(max-width: 1024px) 100vw, 50vw" />
                    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-card via-card/10 to-transparent lg:bg-gradient-to-r lg:from-card lg:via-card/30" />
                  </div>

                  <div className="relative p-5 sm:p-8 lg:p-10">
                    <p className="flex items-center gap-3 text-[0.68rem] font-extrabold tracking-[0.24em] text-accent-2 uppercase">
                      <span className="font-display text-2xl leading-none tracking-normal text-white/30">{number}</span>
                      Sabari Original · {project.category}
                    </p>
                    <h3
                      ref={headingRef}
                      tabIndex={-1}
                      className="font-display mt-3 text-[clamp(2.4rem,7vw,4rem)] leading-[0.9] tracking-[0.02em] text-white outline-none"
                    >
                      {project.title}
                    </h3>
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-white/80">
                      <StatusBadge status={project.status} />
                      <span className="inline-flex items-center gap-1.5">
                        {project.platform === "Web" ? <Globe className="size-4" aria-hidden="true" /> : <Smartphone className="size-4" aria-hidden="true" />}
                        {project.platform}
                      </span>
                    </div>
                    <p className="mt-4 max-w-xl leading-relaxed text-pretty text-muted">{project.overview}</p>

                    {project.features?.length ? (
                      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                        {project.features.slice(0, 4).map((f) => (
                          <li key={f} className="flex items-start gap-2 text-sm text-white/85">
                            <CircleCheck className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {project.stack.length ? (
                      <ul aria-label="Technology stack" className="mt-5 flex flex-wrap gap-1.5">
                        {project.stack.map((t) => (
                          <li key={t} className="rounded-[4px] bg-white/[0.07] px-2.5 py-1 text-xs font-bold text-white/90 ring-1 ring-white/10 ring-inset">
                            {t}
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    <div className="mt-7 flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`/projects/${project.slug}`}
                        data-testid="details-view-project"
                        className="inline-flex h-11 items-center gap-2 rounded-md bg-accent px-5 text-[0.8rem] font-extrabold tracking-[0.1em] text-white uppercase transition-colors hover:bg-accent-2"
                      >
                        View Project
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                      {project.links.map((l) => (
                        <a
                          key={l.href}
                          href={l.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-11 items-center gap-2 rounded-md bg-white/[0.1] px-4 text-[0.8rem] font-bold tracking-[0.06em] text-white uppercase ring-1 ring-white/15 transition-colors ring-inset hover:bg-white/[0.18]"
                        >
                          {linkIcon(l.kind)}
                          {l.label}
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      ))}
                      {!project.links.length && !project.stack.length ? (
                        <a
                          href={projectEnquiryHref(project.title)}
                          className="inline-flex h-11 items-center gap-2 rounded-md bg-white/[0.1] px-4 text-[0.8rem] font-bold tracking-[0.06em] text-white uppercase ring-1 ring-white/15 transition-colors ring-inset hover:bg-white/[0.18]"
                        >
                          <MessageSquareText className="size-4" aria-hidden="true" />
                          Request the case study
                        </a>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                data-testid="details-close"
                className="absolute top-3 right-3 z-10 inline-flex size-11 items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/20 backdrop-blur-md transition-colors ring-inset hover:bg-black/80"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
