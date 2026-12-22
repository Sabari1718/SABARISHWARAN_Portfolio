"use client";

import { motion } from "framer-motion";
import { useEvidence } from "@/lib/content/context";
import type { EvidenceLookup } from "@/lib/content/evidence";
import { monogram } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** Glyph tile gradients cycle through the red palette so neighbouring cards differ. */
const tiles = [
  "linear-gradient(140deg,var(--brand-red),color-mix(in srgb, var(--brand-red) 53%, black))",
  "linear-gradient(140deg,var(--brand-red),var(--color-burgundy))",
  "linear-gradient(140deg,var(--brand-red),#151316)",
  "linear-gradient(140deg,var(--brand-red),var(--color-wine))",
  "linear-gradient(140deg,var(--brand-red),color-mix(in srgb, var(--brand-red) 16%, black))",
  "linear-gradient(140deg,var(--brand-red),color-mix(in srgb, var(--brand-red) 32%, black))",
];

function evidenceLines(skillEvidence: EvidenceLookup, skill: string): string[] {
  const { projects, companies, onResume } = skillEvidence(skill);
  const lines: string[] = [];
  if (projects.length) {
    const names = projects.slice(0, 2).map((p) => p.title);
    lines.push(`Used in ${names.join(", ")}${projects.length > 2 ? ` +${projects.length - 2}` : ""}`);
  }
  if (companies.length) lines.push(`At ${companies.join(" · ")}`);
  if (!lines.length) lines.push(onResume ? "Listed on my resume" : "Part of my toolkit");
  return lines;
}

const cardClass =
  "group relative overflow-hidden rounded-lg bg-card/85 p-4 ring-1 ring-white/[0.07] backdrop-blur-sm transition-[transform,box-shadow] duration-300 ring-inset hover:-translate-y-1 hover:shadow-[0_22px_44px_-24px_rgba(var(--brand-rgb),0.75)] sm:p-5";

/**
 * One technology: monogram tile, name and real evidence (projects / roles) — no proficiency scores.
 * `ghost` renders the same box without motion, for the invisible height sizer in SkillUniverse.
 */
export function SkillCard({ name, label, index, ghost = false }: { name: string; label?: string; index: number; ghost?: boolean }) {
  const body = <CardBody name={name} label={label ?? name} index={index} />;
  if (ghost) return <li className={cardClass}>{body}</li>;
  return (
    <motion.li
      data-testid="skill-card"
      variants={{
        hidden: { opacity: 0, y: 26, scale: 0.95 },
        show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, ease } },
        exit: { opacity: 0, y: -12, scale: 0.97, transition: { duration: 0.2 } },
      }}
      className={cardClass}
    >
      {body}
    </motion.li>
  );
}

function CardBody({ name, label, index }: { name: string; label: string; index: number }) {
  const lines = evidenceLines(useEvidence(), name);
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <span
          aria-hidden="true"
          className="font-display flex size-12 items-center justify-center rounded-md text-[1.55rem] leading-none tracking-[0.04em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] transition-transform duration-500 ease-[var(--ease-cinema)] group-hover:scale-110 group-hover:-rotate-3"
          style={{ background: tiles[index % tiles.length] }}
        >
          {monogram(label)}
        </span>
        <span aria-hidden="true" className="text-[0.66rem] font-bold text-subtle tabular-nums">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>
      <p className="font-display mt-4 text-[1.02rem] tracking-[0.06em] text-white">{label}</p>
      {lines.map((l) => (
        <p key={l} className="mt-1 text-[0.78rem] leading-snug text-muted">
          {l}
        </p>
      ))}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-accent to-transparent transition-transform duration-500 group-hover:scale-x-100" />
    </>
  );
}
