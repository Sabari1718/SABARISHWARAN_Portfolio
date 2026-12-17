"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useMotionValue, useScroll, useSpring, useTransform, type Variants } from "framer-motion";
import { Download, Mail, Play, Plus } from "lucide-react";
import { ActionIcon } from "./ActionIcon";
import { CountUp, Magnetic, RoleRotator } from "./HeroBits";
import { HeroName, NAME_LETTERS_DONE } from "./HeroName";
import { HeroTabs } from "./HeroTabs";
import { HeroVisual } from "./HeroVisual";
import { TechMarquee } from "./TechMarquee";
import { Logo } from "@/components/ui/Logo";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/BrandIcons";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import type { HeroPhoto } from "@/lib/hero-photo";
import { useIntroReady } from "@/lib/intro";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** Everything under the name enters after the letters have landed. */
const after = (i: number): Variants => ({
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease, delay: NAME_LETTERS_DONE - 0.35 + i * 0.08 } },
});
const lines: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.22, delayChildren: NAME_LETTERS_DONE + 0.1 } } };
const line: Variants = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease } } };

const primaryBtn =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-white px-6 text-[0.95rem] font-bold text-ink shadow-[0_10px_30px_-12px_rgba(255,255,255,0.45)] transition-[background-color,color,box-shadow] duration-300 hover:bg-name-accent hover:text-white hover:shadow-[0_12px_36px_-10px_var(--name-accent-glow)] active:scale-[0.97] sm:w-auto";
const glassBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-white/[0.1] px-6 text-[0.95rem] font-bold text-white ring-1 ring-white/20 backdrop-blur-md transition-[transform,background-color] duration-300 ring-inset hover:-translate-y-0.5 hover:bg-white/[0.18] active:scale-[0.97]";

const liveOnPlay = projects.filter((p) => p.status === "Live on Google Play").length;
const years = Number.parseInt(profile.experience, 10);

function Pill({ children, tone }: { children: React.ReactNode; tone: "solid" | "outline" }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-2 rounded-full px-3 text-[0.7rem] font-extrabold tracking-[0.12em] uppercase",
        tone === "solid" ? "bg-white text-ink" : "text-white ring-1 ring-white/45 ring-inset",
      )}
    >
      {children}
    </span>
  );
}

/**
 * Streaming-title hero: logo, Netflix-style name, rotating roles, badges, actions, synopsis, genres,
 * metadata and stack on the left; the photo (with the faint globe behind it) on the right / on top.
 * Below: section tabs, a slim tech marquee and a scroll cue, with Featured Projects peeking underneath.
 */
