"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { CalendarDays, Globe, MapPin, Trophy } from "lucide-react";
import { isSafeColorValue, rgbChannels } from "@/lib/content/display";
import { TechIcon } from "@/components/ui/TechIcon";
import { useContent } from "@/lib/content/context";
import type { RoleContent as Role } from "@/lib/content/types";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { useTilt } from "@/lib/use-tilt";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

function TimelineItem({ role, index, total }: { role: Role; index: number; total: number }) {
  const { text } = useContent();
  const tilt = useTilt<HTMLElement>(2.5, 3.5);
  const [from, to] = role.period.split(/\s+[–-]\s+/);
  // "In this role": the technologies listed on the role (admin → Experience; first filled from the resume text)
  const stack = role.technologies;
  const view = { once: true, margin: "0px 0px -12% 0px" } as const;

  return (
    <li className="tl-item relative pl-11 sm:pl-14 lg:grid lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-x-20 lg:pl-0">
      {/* the dates, on the rail's left (desktop) */}
      <motion.div
        initial={{ opacity: 0, x: -18 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={view}
        transition={{ duration: 0.7, ease }}
        className="hidden pt-9 text-right lg:block"
        aria-hidden="true"
      >
        <p className="font-display text-[2.1rem] leading-none tracking-[0.02em] text-white">{from}</p>
        <p className={cn("mt-1.5 text-[0.7rem] font-extrabold tracking-[0.26em] uppercase", role.current ? "text-accent-2" : "text-subtle")}>
          {to ? `→ ${to}` : null}
        </p>
      </motion.div>

      {/* the node on the rail */}
      <motion.span
        aria-hidden="true"
        initial={{ scale: 0.3, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, margin: "0px 0px -22% 0px" }}
        transition={{ duration: 0.55, ease, delay: 0.1 }}
        className={cn("tl-node", role.current && "tl-node-now")}
      />

      <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={view} transition={{ duration: 0.85, ease }}>
        <article {...tilt} data-current={role.current ? "" : undefined} className="tl-card group" style={accentStyle(role.accentColor)}>
          <span aria-hidden="true" className="tl-spot" />
          {role.current ? <span aria-hidden="true" className="tl-now-line" /> : null}

          <header className="relative">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="mr-auto text-[0.68rem] font-extrabold tracking-[0.3em] text-subtle tabular-nums">
                CHAPTER {String(total - index).padStart(2, "0")}
              </span>
              {role.current ? (
                <span className="tl-badge-now">
                  <span aria-hidden="true" className="tl-live" />
                  {text["career.current"]}
                </span>
              ) : null}
              <span className="tl-type">{role.type}</span>
            </div>
            <h4 className="font-display mt-3 flex items-center gap-3 text-[clamp(2.3rem,4.4vw,3.3rem)] leading-[0.9] tracking-[0.02em] text-white uppercase">
              {role.logo ? (
                <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Image src={role.logo} alt="" fill sizes="44px" className="object-contain p-1" />
                </span>
              ) : null}
              {role.company}
            </h4>
            <p className="mt-2 text-[1.05rem] font-bold text-white/90">{role.title}</p>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[0.82rem] font-semibold text-muted">
              <li className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-[15px] text-accent-2" aria-hidden="true" />
                {role.period}
              </li>
              {role.location ? (
                <li className="inline-flex items-center gap-1.5">
                  <MapPin className="size-[15px] text-accent-2" aria-hidden="true" />
                  {role.location}
                </li>
              ) : null}
              {role.website ? (
                <li>
                  <a href={role.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 underline-offset-4 hover:text-white hover:underline">
                    <Globe className="size-[15px] text-accent-2" aria-hidden="true" />
                    {text["career.website"]}
                  </a>
                </li>
              ) : null}
            </ul>
            {role.description ? <p className="mt-4 text-[0.95rem] leading-relaxed text-white/80">{role.description}</p> : null}
          </header>

          <motion.ul
            className="relative mt-6 space-y-3 border-t border-white/[0.07] pt-6"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "0px 0px -8% 0px" }}
            variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } } }}
          >
            {role.highlights.map((h) => (
              <motion.li
                key={h}
                variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.55, ease } } }}
                className="flex gap-3.5 text-[0.95rem] leading-relaxed text-white/80"
              >
                <span aria-hidden="true" className="tl-tick" />
                <span>{h}</span>
              </motion.li>
            ))}
          </motion.ul>

          {role.achievements.length ? (
            <ul className="relative mt-5 space-y-2">
              {role.achievements.map((a) => (
                <li key={a} className="flex gap-3 text-[0.92rem] leading-relaxed font-semibold text-white/85">
                  <Trophy className="mt-1 size-4 shrink-0 text-accent-2" aria-hidden="true" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {stack.length ? (
            <div className="relative mt-6 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[0.64rem] font-extrabold tracking-[0.24em] text-subtle uppercase">{text["career.inRole"]}</span>
              {stack.map((s) => (
                <span key={s} className="tl-chip">
                  <TechIcon name={s} size={13} />
                  {s}
                </span>
              ))}
            </div>
          ) : null}
        </article>
      </motion.div>
    </li>
  );
}

/**
 * WORK EXPERIENCE — a vertical career timeline, newest first. The rail fills with red as you scroll through it
 * (a glowing tip leads the way); each node lights up and each role card rises in, its responsibilities
 * following one by one. The current role carries a live badge, a red top edge and a pulsing node — no red fill.
 * Every word on the cards is the resume's (src/data/experience.ts); "In this role" lists the resume technologies
 * that the role's own text names.
 */
export function CareerTimeline() {
  const roles = useContent().experience;
  const ref = useRef<HTMLOListElement>(null);
  const reduce = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.35 });
  const tip = useTransform(progress, (v) => `${(v * 100).toFixed(2)}%`);

  return (
    <div className="relative mt-12 sm:mt-14">
      <div aria-hidden="true" className="tl-rail">
        <motion.span className="tl-fill" style={{ scaleY: reduce ? 1 : progress }} />
        <motion.span className="tl-tip" style={{ top: reduce ? "100%" : tip }} />
      </div>
      <ol ref={ref} data-testid="resume-roles" className="space-y-8 sm:space-y-10">
        {roles.map((role, i) => (
          <TimelineItem key={role.id} role={role} index={i} total={roles.length} />
        ))}
      </ol>
    </div>
  );
}

/** A role's own accent colour (admin → Work Experience) recolours its card's highlights; empty = the brand red. */
function accentStyle(color: string | undefined): React.CSSProperties | undefined {
  if (!color || !isSafeColorValue(color)) return undefined;
  const rgb = rgbChannels(color);
  return { "--color-accent-2": color, "--brand-red": color, ...(rgb ? { "--brand-rgb": rgb } : {}) } as React.CSSProperties;
}
