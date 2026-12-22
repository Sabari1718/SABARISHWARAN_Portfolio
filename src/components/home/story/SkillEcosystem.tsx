"use client";

import { Fragment, useMemo, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutGrid } from "lucide-react";
import { GROUP_ICONS } from "./group-icons";
import { uiAccent } from "@/data/theme";
import { TechIcon, techColor } from "@/components/ui/TechIcon";
import { useContent, useEvidence } from "@/lib/content/context";
import { spotlightMove } from "@/lib/use-tilt";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;
type Vars = CSSProperties & Record<`--${string}`, string>;

const numberWords = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const word = (n: number) => numberWords[n] ?? String(n);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function Satellite({ name, angle }: { name: string; angle: number }) {
  return (
    <span className="sk-sat" style={{ "--a": `${angle}deg` } as Vars}>
      <span className="sk-sat-pos">
        <span className="sk-sat-chip" style={{ "--brand": techColor(name) ?? "var(--brand-red)" } as Vars}>
          <TechIcon name={name} size={18} />
        </span>
      </span>
    </span>
  );
}

function Orbit({ core, innerOrbit, outerOrbit }: { core: string[]; innerOrbit: string[]; outerOrbit: string[] }) {
  const [live, setLive] = useState(false);
  return (
    <motion.div
      aria-hidden="true"
      className="sk-orbit relative mx-auto aspect-square w-full max-w-[18rem] sm:max-w-[21rem]"
      data-live={live ? "" : undefined}
      onViewportEnter={() => setLive(true)}
      onViewportLeave={() => setLive(false)}
    >
      <span className="sk-orbit-glow" />
      <div className="sk-ring sk-ring-b">
        {outerOrbit.map((n, i) => (
          <Satellite key={n} name={n} angle={45 + (360 / outerOrbit.length) * i} />
        ))}
      </div>
      <div className="sk-ring sk-ring-a">
        {innerOrbit.map((n, i) => (
          <Satellite key={n} name={n} angle={(360 / innerOrbit.length) * i} />
        ))}
      </div>
      <div className="sk-core-disc">
        {core.slice(0, 2).map((name, i) => (
          <TechIcon key={name} name={name} size={i === 0 ? 38 : 34} />
        ))}
      </div>
    </motion.div>
  );
}

const onTilesMove = spotlightMove(".sk-tile");

/**
 * TECHNICAL SKILLS — a skill ecosystem. A spotlight on the core stack (Flutter & Dart, with an orbit of the Flutter
 * toolset and numbers drawn from the roles and projects), then every technology on the resume as a tile with its
 * brand mark. Category pills light up one group and let the rest recede (the layout never jumps). Each tile says
 * where the skill is used — projects and roles — instead of a made-up level.
 */
