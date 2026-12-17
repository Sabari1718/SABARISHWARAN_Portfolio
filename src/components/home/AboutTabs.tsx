"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Briefcase, GraduationCap } from "lucide-react";
import { capabilities, education, roles } from "@/data/experience";
import { profile } from "@/data/profile";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "journey", label: "Journey" },
  { id: "details", label: "Details" },
] as const;
type TabId = (typeof tabs)[number]["id"];

const ease = [0.22, 1, 0.36, 1] as const;

/* ---------- Journey: built only from src/data/experience.ts, oldest first ---------- */
type Milestone = { period: string; title: string; place: string; note: string; kind: "education" | "work"; current?: boolean };
const journey: Milestone[] = [
  ...[...education].reverse().map<Milestone>((e) => ({
    period: e.period,
    title: e.degree,
    place: `${e.institution}, ${e.location}`,
    note: e.score,
    kind: "education",
  })),
  ...[...roles].reverse().map<Milestone>((r) => ({
    period: r.period,
    title: r.title,
    place: `${r.company}, ${r.location} · ${r.type}`,
    note: r.highlights[0],
    kind: "work",
    current: r.current,
  })),
];

function Overview() {
  return (
    <div className="space-y-6">
      <p className="text-lg leading-relaxed text-pretty text-white/85">
        A Flutter and full-stack developer from Coimbatore. I build mobile apps and web platforms that people use every day —
        from roadside-assistance apps on Google Play to a live e-commerce store.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-white/[0.03] p-5 ring-1 ring-white/[0.07] ring-inset">
          <h3 className="text-sm font-bold tracking-[0.16em] text-accent uppercase">What I build</h3>
          <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">
            Production Flutter apps with maps, real-time location, push notifications and secure authentication — and full-stack
            web apps with Next.js, React, TypeScript and MongoDB.
          </p>
        </div>
        <div className="rounded-2xl bg-white/[0.03] p-5 ring-1 ring-white/[0.07] ring-inset">
          <h3 className="text-sm font-bold tracking-[0.16em] text-accent uppercase">How I work</h3>
          <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">
            Clean architecture, predictable state and the details users notice — loading states, error handling and smooth flows.
            I own features end to end: API integration, UI, debugging and release.
          </p>
        </div>
      </div>
      <div>
        <h3 className="text-sm font-bold tracking-[0.16em] text-white/70 uppercase">What I do</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {capabilities.map((c) => (
            <li key={c} className="rounded-full bg-white/[0.05] px-3.5 py-1.5 text-sm font-medium text-white/85 ring-1 ring-white/10 ring-inset">
              {c}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Journey() {
  return (
    <ol className="relative space-y-6 border-l border-white/10 pl-7" aria-label="Development journey">
      {journey.map((m) => {
        const Icon = m.kind === "education" ? GraduationCap : Briefcase;
        return (
          <li key={m.title + m.period} className="relative">
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-0.5 -left-[2.6rem] flex size-8 items-center justify-center rounded-full ring-4 ring-ink",
                m.current ? "bg-accent text-ink" : "bg-card text-accent ring-ink",
              )}
            >
              <Icon className="size-4" />
            </span>
            <p className="text-xs font-bold tracking-[0.14em] text-subtle uppercase">
              {m.period}
              {m.current ? <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-accent normal-case tracking-normal">Current</span> : null}
            </p>
            <h3 className="mt-1 text-base font-bold text-white sm:text-lg">{m.title}</h3>
            <p className="text-sm text-white/70">{m.place}</p>
            <p className="mt-1.5 text-[0.92rem] leading-relaxed text-muted">{m.note}</p>
          </li>
        );
      })}
    </ol>
  );
}

function Details() {
  const rows: { label: string; value: React.ReactNode }[] = [
    { label: "Genres", value: profile.genres.join(" • ") },
    { label: "Role", value: profile.title },
    { label: "Based in", value: profile.location },
    { label: "Experience", value: profile.experience },
    { label: "Stack", value: profile.heroStack.join(", ") },
    {
      label: "Contact",
      value: (
        <span className="flex flex-col gap-1">
          <a href={`mailto:${profile.email}`} className="break-all text-white underline-offset-4 hover:text-accent hover:underline">
            {profile.email}
          </a>
          <span className="flex gap-4">
            <a href={profile.github} target="_blank" rel="noopener noreferrer" className="text-white underline-offset-4 hover:text-accent hover:underline">
              GitHub
            </a>
            <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="text-white underline-offset-4 hover:text-accent hover:underline">
              LinkedIn
            </a>
          </span>
        </span>
      ),
    },
  ];
  const shown = rows.filter((r) => r.value !== "" && r.value != null);
  return (
    <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {shown.map((r) => (
        <div key={r.label} className="border-t border-white/[0.07] pt-4">
          <dt className="text-xs font-bold tracking-[0.16em] text-subtle uppercase">{r.label}</dt>
          <dd className="mt-1.5 text-[0.98rem] font-medium text-white/90">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Streaming-style "Overview | Journey | Details" panel with an animated tab switch. */
export function AboutTabs() {
  const [active, setActive] = useState<TabId>("overview");
  const base = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = tabs.findIndex((t) => t.id === active);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setActive(tabs[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label="About Sabarishwaran" onKeyDown={onKeyDown} className="flex gap-6 border-b border-white/[0.08]">
        {tabs.map((t, i) => {
          const selected = active === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${t.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(t.id)}
              className={cn(
                "relative min-h-12 px-1 text-base font-bold transition-colors sm:text-lg",
                selected ? "text-white" : "text-subtle hover:text-white",
              )}
            >
              {t.label}
              {selected ? (
                <motion.span
                  layoutId="about-tab"
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-white"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={active}
          role="tabpanel"
          id={`${base}-panel-${active}`}
          aria-labelledby={`${base}-tab-${active}`}
          data-testid={`about-panel-${active}`}
          tabIndex={0}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35, ease }}
          className="pt-7 focus-visible:outline-offset-8"
        >
          {active === "overview" ? <Overview /> : active === "journey" ? <Journey /> : <Details />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
