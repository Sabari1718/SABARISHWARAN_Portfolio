"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowLeft, BookOpen, Globe, Layers, Link2, MessageSquareText, PlayCircle, Smartphone } from "lucide-react";
import type { ReactNode } from "react";
import { GitHubIcon, GooglePlayIcon } from "@/components/ui/BrandIcons";
import { ProjectArt } from "@/components/ui/ProjectArt";
import { BackToProjects } from "@/components/transitions/ProjectTransition";
import { StatusBadge } from "@/components/home/ProjectCard";
import { colorStyle, SegmentedText } from "@/components/ui/SegmentedText";
import { useContent } from "@/lib/content/context";
import { projectEnquiryHref } from "@/lib/content/text";
import type { MediaImage, ProjectLinkKind, ProjectPlayContent, ProjectView as Project } from "@/lib/content/types";
import { blurOf, cn } from "@/lib/utils";

/*
 * The project detail hero, shared by every project. Left: the project's information; right: its artwork, shown whole —
 * the frame takes the image's own aspect ratio (.pd-art in globals.css), so nothing is cropped or zoomed. A blurred,
 * faint copy of the same picture lights the background; only that decorative copy is cropped.
 * Artwork: the CMS "Project cover" when there is one, otherwise the project poster (or the emblem when there is none).
 */

const ease = [0.22, 1, 0.36, 1] as const;

function linkIcon(kind: ProjectLinkKind) {
  if (kind === "github") return <GitHubIcon size={16} />;
  if (kind === "playstore") return <GooglePlayIcon size={16} />;
  if (kind === "appstore") return <Smartphone className="size-4" aria-hidden="true" />;
  if (kind === "video") return <PlayCircle className="size-4" aria-hidden="true" />;
  if (kind === "docs") return <BookOpen className="size-4" aria-hidden="true" />;
  if (kind === "custom") return <Link2 className="size-4" aria-hidden="true" />;
  return <Globe className="size-4" aria-hidden="true" />;
}

/** The picture to show: the cover image when configured, otherwise the poster. */
function artworkOf(project: Project): { image: MediaImage; alt: string } | null {
  if (project.heroImage) return { image: project.heroImage.src, alt: project.heroImage.alt || project.title };
  if (project.art.kind === "cover" || project.art.kind === "device") return { image: project.art.image, alt: project.art.alt || project.title };
  return null;
}

const actionBase =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-[0.78rem] font-extrabold tracking-[0.1em] whitespace-nowrap text-white uppercase transition-[transform,background-color,box-shadow] duration-200 ease-out select-none hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const actionPrimary = `btn-primary ${actionBase} bg-accent shadow-[0_10px_28px_-14px_rgba(var(--brand-rgb),0.9)] hover:bg-accent-2 hover:shadow-[0_14px_34px_-12px_rgba(var(--brand-rgb),0.95)]`;
const actionSecondary = `${actionBase} bg-white/[0.08] ring-1 ring-white/15 ring-inset backdrop-blur-md hover:bg-white/[0.14] hover:shadow-[0_10px_30px_-16px_rgba(var(--brand-rgb),0.9)] hover:ring-[rgba(var(--brand-rgb),0.55)]`;

function Action({ href, external, primary, color, children }: { href: string; external?: boolean; primary?: boolean; color?: string; children: ReactNode }) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={primary ? actionPrimary : actionSecondary}
      style={colorStyle(color, "backgroundColor")}
    >
      {children}
    </a>
  );
}

/**
 * The official "Get it on Google Play" badge (Google's artwork, unaltered, public/images/badges/google-play.png),
 * the same 44px height as the buttons beside it, with clear space around it. Opens the app's listing in a new tab.
 */