export function SkillEcosystem() {
  const { skills, experience: roles, projects } = useContent();
  const skillEvidence = useEvidence();

  const { categories, tiles, core, innerOrbit, outerOrbit, coreTitle, coreLine, coreStats, flutterApps } = useMemo(() => {
    const categories = skills.story.map((c) => ({
      id: c.id,
      label: c.title,
      icon: GROUP_ICONS[c.icon] ?? LayoutGrid,
      tone: uiAccent(c.color),
      blurb: c.tagline,
      skills: c.items,
    }));
    const group = (key: string) => skills.core.find((c) => c.id === key)?.skills ?? [];
    const core = group("core");
    /* one tile per resume skill: the line under each name is evidence, never a level — where the skill is actually used */
    const tiles = categories.flatMap((c) =>
      c.skills.map(({ name, label }) => {
        const ev = skillEvidence(name);
        const used = [ev.projects.length ? plural(ev.projects.length, "project") : "", ev.companies.length ? plural(ev.companies.length, "role") : ""].filter(Boolean);
        const where = [
          ev.projects.length ? `Projects: ${ev.projects.map((p) => p.title).join(", ")}` : "",
          ev.companies.length ? `Roles: ${ev.companies.join(", ")}` : "",
        ].filter(Boolean);
        return {
          name,
          label,
          cat: c.id,
          catLabel: c.label,
          tone: c.tone,
          color: techColor(name) ?? c.tone,
          core: core.includes(name),
          evidence: used.length ? used.join(" · ") : "On my resume",
          where: where.join(" — "),
        };
      }),
    );
    /* the core stack, in numbers taken from the roles and projects */
    const lead = core[0] ?? "";
    const leadEv = lead ? skillEvidence(lead) : { projects: [], companies: [] };
    const flutterApps = leadEv.projects;
    const coreLine = lead
      ? `The heart of my work: the stack behind ${
          leadEv.companies.length === roles.length ? "every role on my resume" : `${word(leadEv.companies.length)} of my ${word(roles.length)} roles`
        } and ${word(flutterApps.length)} of my ${word(projects.length)} projects.`
      : "";
    const coreStats = [
      { value: leadEv.companies.length, label: `${lead} roles` },
      { value: flutterApps.length, label: `${lead} projects` },
      { value: flutterApps.filter((p) => p.status === "Live on Google Play").length, label: "On Google Play" },
    ];
    const coreTitle = skills.core.find((c) => c.id === "core")?.title || "Core stack";
    return { categories, tiles, core, innerOrbit: group("orbit-inner"), outerOrbit: group("orbit-outer"), coreTitle, coreLine, coreStats, flutterApps };
  }, [skills, roles, projects, skillEvidence]);

  const [active, setActive] = useState("all");
  const current = categories.find((c) => c.id === active);
  const filters = [
    { id: "all", label: "All", icon: LayoutGrid, tone: "var(--brand-red)", count: tiles.length },
    ...categories.map((c) => ({ id: c.id, label: c.label, icon: c.icon, tone: c.tone, count: c.skills.length })),
  ];

  return (
    <div className="mt-10 sm:mt-12">
      {/* ---------- core stack ---------- */}
      {core.length ? (
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "0px 0px -8% 0px" }}
        transition={{ duration: 0.85, ease }}
        className="sk-spot"
      >
        <span aria-hidden="true" className="sk-spot-grid" />
        <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-14">
          <div className="min-w-0">
            <p className="flex items-center gap-2.5 text-[0.68rem] font-extrabold tracking-[0.3em] text-[#7fd4fa] uppercase">
              <span aria-hidden="true" className="sk-core-ping" />
              {coreTitle}
            </p>
            <h4 className="font-display mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[clamp(3rem,7.4vw,5.6rem)] leading-[0.86] tracking-[0.01em] text-white uppercase">
              {core.slice(0, 2).map((name, i) => (
                <Fragment key={name}>
                  {i > 0 ? (
                    <span aria-hidden="true" className="text-white/25">
                      &amp;
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-3">
                    <TechIcon name={name} size={46} className="sk-core-mark size-[0.62em]" />
                    {name}
                  </span>
                </Fragment>
              ))}
            </h4>
            <p className="mt-5 max-w-xl text-[1.02rem] leading-relaxed text-pretty text-muted">{coreLine}</p>

            <dl className="mt-7 grid max-w-lg grid-cols-3 gap-2.5 sm:gap-3">
              {coreStats.map((s) => (
                <div key={s.label} className="sk-stat flex flex-col">
                  <dt className="order-2 mt-1.5 text-[0.62rem] leading-snug font-extrabold tracking-[0.16em] text-subtle uppercase sm:text-[0.66rem]">{s.label}</dt>
                  <dd className="font-display order-1 text-[2.5rem] leading-none text-white sm:text-[2.9rem]">{s.value}</dd>
                </div>
              ))}
            </dl>

            <ul aria-label={`${core[0]} projects`} className="mt-6 flex flex-wrap gap-2">
              {flutterApps.map((p) => (
                <li key={p.slug} className="sk-app" title={p.status}>
                  <span aria-hidden="true" className={cn("size-1.5 rounded-full", p.status === "Live on Google Play" ? "bg-emerald-400" : "bg-amber-300")} />
                  {p.title}
                  <span className="sr-only"> ({p.status})</span>
                </li>
              ))}
            </ul>
          </div>
          <Orbit core={core} innerOrbit={innerOrbit} outerOrbit={outerOrbit} />
        </div>
      </motion.div>
      ) : null}

      {/* ---------- category filter ---------- */}
      <div className="mt-12 sm:mt-14">
        <div className="sk-scroll no-scrollbar -mx-1 overflow-x-auto px-1 py-1.5">
          <div role="group" aria-label="Highlight a skill category" className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
            {filters.map((f) => {
              const on = active === f.id;
              return (
                <button key={f.id} type="button" aria-pressed={on} onClick={() => setActive(f.id)} className="sk-pill" style={{ "--tone": f.tone } as Vars}>
                  {on ? (
                    <motion.span layoutId="sk-pill-bg" className="sk-pill-bg" style={{ borderRadius: 999 }} transition={{ type: "spring", stiffness: 420, damping: 36 }} />
                  ) : null}
                  <f.icon aria-hidden="true" className="relative size-4" style={{ color: f.tone }} />
                  <span className="relative">{f.label}</span>
                  <span className="sk-pill-count relative">{f.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div aria-live="polite" className="mt-4 min-h-[3rem] sm:min-h-[1.75rem]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={active}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease }}
              className="text-[0.95rem] leading-relaxed text-muted"
            >
              {current ? (
                <>
                  <span className="font-bold text-white">{current.label}</span>
                  <span aria-hidden="true" className="mx-2 text-white/25">
                    —
                  </span>
                  {current.blurb}
                </>
              ) : (
                <>
                  <span className="font-bold text-white">{tiles.length} technologies</span> from my resume, in {word(categories.length)} groups.
                </>
              )}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {/* ---------- every technology ---------- */}
      <ul aria-label="Technical skills" onPointerMove={onTilesMove} className="mt-6 grid grid-flow-dense grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-7">
        {tiles.map((t, i) => (
          <motion.li
            key={t.name}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -5% 0px" }}
            transition={{ duration: 0.55, ease, delay: (i % 7) * 0.045 }}
            className={cn("min-w-0", t.core && "col-span-2")}
          >
            <div
              className="sk-tile"
              data-core={t.core ? "" : undefined}
              data-state={active === "all" ? undefined : active === t.cat ? "on" : "off"}
              title={t.where || undefined}
              style={{ "--brand": t.color, "--tone": t.tone } as Vars}
            >
              <span aria-hidden="true" className="sk-tile-glow" />
              <span aria-hidden="true" className="sk-icon">
                <TechIcon name={t.name} size={t.core ? 30 : 22} />
              </span>
              <span className="relative min-w-0">
                <span className="sk-name block">{t.label}</span>
                <span className="mt-1 block text-[0.72rem] leading-snug font-semibold text-subtle">
                  {t.core ? <span className="text-[#7fd4fa]">Core · </span> : null}
                  {t.evidence}
                  <span className="sr-only">, {t.catLabel}</span>
                </span>
              </span>
              <span aria-hidden="true" className="sk-cat-dot" />
            </div>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
