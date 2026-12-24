"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { animate, motion, useInView, useScroll, useSpring } from "framer-motion";
import { Award, CalendarRange, Globe, GraduationCap, Hourglass, Landmark, MapPin } from "lucide-react";
import { useContent } from "@/lib/content/context";
import type { EducationContent as Education } from "@/lib/content/types";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { useTilt } from "@/lib/use-tilt";

const ease = [0.22, 1, 0.36, 1] as const;

/* ---------- reading the records (everything shown is derived from the CMS fields, nothing invented) ---------- */

/** "Master of Computer Applications (MCA)" → Master's degree; "B.Sc. …" → Bachelor's degree. */
function level(degree: string) {
  if (/^master/i.test(degree)) return "Master's degree";
  if (/^(b\.?\s?sc|bachelor)/i.test(degree)) return "Bachelor's degree";
  return "Degree";
}
/** "(MCA)" → MCA; otherwise the first word ("B.Sc."). */
function shortName(degree: string) {
  return degree.match(/\(([^)]+)\)/)?.[1] ?? degree.split(" ")[0];
}
/** The subject under the short name: "B.Sc. Computer Science" → "Computer Science"; "Master of Computer Applications (MCA)" → "Computer Applications". */
function subject(degree: string) {
  const plain = degree.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  const of = /\bof\s+(.+)$/i.exec(plain);
  if (of) return of[1];
  const rest = plain.split(" ").slice(1).join(" ");
  return rest || plain;
}
/** "CGPA 8.0" → { label: "CGPA", value: 8 } (the text is shown exactly as on the resume). */
function splitScore(score: string) {
  const m = /^([A-Za-z]+)\s+([\d.]+)/.exec(score.trim());
  if (!m) return null;
  const value = Number(m[2]);
  return Number.isFinite(value) ? { label: m[1], text: m[2], value } : null;
}
const toMonths = (ym: string) => {
  const m = /^(\d{4})-(\d{2})$/.exec(ym);
  return m ? Number(m[1]) * 12 + Number(m[2]) - 1 : null;
};
/** "2020-06" … "2023-05" → "3 years" (counted inclusively, as an academic programme runs). */
function duration(start: string, end: string) {
  const a = toMonths(start);
  const b = toMonths(end);
  if (a === null || b === null || b < a) return "";
  const months = b - a + 1;
  if (months % 12 === 0) return `${months / 12} ${months === 12 ? "year" : "years"}`;
  const y = Math.floor(months / 12);
  return y ? `${y} yr ${months % 12} mo` : `${months} months`;
}
const yearOf = (ym: string, period: string, which: 0 | 1) => {
  const y = /^(\d{4})/.exec(ym)?.[1];
  if (y) return y;
  const ys = period.match(/\d{4}/g) ?? [];
  return (which === 0 ? ys[0] : ys[ys.length - 1]) ?? "";
};

/* ---------- the CGPA ring: fills to the score (out of 10) and counts up once it is on screen ---------- */