export function GooglePlayBadge({ play, className }: { play: ProjectPlayContent; className?: string }) {
  return (
    <a
      href={play.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${play.label} (opens Google Play in a new tab)`}
      className={cn(
        "inline-flex h-11 shrink-0 items-center rounded-[7px] transition-transform duration-200 ease-out hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-0 active:scale-[0.97]",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a 7 KB static badge; next/image would add a request for nothing */}
      <img src="/images/badges/google-play.png" alt="" width={564} height={168} className="h-11 w-auto" draggable={false} />
    </a>
  );
}

/** The status badge, linking to the Google Play listing when the app is published there. */
export function ProjectStatus({ project }: { project: Project }) {
  const play = project.play;
  if (!play) return <StatusBadge status={project.status} />;
  return (
    <a
      href={play.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${project.status} — open the Google Play listing (new tab)`}
      className="rounded-full transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <StatusBadge status={project.status} className="hover:ring-white/30" />
    </a>
  );
}

const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } };

export function ProjectHero({ project }: { project: Project }) {
  const { projects, profile, text } = useContent();
  const number = String(projects.findIndex((p) => p.slug === project.slug) + 1).padStart(2, "0");
  const look = project.appearance;
  const art = artworkOf(project);
  const ratio = art ? art.image.width / Math.max(1, art.image.height) : 2 / 3;
  const accent = project.theme.accent || "#E50914";
  const enquiry = profile.email ? projectEnquiryHref(profile.email, project.title) : null;
  // Google Play shows as Google's badge (only for an official listing of a published app); the rest as buttons
  const badge = project.play?.button ? project.play : null;
  const buttons = project.links.filter((l) => l.kind !== "playstore");

  // background: the project's own colours, very low, under a deep black — or the admin's solid colour
  const base =
    look && !look.gradientEnabled
      ? look.backgroundColor || project.theme.from
      : `linear-gradient(150deg, color-mix(in srgb, ${look?.backgroundColor || project.theme.from} 70%, transparent) 0%, #070707 48%, #050505 100%)`;

  return (
    <section aria-labelledby="project-title" className="relative isolate overflow-hidden pt-20 pb-12 sm:pt-24 sm:pb-14 lg:pt-28 lg:pb-16">
      {/* ---------- backdrop: colour, light from the project's accent, the blurred artwork, a fade into the page ---------- */}
      <motion.div aria-hidden="true" className="absolute inset-0 -z-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, ease }}>
        <div className="absolute inset-0" style={{ background: base }} />
        <div
          className="absolute inset-0"
          style={{ background: `radial-gradient(42% 55% at 72% 46%, color-mix(in srgb, ${accent} 20%, transparent), transparent 72%)` }}
        />
        {art ? (
          <div className="pd-backdrop absolute inset-0 opacity-[0.22]">
            <Image src={art.image} alt="" fill sizes="40vw" quality={40} className="scale-110 object-cover blur-[70px] saturate-[1.2]" />
          </div>
        ) : null}
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink" />
      </motion.div>

      <div className="gutter">
        <div
          className={cn(
            "mx-auto grid max-w-[1440px] gap-y-7",
            "[grid-template-areas:'back'_'art'_'info']",
            "lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-12 lg:gap-y-0 xl:gap-x-16",
            "lg:[grid-template-areas:'._art'_'back_art'_'info_art'_'._art']",
          )}
        >
          {/* ---------- Back to Projects ---------- */}
          <motion.div className="[grid-area:back] lg:mb-7" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease, delay: 0.05 }}>
            <BackToProjects
              slug={project.slug}
              className="group inline-flex h-10 items-center gap-2 rounded-full bg-black/35 pr-4 pl-3 text-[0.82rem] font-semibold text-white ring-1 ring-white/15 backdrop-blur-md transition ring-inset hover:bg-black/55 hover:ring-white/30"
            >
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
              {text["project.back"]}
            </BackToProjects>
          </motion.div>

          {/* ---------- artwork: the whole picture, sharp, framed by its own aspect ratio ---------- */}
          <motion.div
            className="flex items-center justify-center [grid-area:art]"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease, delay: 0.1 }}
          >
            <div
              className="pd-art relative overflow-hidden rounded-[14px] bg-black/30"
              style={
                {
                  "--pd-ratio": ratio,
                  boxShadow: `0 34px 70px -34px rgba(0,0,0,0.95), 0 0 0 1px color-mix(in srgb, ${accent} 26%, rgba(255,255,255,0.06)), 0 24px 90px -50px ${accent}`,
                } as React.CSSProperties
              }
            >
              {art ? (
                <Image
                  src={art.image}
                  alt={art.alt}
                  fill
                  preload
                  quality={90}
                  placeholder={blurOf(art.image)}
                  sizes="(max-width: 1024px) 92vw, 640px"
                  className="object-contain object-center"
                />
              ) : (
                <ProjectArt project={project} priority sizes="(max-width: 1024px) 80vw, 360px" />
              )}
              {/* a hairline of light along the top edge */}
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
            </div>
          </motion.div>

          {/* ---------- information ---------- */}
          <motion.div
            className="min-w-0 [grid-area:info]"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.15 } } }}
          >
            <motion.p
              variants={item}
              data-testid="project-eyebrow"
              className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.72rem] font-extrabold tracking-[0.24em] text-accent-2 uppercase"
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="font-display text-[1.1rem] leading-none tracking-normal">S</span>
                {text["project.original"]} · {number}
              </span>
              {look?.badgeText ? (
                <span className="rounded-[3px] bg-accent px-1.5 py-0.5 text-[0.62rem] tracking-[0.14em] text-white" style={colorStyle(look.badgeColor, "backgroundColor")}>
                  {look.badgeText}
                </span>
              ) : null}
            </motion.p>
            <motion.p variants={item} className="mt-2 text-[0.75rem] font-bold tracking-[0.22em] text-white/65 uppercase" style={colorStyle(look?.categoryColor)}>
              {project.category}
            </motion.p>
            <motion.h1
              variants={item}
              id="project-title"
              className="font-display mt-3 text-[clamp(2rem,8.6vw,2.625rem)] leading-[0.95] tracking-[0.015em] break-words text-balance text-white uppercase [text-shadow:0_4px_28px_rgba(0,0,0,0.45)] lg:text-[clamp(2.75rem,4.5vw,4.5rem)]"
            >
              <SegmentedText segments={project.titleSegments} fallback={project.title} />
            </motion.h1>
            <motion.div variants={item} className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.8125rem] font-semibold text-white/80 lg:text-sm">
              <ProjectStatus project={project} />
              <span className="inline-flex items-center gap-1.5">
                {project.platform === "Web" ? <Globe className="size-4" aria-hidden="true" /> : <Smartphone className="size-4" aria-hidden="true" />}
                {project.platform}
              </span>
              {project.stack.length ? (
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="size-4" aria-hidden="true" />
                  {project.stack.length} {text["project.technologies"]}
                </span>
              ) : null}
            </motion.div>
            {project.tagline ? (
              <motion.p variants={item} className="mt-5 text-[1.125rem] leading-snug font-bold text-pretty text-white sm:text-[1.25rem] lg:text-[clamp(1.25rem,1.55vw,1.5rem)]" style={colorStyle(look?.subtitleColor)}>
                {project.tagline}
              </motion.p>
            ) : null}
            {project.summary ? (
              <motion.p variants={item} className="mt-2.5 max-w-[38rem] text-[0.9375rem] leading-relaxed text-pretty text-muted sm:text-base lg:text-[1.0625rem]">
                {project.summary}
              </motion.p>
            ) : null}
            <motion.div variants={item} className="mt-7 flex flex-wrap items-center gap-2.5">
              {/* the project's buttons in the chosen order; Google Play as its official badge. With no other button, the
                  enquiry button leads and the badge sits next to it. */}
              {!buttons.length && enquiry ? (
                <Action href={enquiry} primary>
                  <MessageSquareText className="size-4" aria-hidden="true" />
                  {text["project.ask"]}
                </Action>
              ) : null}
              {project.links.map((link) =>
                link.kind === "playstore" ? (
                  badge ? <GooglePlayBadge key="playstore" play={badge} /> : null
                ) : (
                  <Action key={link.kind + link.href} href={link.href} external primary={link === buttons[0]} color={link.color}>
                    {linkIcon(link.kind)}
                    {link.label}
                  </Action>
                ),
              )}
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