export function CinematicHero({ photo }: { photo: HeroPhoto }) {
  const reduce = usePrefersReducedMotion();
  const fine = useFinePointer();
  const ready = useIntroReady();
  const interactive = fine && !reduce;
  const state = ready || reduce ? "show" : "hidden";
  const [expanded, setExpanded] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  // Pointer → 3D tilt (max 6°), parallax and spotlight. Fine pointers with motion allowed only.
  const nx = useMotionValue(0);
  const ny = useMotionValue(0);
  const sx = useSpring(nx, { stiffness: 60, damping: 18 });
  const sy = useSpring(ny, { stiffness: 60, damping: 18 });
  const rotateY = useTransform(sx, [-1, 1], [-6, 6]);
  const rotateX = useTransform(sy, [-1, 1], [6, -6]);
  const px = useTransform(sx, [-1, 1], [16, -16]);
  const py = useTransform(sy, [-1, 1], [10, -10]);
  const spotX = useMotionValue(-1000);
  const spotY = useMotionValue(-1000);

  useEffect(() => {
    const el = sectionRef.current;
    if (!interactive || !el) {
      nx.set(0);
      ny.set(0);
      return;
    }
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      nx.set(clamp(((e.clientX - r.left) / r.width) * 2 - 1));
      ny.set(clamp(((e.clientY - r.top) / r.height) * 2 - 1));
      spotX.set(e.clientX - r.left);
      spotY.set(e.clientY - r.top);
    };
    const onLeave = () => {
      nx.set(0);
      ny.set(0);
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [interactive, nx, ny, spotX, spotY]);

  // Scroll: hero text drifts up and fades; the photo sinks a little slower; the scroll cue disappears.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const photoY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.08], [1, 0]);

  return (
    <section ref={sectionRef} id="home" aria-labelledby="hero-title" className="group/hero grain relative isolate overflow-hidden">
      {/* ---------- Backdrop: navy gradient, blue glow, slow light orbs ---------- */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-30">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#0a1222_0%,#05070d_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(42%_55%_at_74%_36%,rgba(37,158,255,0.26)_0%,rgba(23,104,209,0.08)_45%,transparent_72%)] max-lg:bg-[radial-gradient(70%_40%_at_50%_22%,rgba(37,158,255,0.24)_0%,transparent_70%)]" />
        <div className={cn("absolute top-[52%] right-[30%] size-72 rounded-full bg-accent/[0.12] blur-[80px]", !reduce && "animate-drift")} />
        <div className={cn("absolute top-[12%] left-[38%] size-56 rounded-full bg-accent-2/[0.14] blur-[90px]", !reduce && "animate-drift-slow")} />
        <div className={cn("absolute right-[2%] bottom-[6%] size-64 rounded-full bg-[#00a8e1]/[0.10] blur-[90px]", !reduce && "animate-drift")} />
      </div>

      {/* cursor spotlight (desktop, motion allowed) */}
      {interactive ? (
        <motion.div
          aria-hidden="true"
          data-testid="hero-spotlight"
          style={{ x: spotX, y: spotY }}
          className="pointer-events-none absolute top-0 left-0 -z-[15] -mt-[300px] -ml-[300px] size-[600px] rounded-full bg-[radial-gradient(circle,rgba(37,158,255,0.13)_0%,transparent_62%)] opacity-0 transition-opacity duration-500 group-hover/hero:opacity-100"
        />
      ) : null}

      {/* ---------- Visual: faint globe + rim lights + photo (top band on mobile, right half on desktop) ---------- */}
      <motion.div
        aria-hidden="true"
        style={reduce ? undefined : { y: photoY }}
        className="hero-photo-fade pointer-events-none absolute inset-x-0 top-0 -z-10 h-[min(62svh,560px)] sm:h-[min(64svh,620px)] lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:w-[54%]"
      >
        {/* existing globe/orbit visual as a faint, slowly turning layer */}
        <div data-testid="hero-globe" className="absolute inset-0 opacity-[0.42]">
          <HeroVisual ready={ready || reduce} />
        </div>
        {/* blue glow + subtle accent rim light behind the head */}
        <div className="absolute top-[6%] left-1/2 h-[46%] w-[62%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(37,158,255,0.30),transparent)] lg:left-[54%]" />
        <div className="absolute top-[10%] left-1/2 h-[30%] w-[34%] -translate-x-[30%] rounded-full bg-[radial-gradient(closest-side,var(--name-accent-glow),transparent)] opacity-50 lg:left-[56%]" />

        <div className="absolute inset-0" style={{ perspective: 1200 }}>
          <motion.div data-testid="hero-tilt" style={interactive ? { x: px, y: py, rotateX, rotateY } : undefined} className="absolute inset-0">
            <div className={cn("absolute inset-0", !reduce && "animate-float")} data-testid="hero-float">
              <div className="absolute inset-x-0 top-14 bottom-0 lg:top-20">
                <Image
                  src={photo.src}
                  alt=""
                  fill
                  preload
                  unoptimized={photo.src.endsWith(".svg")}
                  sizes="(max-width: 1024px) 100vw, 54vw"
                  data-testid="hero-photo"
                  className="object-cover object-top sm:object-contain sm:object-bottom"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* readability fades */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-[5] hidden bg-gradient-to-r from-ink via-ink/80 to-transparent lg:block lg:w-[66%]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-[5] h-56 bg-gradient-to-t from-ink to-transparent" />

      {/* ---------- Content ---------- */}
      <motion.div
        style={reduce ? undefined : { y: textY, opacity: textOpacity }}
        className="gutter relative pt-[min(40svh,330px)] pb-8 sm:pt-[min(44svh,420px)] lg:flex lg:min-h-[min(70svh,660px)] lg:flex-col lg:justify-end lg:pt-24 lg:pb-6"
      >
        <motion.div initial={reduce ? false : "hidden"} animate={state} data-testid="hero-content" className="flex max-w-full flex-col gap-4 lg:max-w-[min(50rem,52vw)] lg:gap-3">
          <motion.div variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } }}>
            <Logo size="hero" />
          </motion.div>

          <HeroName ready={ready} reduce={reduce} />

          <motion.div variants={after(0)}>
            <RoleRotator roles={profile.roles} active={ready && !reduce} />
          </motion.div>

          <motion.div variants={after(1)} className="flex flex-wrap gap-2">
            {profile.openToWork ? (
              <Pill tone="solid">
                <span aria-hidden="true" className="pulse-dot relative size-1.5 rounded-full bg-emerald-500" />
                Open to work
              </Pill>
            ) : null}
            <Pill tone="outline">Flutter Developer</Pill>
          </motion.div>

          <motion.div variants={after(2)} className="flex flex-col gap-4 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:flex">
              <Magnetic enabled={interactive}>
                <Link href="/#projects" className={primaryBtn}>
                  <Play className="size-4 fill-current" aria-hidden="true" />
                  Explore My Work
                </Link>
              </Magnetic>
              <a href={profile.resume} download={profile.resumeFileName} className={glassBtn}>
                <Download className="size-4" aria-hidden="true" />
                Download Resume
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Quick actions">
              <ActionIcon href="/#projects" label="Explore work">
                <Play className="ml-0.5 size-5 fill-current" aria-hidden="true" />
              </ActionIcon>
              <ActionIcon href={profile.resume} download={profile.resumeFileName} label="Download resume">
                <Plus className="size-5" aria-hidden="true" />
              </ActionIcon>
              <ActionIcon href={profile.github} external label="GitHub">
                <GitHubIcon size={19} />
              </ActionIcon>
              <ActionIcon href={profile.linkedin} external label="LinkedIn">
                <LinkedInIcon size={18} />
              </ActionIcon>
              <ActionIcon href="/#contact" label="Contact">
                <Mail className="size-5" aria-hidden="true" />
              </ActionIcon>
            </div>
          </motion.div>

          {/* synopsis: two lines max on mobile (More/Less), line-by-line fade-in */}
          <div className="max-w-[38rem]">
            <motion.p
              id="hero-synopsis"
              variants={lines}
              className={cn("text-[1rem] leading-relaxed text-white/85 sm:text-[1.05rem]", !expanded && "max-sm:line-clamp-2")}
            >
              {profile.synopsis.map((l, i) => (
                <motion.span key={i} variants={line} className="sm:block">
                  {l}
                  {i < profile.synopsis.length - 1 ? " " : null}
                </motion.span>
              ))}
            </motion.p>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-controls="hero-synopsis"
              className="mt-1 min-h-11 text-sm font-bold text-white underline-offset-4 hover:underline sm:hidden"
            >
              {expanded ? "Less" : "More"}
            </button>
          </div>

          <motion.ul variants={after(4)} aria-label="Genres" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.92rem] font-semibold text-white/90">
            {profile.genres.map((g, i) => (
              <li key={g} className="flex items-center gap-2.5">
                {i > 0 ? (
                  <span aria-hidden="true" className="text-subtle">
                    •
                  </span>
                ) : null}
                <span className="relative after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-name-accent after:transition-transform after:duration-300 hover:after:scale-x-100">
                  {g}
                </span>
              </li>
            ))}
          </motion.ul>

          <motion.ul variants={after(5)} aria-label="Details" data-testid="hero-meta" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.86rem] font-medium text-muted">
            <li className="whitespace-nowrap">
              <CountUp to={years} run={ready && !reduce} />+ Years Experience
            </li>
            <li className="flex items-center gap-2.5 whitespace-nowrap">
              <span aria-hidden="true" className="size-1 rounded-full bg-subtle" />
              <span>
                <CountUp to={projects.length} run={ready && !reduce} /> Projects
              </span>
            </li>
            <li className="flex items-center gap-2.5 whitespace-nowrap">
              <span aria-hidden="true" className="size-1 rounded-full bg-subtle" />
              <span>
                <CountUp to={liveOnPlay} run={ready && !reduce} /> Apps on Google Play
              </span>
            </li>
            <li className="flex items-center gap-2.5 whitespace-nowrap">
              <span aria-hidden="true" className="size-1 rounded-full bg-subtle" />
              {profile.location}
            </li>
          </motion.ul>

          <motion.p variants={after(6)} className="text-[0.88rem] text-muted">
            <span className="font-semibold text-subtle">Stack: </span>
            {profile.heroStack.map((s, i) => (
              <span key={s}>
                <Link href="/#skills" className="inline-flex min-h-6 items-center font-semibold text-white/85 underline-offset-4 transition-colors hover:text-accent hover:underline">
                  {s}
                </Link>
                {i < profile.heroStack.length - 1 ? ", " : null}
              </span>
            ))}
          </motion.p>
        </motion.div>
      </motion.div>

      {/* scroll cue */}
      <motion.div
        aria-hidden="true"
        data-testid="scroll-cue"
        style={reduce ? undefined : { opacity: cueOpacity }}
        className="pointer-events-none absolute right-[clamp(1rem,4vw,3.5rem)] bottom-[7.25rem] hidden flex-col items-center gap-2 text-[0.62rem] font-bold tracking-[0.3em] text-subtle uppercase sm:flex"
      >
        Scroll
        <span className="relative h-9 w-px overflow-hidden bg-white/10">
          <span className={cn("absolute inset-0 bg-white/70", !reduce && "scroll-cue-line")} />
        </span>
      </motion.div>

      <HeroTabs />
      <TechMarquee />
    </section>
  );
}
