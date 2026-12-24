"use client";

import { motion } from "framer-motion";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { headingSegmentClass, headingSegmentStyle, type HeadingSegment } from "@/lib/content/text";

const ease = [0.22, 1, 0.36, 1] as const;

interface CineTitleProps {
  text: string;
  as?: "h1" | "h2" | "h3";
  id?: string;
  className?: string;
  /** Words (exact match) rendered in red. */
  accent?: string[];
  /** Optional explicit colored segments (overrides `accent` word matching). */
  segments?: HeadingSegment[];
  delay?: number;
  /** "words" (default): each word rises out of its mask. "chars": letter by letter, a title-card reveal. */
  split?: "words" | "chars";
}

const charVariants = {
  hidden: { y: "108%", opacity: 0 },
  show: { y: "0%", opacity: 1, transition: { duration: 0.8, ease } },
};

/**
 * Cinematic typographic reveal: each word (or letter) rises out of its own mask, staggered, the first time
 * the heading scrolls into view. Screen readers get the plain text. Reduced motion: shown immediately
 * (MotionConfig reducedMotion="user" skips the transform).
 */
export function CineTitle({ text, as = "h2", id, className, accent = [], segments, delay = 0, split = "words" }: CineTitleProps) {
  const Tag = as;
  // every word carries its part's colour: brand red (class), white (inherited) or the admin's exact colour and weight
  const wordItems: { word: string; tone?: string; style?: { color?: string; fontWeight?: number } }[] =
    segments && segments.length > 0
      ? segments.flatMap((seg) =>
          seg.text
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map((word) => ({ word, tone: headingSegmentClass(seg, undefined), style: headingSegmentStyle(seg) })),
        )
      : text.split(" ").map((word) => ({ word, tone: accent.includes(word) ? "text-accent-2" : undefined }));

  if (split === "chars") {
    return (
      <Tag id={id} className={cn("font-display leading-[0.9] tracking-[0.015em] text-white", className)}>
        <span className="sr-only">{text}</span>
        <motion.span
          aria-hidden="true"
          className="block"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "0px 0px -8% 0px" }}
          variants={{ show: { transition: { staggerChildren: 0.035, delayChildren: delay } } }}
        >
          {wordItems.map(({ word: w, tone, style }, i) => (
            <Fragment key={i}>
              <span className={cn("inline-block overflow-hidden pt-[0.08em] pb-[0.04em] align-bottom whitespace-nowrap", tone)} style={style}>
                {[...w].map((ch, ci) => (
                  <motion.span key={ci} className="inline-block" variants={charVariants}>
                    {ch}
                  </motion.span>
                ))}
              </span>
              {i < wordItems.length - 1 ? " " : null}
            </Fragment>
          ))}
        </motion.span>
      </Tag>
    );
  }
  return (
    <Tag id={id} className={cn("font-display leading-[0.9] tracking-[0.015em] text-white", className)}>
      <span className="sr-only">{text}</span>
      <motion.span
        aria-hidden="true"
        className="block"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "0px 0px -8% 0px" }}
        variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: delay } } }}
      >
        {wordItems.map(({ word: w, tone, style }, i) => (
          <span key={i} className="inline-block overflow-hidden pt-[0.08em] pb-[0.04em] align-bottom">
            <motion.span
              className={cn("inline-block", tone)}
              style={style}
              variants={{ hidden: { y: "108%" }, show: { y: "0%", transition: { duration: 0.95, ease } } }}
            >
              {w}
            </motion.span>
            {i < wordItems.length - 1 ? "\u00A0" : null}
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}

interface SectionHeaderProps {
  eyebrow: ReactNode;
  title: string;
  id: string;
  accent?: string[];
  segments?: HeadingSegment[];
  description?: ReactNode;
  className?: string;
  /** Right-hand slot (actions, counters). */
  aside?: ReactNode;
}

/** Eyebrow (red rule + label) · huge condensed title · optional description and right-hand slot. */
export function SectionHeader({ eyebrow, title, id, accent, segments, description, className, aside }: SectionHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-6 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-3xl">
        <motion.p
          className="mb-3 inline-flex items-center gap-3 text-[0.72rem] font-extrabold tracking-[0.3em] text-accent-2 uppercase"
          initial={{ opacity: 0, x: -14 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease }}
        >
          <span aria-hidden="true" className="h-[2px] w-8 bg-accent shadow-[0_0_10px_rgba(var(--brand-rgb),0.9)]" />
          {eyebrow}
        </motion.p>
        <CineTitle id={id} text={title} accent={accent} segments={segments} split="chars" className="text-[clamp(3rem,9vw,6.5rem)]" />
        {description ? (
          <motion.div
            className="mt-4 max-w-2xl text-base leading-relaxed text-pretty text-muted sm:text-lg"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease, delay: 0.25 }}
          >
            {description}
          </motion.div>
        ) : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </div>
  );
}
