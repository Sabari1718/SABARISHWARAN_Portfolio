"use client";

import { Fragment, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, type Variants } from "framer-motion";
import { Download, Play } from "lucide-react";
import { HeroName, NAME_LETTERS_DONE as TITLE_DURATION, SHARED_TITLE_DURATION } from "./hero/HeroName";
import { HeroPortrait } from "./hero/HeroPortrait";
import { Magnetic } from "./hero/HeroBits";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { useContent } from "@/lib/content/context";
import { parseHeadingSegments } from "@/lib/content/text";
import { useOpeningVisible } from "@/lib/intro";
import { usePortraitArrival } from "@/lib/cinema/arrival";
import { heroToOpening } from "@/lib/cinema/to-opening";
import { scrollToSection } from "@/lib/smooth-scroll";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { useGateOpen } from "@/lib/viewer";

const ease = [0.22, 1, 0.36, 1] as const;

/** Deterministic embers (same on server and client). */
const embers = Array.from({ length: 14 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return {
    left: `${(38 + r(1) * 60).toFixed(1)}%`,
    bottom: `${(r(2) * 30).toFixed(1)}%`,
    "--d": `${(8 + r(3) * 9).toFixed(1)}s`,
    "--delay": `${(-r(4) * 14).toFixed(1)}s`,
    "--x": `${((r(5) - 0.5) * 80).toFixed(0)}px`,
    "--o": (0.35 + r(6) * 0.55).toFixed(2),
  } as CSSProperties;
});

/** Atmosphere behind the portrait: red-black backdrop, slow light beams and drifting embers (the earlier
 *  planet/floor artwork, HeroVisual.tsx, gave way to the real portrait). */
function HeroArtwork({ background }: { background: { src: string } | null }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(80%_70%_at_74%_36%,color-mix(in_srgb,_var(--brand-red)_19%,_black)_0%,color-mix(in_srgb,_var(--brand-red)_8%,_black)_46%,#050505_82%)]">
      {background ? (
        // optional backdrop image (admin → Hero); the red atmosphere and embers stay on top of it
        // eslint-disable-next-line @next/next/no-img-element -- decorative, full-bleed
        <img src={background.src} alt="" className="absolute inset-0 size-full object-cover opacity-40" />
      ) : null}
      <div className="hero-beam right-[6%]" style={{ "--r": "28deg" } as CSSProperties} />
      <div className="hero-beam right-[34%] w-[22%]! opacity-70" style={{ "--r": "14deg", animationDelay: "-7s" } as CSSProperties} />
      {embers.map((style, i) => (
        <span key={i} className="ember" style={style} />
      ))}
    </div>
  );
}

/**
 * HOME — full-bleed cinematic billboard around Sabari's portrait. The artwork unveils first,
 * then the two roles, headline, description and actions rise in.
 * (The "experience · originals · Google Play · location" stats line was removed from the hero on request;
 * those facts still appear in About / Experience.) The portrait and the
 * atmosphere parallax on scroll. Starts once the series opening and the profile screen are out of the way.
 */
/** "Building Digital Experiences." + accent "Experiences." → the accent part in red. */
function splitAccent(text: string, accent: string): [string, string, string] {
  const i = accent ? text.lastIndexOf(accent) : -1;
  return i === -1 ? [text, "", ""] : [text.slice(0, i), accent, text.slice(i + accent.length)];
}