function ScoreRing({ label, text, value, delay }: { label: string; text: string; value: number; delay: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -4% 0px" });
  const reduce = usePrefersReducedMotion();
  const share = Math.min(1, Math.max(0, value / 10));
  const decimals = text.includes(".") ? text.split(".")[1].length : 0;

  useEffect(() => {
    if (!inView || reduce || !num.current) return;
    const el = num.current;
    const controls = animate(0, value, {
      duration: 1.6,
      delay: delay + 0.35,
      ease,
      onUpdate: (v) => (el.textContent = v.toFixed(decimals)),
    });
    return () => controls.stop();
  }, [inView, reduce, value, delay, decimals]);

  return (
    <div ref={ref} className="edx-ring" role="img" aria-label={`${label} ${text} out of 10`}>
      <svg viewBox="0 0 120 120" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
        <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="7" />
        {/* tick marks: one per point of the 10-point scale */}
        {Array.from({ length: 10 }, (_, i) => (
          <line key={i} x1="60" y1="4.5" x2="60" y2="8.5" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" transform={`rotate(${i * 36} 60 60)`} />
        ))}
        <motion.circle
          cx="60"
          cy="60"
          r="50"
          fill="none"
          stroke="var(--brand-red)"
          strokeWidth="7"
          strokeLinecap="round"
          className="edx-ring-arc"
          initial={{ pathLength: 0 }}
          animate={inView || reduce ? { pathLength: share } : undefined}
          transition={reduce ? { duration: 0 } : { duration: 1.6, delay: delay + 0.35, ease }}
        />
      </svg>
      <div aria-hidden="true" className="relative flex flex-col items-center leading-none">
        <span ref={num} className="font-display text-[2.15rem] text-white tabular-nums sm:text-[2.4rem]">
          {text}
        </span>
        <span className="mt-1 text-[0.56rem] font-extrabold tracking-[0.3em] text-white/60">
          {label}
          <span className="text-white/35"> /10</span>
        </span>
      </div>
    </div>
  );
}

/* ---------- one degree ---------- */

function EduCard({ edu, index }: { edu: Education; index: number }) {
  const { text } = useContent();
  const tilt = useTilt<HTMLElement>(3, 4.5);
  const photo = edu.photo;
  const score = splitScore(edu.score);
  const span = duration(edu.startDate, edu.endDate);
  const from = yearOf(edu.startDate, edu.period, 0);
  const to = yearOf(edu.endDate, edu.period, 1);
  const delay = index * 0.14;

  return (
    <motion.article
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.85, ease, delay }}
      className="h-full"
    >
      <div {...tilt} className="edx-card group">
        <span aria-hidden="true" className="edx-edge" />

        {/* the campus, large: a cinematic frame with the degree set over it */}
        <div className={photo ? "edx-media" : "edx-media edx-media-plain"}>
          {photo ? (
            <Image
              src={photo.src}
              title={edu.photoCredit?.text}
              aria-description={edu.photoCredit?.text}
              alt={photo.alt ?? `${edu.institution} campus`}
              fill
              quality={90}
              {...(photo.blurDataURL ? { placeholder: "blur" as const, blurDataURL: photo.blurDataURL } : {})}
              sizes="(min-width: 1024px) 46vw, (min-width: 640px) 88vw, 100vw"
              className="edx-photo"
              style={edu.photoPosition ? { objectPosition: edu.photoPosition } : undefined}
            />
          ) : (
            <GraduationCap aria-hidden="true" className="absolute top-1/2 left-1/2 size-28 -translate-x-1/2 -translate-y-1/2 text-white/[0.06]" strokeWidth={1} />
          )}
          <span aria-hidden="true" className="edx-shade" />
          <span aria-hidden="true" className="edx-glare" />

          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-5">
            <span className="edx-chip">
              <GraduationCap className="size-3.5" aria-hidden="true" />
              {level(edu.degree)}
            </span>
            {from || to ? (
              <span className="edx-chip edx-chip-years tabular-nums">
                {from}
                {from && to ? <span aria-hidden="true" className="text-accent-2"> — </span> : null}
                {from && to ? <span className="sr-only"> to </span> : null}
                {to}
              </span>
            ) : null}
          </div>

          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
            <p aria-hidden="true" className="edx-short font-display">
              {shortName(edu.degree)}
            </p>
            <p aria-hidden="true" className="mt-1 text-[0.7rem] font-extrabold tracking-[0.32em] text-white/80 uppercase sm:text-xs">
              {subject(edu.degree)}
            </p>
          </div>

        </div>

        {/* the record */}
        <div className="relative flex flex-1 flex-col px-5 pt-5 pb-11 sm:px-7 sm:pt-7 sm:pb-12">
          <div className="flex items-start justify-between gap-5 max-[420px]:flex-col max-[420px]:items-center">
            <div className="min-w-0">
              <h4 className="font-display text-[1.28rem] leading-tight text-balance text-white sm:text-[1.5rem]">{edu.degree}</h4>
              {edu.specialization ? <p className="mt-1.5 text-[0.82rem] font-bold tracking-[0.08em] text-accent-2 uppercase">{edu.specialization}</p> : null}
              <p className="mt-3 flex items-start gap-2.5 text-[0.98rem] font-semibold text-white/80">
                {edu.logo ? (
                  <span className="relative mt-0.5 size-6 shrink-0 overflow-hidden rounded bg-white/10">
                    <Image src={edu.logo.src} alt="" fill sizes="24px" className="object-contain" />
                  </span>
                ) : (
                  <Landmark className="mt-0.5 size-[18px] shrink-0 text-accent-2" aria-hidden="true" />
                )}
                {edu.institution}
              </p>
              {edu.website ? (
                <a href={edu.website} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-[0.82rem] font-semibold text-muted underline-offset-4 hover:text-white hover:underline">
                  <Globe className="size-[15px] text-accent-2" aria-hidden="true" />
                  {text["education.website"]}
                </a>
              ) : null}
            </div>
            {score ? <ScoreRing {...score} delay={delay} /> : null}
          </div>

          {edu.description ? <p className="mt-4 text-[0.92rem] leading-relaxed text-muted">{edu.description}</p> : null}
          {edu.details.length ? (
            <ul className="mt-3 space-y-1.5 text-[0.88rem] leading-relaxed text-white/75">
              {edu.details.map((d) => (
                <li key={d} className="flex gap-2">
                  <span aria-hidden="true" className="mt-[0.6em] size-1 shrink-0 rounded-full bg-accent-2" />
                  {d}
                </li>
              ))}
            </ul>
          ) : null}

          <dl className="edx-facts mt-auto">
            <div>
              <dt>
                <CalendarRange aria-hidden="true" />
                {text["education.duration"]}
              </dt>
              <dd>{edu.period}</dd>
            </div>
            {span ? (
              <div>
                <dt>
                  <Hourglass aria-hidden="true" />
                  {text["education.programme"]}
                </dt>
                <dd>{span}</dd>
              </div>
            ) : null}
            {edu.location ? (
              <div>
                <dt>
                  <MapPin aria-hidden="true" />
                  {text["education.location"]}
                </dt>
                <dd>{edu.location}</dd>
              </div>
            ) : null}
            {/* a score the ring cannot draw (not "CGPA 8.0"-shaped) is still shown, as written */}
            {!score && edu.score ? (
              <div>
                <dt>
                  <Award aria-hidden="true" />
                  Score
                </dt>
                <dd>{edu.score}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      </div>
    </motion.article>
  );
}

/* ---------- the academic timeline ---------- */

/**
 * The years at the joints of the rail, for the order the admin chose: oldest first reads 2020 → 2023 → 2025 (the
 * newest at the end), newest first reads 2025 → 2023 → 2020 (the newest at the start). Any other order has no
 * shared joints, so the years stay on the cards only.
 */
function railNodes(steps: { from: string; to: string; key: string }[]): { years: string[]; now: number } | null {
  if (steps.length < 2) return steps.length ? { years: [steps[0].from, steps[0].to], now: 1 } : null;
  const pairs = steps.slice(1).map((s, i) => [steps[i].key, s.key] as const);
  if (pairs.every(([a, b]) => a <= b)) return { years: [steps[0].from, ...steps.map((s) => s.to)], now: steps.length };
  if (pairs.every(([a, b]) => a >= b)) return { years: [steps[0].to, ...steps.map((s) => s.from)], now: 0 };
  return null;
}

/** Desktop: a rail across the cards: one segment per degree, drawn in order, a light travelling along it. */
function Rail({ steps }: { steps: { name: string; from: string; to: string; key: string }[] }) {
  const nodes = railNodes(steps);
  return (
    <div aria-hidden="true" className="edx-rail relative mb-10 hidden lg:block">
      <div className="relative mx-[3%] h-[2px]">
        <span className="absolute inset-0 rounded-full bg-white/[0.07]" />
        {steps.map((s, i) => (
          <div key={s.name + i} className="absolute inset-y-0" style={{ left: `${(i / steps.length) * 100}%`, width: `${100 / steps.length}%` }}>
            <motion.span
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, margin: "0px 0px -10% 0px" }}
              transition={{ duration: 1.1, ease, delay: 0.25 + i * 0.7 }}
              className="edx-seg absolute inset-0 origin-left"
            />
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "0px 0px -10% 0px" }}
              transition={{ duration: 0.6, ease, delay: 0.55 + i * 0.7 }}
              className="absolute -top-9 left-1/2 -translate-x-1/2 text-center whitespace-nowrap"
            >
              <span className="text-[0.72rem] font-extrabold tracking-[0.26em] text-white uppercase">{s.name}</span>
            </motion.span>
            {/* the stem down to its card */}
            <motion.span
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease, delay: 0.9 + i * 0.7 }}
              className="edx-stem absolute top-0 left-1/2 h-10 w-px origin-top"
            />
          </div>
        ))}
        <span className="edx-comet" />
        {(nodes?.years ?? []).map((y, i) => (
          <motion.span
            key={`${y}-${i}`}
            initial={{ opacity: 0, scale: 0.3 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease, delay: 0.2 + i * 0.7 }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${(i / steps.length) * 100}%` }}
          >
            <span className={i === nodes?.now ? "edx-node edx-node-now block" : "edx-node block"} />
            <span className="absolute top-5 left-1/2 -translate-x-1/2 text-xs font-bold text-white/55 tabular-nums">{y}</span>
          </motion.span>
        ))}
      </div>
    </div>
  );
}

/**
 * EDUCATION — a premium academic showcase: an animated timeline joining the two degrees (across the cards on
 * desktop, down their side on phones and tablets, drawn as you scroll), and for each degree a large, sharp
 * photograph of the actual campus (admin → Education → College photo, one per entry) under a cinematic grade, with the CGPA as a ring that
 * fills to the score. Tilt, image zoom and a lit edge follow the pointer (mouse only); reduced motion keeps it
 * all still. Everything comes from the CMS (admin → Education), in the display order set there.
 */
export function EducationShowcase() {
  const education = useContent().education;
  const track = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: track, offset: ["start 80%", "end 60%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.4 });

  // in the admin's display order (admin → Education, drag to reorder)
  const ordered = education;
  const steps = ordered.map((e) => ({ name: shortName(e.degree), from: yearOf(e.startDate, e.period, 0), to: yearOf(e.endDate, e.period, 1), key: e.startDate || e.period }));
  if (!ordered.length) return null;

  return (
    <div className="mt-12 sm:mt-14 lg:mt-20">
      <Rail steps={steps} />
      <div ref={track} className="relative">
        {/* phones / tablets: the same path, down the left edge, filled as you scroll */}
        <span aria-hidden="true" className="edx-vline lg:hidden">
          <motion.span className="edx-vfill" style={{ scaleY: reduce ? 1 : progress }} />
        </span>
        <ol className="edx-grid grid gap-10 lg:gap-7" style={{ "--n": String(ordered.length) } as CSSProperties}>
          {ordered.map((e, i) => (
            <li key={e.id} className="edx-item relative min-w-0 pl-9 sm:pl-12 lg:pl-0">
              <span aria-hidden="true" className="edx-vnode lg:hidden">
                <span className="edx-node block" />
              </span>
              <p aria-hidden="true" className="mb-3 text-[0.68rem] font-extrabold tracking-[0.3em] text-white/50 tabular-nums lg:hidden">
                {steps[i].from} — {steps[i].to}
              </p>
              <EduCard edu={e} index={i} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
