"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowLeft, Globe, Layers, Link2, MessageSquareText, PlayCircle, Smartphone } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { GitHubIcon, GooglePlayIcon } from "@/components/ui/BrandIcons";
import { ProjectArt } from "@/components/ui/ProjectArt";
import { BackToProjects } from "@/components/transitions/ProjectTransition";
import { StatusBadge } from "@/components/home/ProjectCard";
import { colorStyle, SegmentedText } from "@/components/ui/SegmentedText";
import { useContent } from "@/lib/content/context";
import { projectEnquiryHref } from "@/lib/content/text";
import type { ProjectLinkKind, ProjectView as Project } from "@/lib/content/types";
import { blurOf } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

function linkIcon(kind: ProjectLinkKind) {
  if (kind === "github") return <GitHubIcon size={18} />;
  if (kind === "playstore") return <GooglePlayIcon size={18} />;
  if (kind === "appstore") return <Smartphone className="size-[18px]" aria-hidden="true" />;
  if (kind === "video") return <PlayCircle className="size-[18px]" aria-hidden="true" />;
  if (kind === "custom") return <Link2 className="size-[18px]" aria-hidden="true" />;
  return <Globe className="size-[18px]" aria-hidden="true" />;
}

export function ProjectHero({ project }: { project: Project }) {
  const { projects, profile } = useContent();
  const [primary, ...rest] = project.links;
  const number = String(projects.findIndex((p) => p.slug === project.slug) + 1).padStart(2, "0");
  const look = project.appearance;
  const solid = look?.backgroundColor || "";

  return (
    <section aria-labelledby="project-title" className="grain relative isolate flex flex-col overflow-hidden pb-14 sm:pb-20 lg:min-h-[88vh] lg:flex-row lg:items-end">
      {/* Background: the title's own colour bleeding into black, lit from the right */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20"
        style={{
          background:
            look && !look.gradientEnabled
              ? solid || project.theme.from
              : `linear-gradient(135deg, ${solid || project.theme.from} 0%, ${project.theme.to || "#0B0B0D"} 52%, #050505 82%)`,
        }}
      />
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[radial-gradient(60%_70%_at_78%_40%,rgba(var(--brand-rgb),0.22),transparent_70%)]" />
      <span
        aria-hidden="true"
        className="font-display text-outline pointer-events-none absolute bottom-[-0.14em] left-[-0.04em] -z-10 hidden text-[clamp(14rem,24vw,24rem)] leading-none opacity-40 select-none lg:block"
      >
        {number}
      </span>
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 1.06 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.4, ease }}
        className="art-fade relative -z-10 h-[min(48svh,460px)] w-full shrink-0 sm:h-[min(52svh,520px)] lg:absolute lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:w-[60%]"
      >
        {project.heroImage ? (
          <Image src={project.heroImage.src} alt="" fill preload placeholder={blurOf(project.heroImage.src)} sizes="(max-width: 1024px) 100vw, 60vw" className="object-cover" style={project.heroImage.position ? { objectPosition: project.heroImage.position } : undefined} />
        ) : (
          <div className="absolute inset-0 pt-16">
            <div className="relative h-full w-full">
              <ProjectArt project={project} variant="hero" priority sizes="(max-width: 1024px) 60vw, 360px" />
            </div>
          </div>
        )}
      </motion.div>

      <div className="gutter relative -mt-16 w-full sm:-mt-24 lg:mt-0">
        <motion.div
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } } }}
          className="max-w-2xl"
        >
          <motion.div variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0 } }} transition={{ duration: 0.6, ease }}>
            <BackToProjects
              slug={project.slug}
              className="group mb-8 inline-flex h-11 items-center gap-2 rounded-full bg-black/30 pr-4 pl-3 text-sm font-semibold text-white ring-1 ring-white/15 backdrop-blur-md transition ring-inset hover:bg-black/50 hover:ring-white/30"
            >
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
              Back to Projects
            </BackToProjects>
          </motion.div>

          {[
            <p key="eyebrow" data-testid="project-eyebrow" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.72rem] font-extrabold tracking-[0.24em] text-white/75 uppercase">
              <span className="inline-flex items-center gap-1.5 text-accent-2">
                <span className="font-display text-[1.15rem] leading-none tracking-normal">S</span>
                Original · {number}
              </span>
              <span aria-hidden="true" className="hidden h-3 w-px bg-white/25 sm:inline-block" />
              <span style={colorStyle(look?.categoryColor)}>{project.category}</span>
              {look?.badgeText ? (
                <span className="rounded-[3px] bg-accent px-1.5 py-0.5 text-[0.62rem] tracking-[0.14em] text-white" style={colorStyle(look.badgeColor, "backgroundColor")}>
                  {look.badgeText}
                </span>
              ) : null}
            </p>,
            <h1
              key="title"
              id="project-title"
              className="font-display mt-3 text-[clamp(3.2rem,12vw,7.25rem)] leading-[0.88] tracking-[0.01em] text-balance text-white uppercase [text-shadow:0_6px_40px_rgba(var(--brand-rgb),0.35)]"
            >
              <SegmentedText segments={project.titleSegments} fallback={project.title} />
            </h1>,
            <div key="meta" className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-white/80">
              <StatusBadge status={project.status} />
              <span className="inline-flex items-center gap-1.5">
                {project.platform === "Web" ? <Globe className="size-4" aria-hidden="true" /> : <Smartphone className="size-4" aria-hidden="true" />}
                {project.platform}
              </span>
              {project.stack.length ? (
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="size-4" aria-hidden="true" />
                  {project.stack.length} technologies
                </span>
              ) : null}
            </div>,
            <p key="tagline" className="mt-5 text-xl font-bold text-white sm:text-2xl" style={colorStyle(look?.subtitleColor)}>
              {project.tagline}
            </p>,
            <p key="summary" className="mt-3 max-w-xl text-base leading-relaxed text-pretty text-muted sm:text-lg">
              {project.summary}
            </p>,
            <div key="actions" className="mt-8 flex flex-wrap gap-3">
              {primary ? (
                <ButtonLink href={primary.href} external className="grow sm:grow-0" style={colorStyle(primary.color, "backgroundColor")}>
                  {linkIcon(primary.kind)}
                  {primary.label}
                </ButtonLink>
              ) : (
                <ButtonLink href={projectEnquiryHref(profile.email, project.title)} className="grow sm:grow-0">
                  <MessageSquareText className="size-[18px]" aria-hidden="true" />
                  Ask about this project
                </ButtonLink>
              )}
              {rest.map((link) => (
                <ButtonLink key={link.kind + link.href} href={link.href} external variant="secondary" className="grow sm:grow-0" style={colorStyle(link.color, "backgroundColor")}>
                  {linkIcon(link.kind)}
                  {link.label}
                </ButtonLink>
              ))}
              {project.status === "Live on Google Play" && !project.links.some((l) => l.kind === "playstore") ? (
                <span className="inline-flex h-12 items-center gap-2 rounded-lg bg-white/[0.06] px-5 text-sm font-semibold text-white/85 ring-1 ring-white/10 ring-inset">
                  <GooglePlayIcon size={16} />
                  Published on Google Play
                </span>
              ) : null}
            </div>,
          ].map((node, i) => (
            <motion.div key={i} variants={{ hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0 } }} transition={{ duration: 0.75, ease }}>
              {node}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