export function HeroSection() {
  const { hero, resume, social, settings } = useContent();
  const headingSegments = parseHeadingSegments(hero.heading, hero.headingAccent);
  const heroSocial = hero.showSocial ? social.filter((l) => l.showInHero) : [];
  const showResume = hero.showResume && resume.visible && Boolean(resume.url);
  const meta = [hero.experienceText, hero.location].filter(Boolean);
  const openingVisible = useOpeningVisible();
  const gateOpen = useGateOpen();
  const reduce = usePrefersReducedMotion();
  const fine = useFinePointer();
  const ready = !openingVisible && !gateOpen;
  const state = ready || reduce ? "show" : "hidden";
  // arriving with the flying portrait (SABARI card → hero): the copy starts once the picture has left its side.
  // Held for the whole entrance, so nothing re-times when the portrait lands.
  const arrival = usePortraitArrival();
  const [shared, setShared] = useState(false);
  if (arrival === "flying" && !shared) setShared(true);
  if (!ready && shared) setShared(false);
  const lead = reduce ? 0 : shared ? 0.31 : 0.12;
  const NAME_LETTERS_DONE = (shared ? SHARED_TITLE_DURATION : TITLE_DURATION) + lead;

  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const artY = useTransform(scrollYProgress, [0, 1], ["0%", "16%"]);
  const artScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const portraitY = useTransform(scrollYProgress, [0, 1], ["0%", "9%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

  const after = (i: number): Variants => ({
    hidden: { opacity: 0, y: 24 },
    show: { opacity: 1, y: 0, transition: { duration: shared ? .38 : 0.85, ease, delay: reduce ? 0 : NAME_LETTERS_DONE - 0.45 + i * 0.09 } },
  });

  // FLUTTER DEVELOPER ─ FULL-STACK DEVELOPER: one after the other, the red line draws in between
  const roles: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: reduce ? 0 : shared ? .065 : 0.16, delayChildren: reduce ? 0 : NAME_LETTERS_DONE - 0.5 } },
  };
  const role: Variants = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { duration: shared ? .4 : 0.8, ease } },
  };
  const sep: Variants = {
    hidden: { opacity: 0, scale: 0 },
    show: { opacity: 1, scale: 1, transition: { duration: shared ? .34 : 0.7, ease } },
  };

  // BUILDING DIGITAL EXPERIENCES.: each word rises out of its own mask
  const headline: Variants = { hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : shared ? .04 : 0.09, delayChildren: reduce ? 0 : NAME_LETTERS_DONE - 0.4 } } };
  const word: Variants = { hidden: { y: "112%", rotate: 4 }, show: { y: "0%", rotate: 0, transition: { duration: shared ? .38 : 0.85, ease } } };
  const maskedWords = (text: string) =>
    text.split(/(\s+)/).map((part, i) =>
      part === "" ? null : /^\s+$/.test(part) ? (
        <Fragment key={i}>{part}</Fragment>
      ) : (
        <span key={i} className="hero-word">
          <motion.span variants={word} className="inline-block origin-bottom-left">
            {part}
          </motion.span>
        </span>
      ),
    );

  // the actions and social icons spring in one after another
  const actions: Variants = { hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : shared ? .035 : 0.08, delayChildren: reduce ? 0 : shared ? .68 : NAME_LETTERS_DONE - 0.1 } } };
  const socials: Variants = { hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : shared ? .026 : 0.07 } } };
  const action: Variants = {
    hidden: { opacity: 0, y: 26, scale: 0.9 },
    show: { opacity: 1, y: 0, scale: 1, transition: reduce ? { duration: 0 } : { type: "spring", stiffness: shared ? 440 : 260, damping: shared ? 32 : 19, opacity: { duration: 0.25 } } },
  };

  // The main button is PLAY: it replays the opening. Content published before that still stores the old default
  // ("Explore My Work" → /#projects), which now means PLAY; any other link set in admin → Hero is followed as before.
  const playsOpening = hero.ctaLink === "/#projects";
  const ctaText = /^explore my work$/i.test(hero.ctaText.trim()) ? "Play" : hero.ctaText;
  const ctaClass =
    "group/cta inline-flex h-13 min-w-[14.6rem] items-center justify-center gap-2.5 rounded-md bg-accent px-6 text-[0.86rem] font-extrabold tracking-[0.1em] text-white uppercase shadow-[0_16px_40px_-14px_rgba(var(--brand-rgb),0.95)] transition-[background-color,box-shadow] duration-300 hover:bg-accent-2 hover:shadow-[0_20px_50px_-12px_rgba(var(--brand-rgb),1)] sm:min-w-[15.2rem] sm:px-7";
  const ctaInner = (
    <>
      <Play className="size-5 fill-current transition-transform duration-300 group-hover/cta:scale-110" aria-hidden="true" />
      {ctaText}
    </>
  );

  // a "/#section" call to action scrolls smoothly on the home page; any other link navigates normally
  const ctaSection = /^\/#([a-z0-9-]+)$/i.exec(hero.ctaLink)?.[1] ?? null;
  const explore = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!ctaSection) return;
    e.preventDefault();
    scrollToSection(ctaSection);
    history.replaceState(null, "", `/#${ctaSection}`);
  };

  return (
    <section
      id="home"
      ref={ref}
      aria-labelledby="hero-title"
      data-testid="hero"
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden lg:min-h-[max(100svh,680px)]"
    >
      <motion.div aria-hidden="true" data-testid="hero-artwork" style={reduce ? undefined : { y: artY, scale: artScale }} className="absolute inset-0 -z-10">
        <HeroArtwork background={hero.background} />
      </motion.div>

      {/* legibility: top + bottom on phones/tablets (the portrait fades itself out), left-to-right on desktop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(5,5,5,0.55)_0%,transparent_10%,transparent_42%,rgba(5,5,5,0.55)_72%,#050505_100%)] lg:bg-[linear-gradient(90deg,#050505_0%,rgba(5,5,5,0.86)_30%,rgba(5,5,5,0.25)_52%,transparent_66%)]"
      />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-44 bg-gradient-to-t from-ink via-ink/70 to-transparent" />
      <div aria-hidden="true" className="grain pointer-events-none absolute inset-0 -z-10" />

      <HeroPortrait ready={ready} reduce={reduce} y={portraitY} />

      <motion.div
        style={reduce ? undefined : { y: contentY, opacity: contentOpacity }}
        className="gutter relative flex flex-1 flex-col justify-end pt-[calc(3.5rem+min(100vw,34rem)*0.8)] pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-20 lg:justify-center lg:pt-28 lg:pb-24"
      >
        <motion.div initial={reduce ? false : "hidden"} animate={state} className="max-w-[60rem] lg:max-w-[min(60rem,50vw)]">
          {hero.showAvailability || meta.length ? (
            <motion.p variants={after(0)} data-testid="hero-meta" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.72rem] font-bold tracking-[0.18em] text-muted uppercase">
              {hero.showAvailability ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/10 px-3 py-1 text-emerald-300 ring-1 ring-emerald-400/25 ring-inset">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-400" />
                  {hero.availabilityText}
                </span>
              ) : null}
              {meta.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </motion.p>
          ) : null}
          <HeroName ready={ready} reduce={reduce} lead={lead} shared={shared} />

          <motion.p
            variants={roles}
            data-testid="hero-role"
            className="mt-6 flex flex-col items-start gap-2.5 text-[0.86rem] font-extrabold tracking-[0.28em] text-white uppercase sm:flex-row sm:items-center sm:gap-5 sm:text-[0.98rem]"
          >
            <motion.span variants={role} className="whitespace-nowrap">
              {hero.primaryDesignation}
            </motion.span>
            {hero.secondaryDesignation ? (
            <>
            <motion.span
              variants={sep}
              aria-hidden="true"
              className="block h-[2px] w-9 origin-left rounded-full bg-gradient-to-r from-transparent via-accent-2 to-transparent shadow-[0_0_12px_rgba(var(--brand-rgb),0.95)] sm:h-[1.35em] sm:w-[2px] sm:origin-center sm:bg-gradient-to-b"
            />
            <span className="sr-only"> and </span>
            <motion.span variants={role} className="whitespace-nowrap">
              {hero.secondaryDesignation}
            </motion.span>
            </>
            ) : null}
          </motion.p>

          <motion.p variants={headline} data-testid="hero-headline" className="font-display mt-6 text-[clamp(2rem,5.4vw,3.4rem)] leading-[0.95] tracking-[0.025em] text-white uppercase">
            {headingSegments.map((seg, idx) => (
              <span key={idx} className={seg.color === "red" ? "text-accent-2" : undefined}>
                {idx > 0 ? " " : null}
                {maskedWords(seg.text)}
              </span>
            ))}
          </motion.p>

          <motion.p variants={after(2)} data-testid="hero-description" className="mt-3.5 max-w-xl text-[0.98rem] leading-relaxed text-pretty text-muted sm:text-lg">
            {hero.description}
          </motion.p>

          <motion.div variants={actions} className="mt-8 flex flex-wrap items-center gap-3">
            {hero.ctaText ? (
            <motion.span variants={action} className="inline-flex">
            <Magnetic enabled={fine && !reduce} strength={0.6}>
              {playsOpening ? (
                <button type="button" onClick={() => heroToOpening({ reduce })} aria-label={`${ctaText}: replay the opening`} data-testid="cta-explore" className={ctaClass}>
                  {ctaInner}
                </button>
              ) : (
                <Link href={hero.ctaLink} onClick={explore} data-testid="cta-explore" className={ctaClass}>
                  {ctaInner}
                </Link>
              )}
            </Magnetic>
            </motion.span>
            ) : null}
            {showResume ? (
            <motion.span variants={action} className="inline-flex">
            <a
              href={resume.url as string}
              download={resume.fileName}
              data-testid="cta-resume"
              className="inline-flex h-13 items-center gap-2.5 rounded-md bg-white/[0.14] px-6 text-[0.86rem] font-bold tracking-[0.1em] text-white uppercase ring-1 ring-white/15 backdrop-blur-md transition-[background-color,transform] duration-300 ring-inset hover:-translate-y-0.5 hover:bg-white/[0.22] sm:px-7"
            >
              <Download className="size-5" aria-hidden="true" />
              {hero.resumeText}
            </a>
            </motion.span>
            ) : null}
            {heroSocial.length ? (
            <motion.div variants={socials} className="flex items-center gap-2">
              {heroSocial.map((link) => (
                <motion.span key={link.id} variants={action} className="inline-flex">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${link.label} (opens in a new tab)`}
                  data-testid={`hero-${link.platform}`}
                  className="inline-flex size-13 items-center justify-center rounded-full bg-white/[0.06] text-white ring-1 ring-white/20 transition-[background-color,transform] duration-300 ring-inset hover:-translate-y-0.5 hover:bg-white/[0.14]"
                >
                  <SocialIcon link={link} size={20} />
                </a>
                </motion.span>
              ))}
            </motion.div>
            ) : null}
          </motion.div>
        </motion.div>
      </motion.div>

      {/* scroll cue (desktop only: on phones/tablets the content is bottom-anchored and would collide) */}
      {settings.showScrollCue ? (
      <motion.div
        aria-hidden="true"
        className="absolute bottom-7 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[0.62rem] font-bold tracking-[0.3em] text-subtle uppercase lg:flex"
        initial={{ opacity: 0 }}
        animate={{ opacity: state === "show" ? 1 : 0 }}
        transition={{ delay: reduce ? 0 : shared ? .8 : NAME_LETTERS_DONE + 0.4, duration: shared ? .33 : 0.8 }}
      >
        {settings.scrollCueText}
        <span className="relative h-9 w-px overflow-hidden bg-white/10">
          <span className="scroll-cue-line absolute inset-0 bg-accent-2" />
        </span>
      </motion.div>
      ) : null}
    </section>
  );
}
