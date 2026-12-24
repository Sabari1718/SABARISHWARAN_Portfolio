"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { CornerDownLeft, Download, ExternalLink, Mail, Search, UserRound, type LucideIcon } from "lucide-react";
import { isSectionLink, navIcon } from "./nav-items";
import { ProjectArt } from "@/components/ui/ProjectArt";
import { useContent } from "@/lib/content/context";
import type { ProjectContent as Project, SiteContent } from "@/lib/content/types";
import { lockScroll, scrollToSection, unlockScroll } from "@/lib/smooth-scroll";
import { openGate } from "@/lib/viewer";
import { cn } from "@/lib/utils";

type Group = "Sections" | "Projects" | "Actions";

interface Entry {
  key: string;
  group: Group;
  title: string;
  subtitle: string;
  /** Extra searchable text. */
  keywords: string;
  action: { kind: "section"; id: string } | { kind: "route"; href: string } | { kind: "external"; href: string } | { kind: "download"; href: string; file: string } | { kind: "profile" };
  icon?: LucideIcon;
  project?: Project;
}

/** Everything comes from the published content: navigation, the project catalogue and the profile's real links. */
function buildEntries({ nav, projects, resume, social, profile, gate }: SiteContent): Entry[] {
  return [
  ...nav.items.map<Entry>((s) => ({
    key: `section-${s.key}`,
    group: "Sections",
    title: s.label,
    subtitle: s.hint,
    keywords: s.id,
    action: isSectionLink(s) ? { kind: "section", id: s.id } : /^https?:/i.test(s.href) ? { kind: "external", href: s.href } : { kind: "route", href: s.href },
    icon: navIcon(s.icon).icon,
  })),
  ...projects.map<Entry>((p) => ({
    key: `project-${p.slug}`,
    group: "Projects",
    title: p.title,
    subtitle: `${p.category} · ${p.status}`,
    keywords: [p.tagline, p.platform, ...p.stack].join(" "),
    action: { kind: "route", href: `/projects/${p.slug}` },
    project: p,
  })),
  ...(resume.visible && resume.url
    ? [{ key: "action-resume", group: "Actions", title: "Download resume", subtitle: "PDF", keywords: "cv resume pdf", action: { kind: "download", href: resume.url, file: resume.fileName }, icon: Download } satisfies Entry]
    : []),
  ...(gate.profiles.length
    ? [{ key: "action-profile", group: "Actions", title: "Change profile", subtitle: gate.heading, keywords: `profile switch viewer ${gate.profiles.map((p) => p.id).join(" ")}`, action: { kind: "profile" }, icon: UserRound } satisfies Entry]
    : []),
  ...social.map<Entry>((l) => ({
    key: `action-${l.platform === "github" || l.platform === "linkedin" ? l.platform : l.id}`,
    group: "Actions",
    title: l.label,
    subtitle: l.platform === "github" ? l.handle.replace(/^@/, "") : l.platform === "linkedin" ? "Profile" : l.handle || l.url.replace(/^https?:\/\//, ""),
    keywords: l.platform === "github" ? "code source repos" : l.platform === "linkedin" ? "linkedin profile connect" : `${l.platform} link`,
    action: { kind: "external", href: l.url },
    icon: ExternalLink,
  })),
  ...(profile.email
    ? [{ key: "action-email", group: "Actions", title: "Email", subtitle: profile.email, keywords: "mail contact hire", action: { kind: "external", href: `mailto:${profile.email}` }, icon: Mail } satisfies Entry]
    : []),
  ];
}

const groupOrder: Group[] = ["Sections", "Projects", "Actions"];

/**
 * Small fuzzy matcher: every query character must appear in order. Consecutive hits and hits at the
 * start of a word score higher; long gaps score lower. Returns null when there is no match.
 */
export function fuzzyScore(query: string, text: string): number | null {
  const q = query.toLowerCase().replace(/\s+/g, "");
  if (!q) return 0;
  const t = text.toLowerCase();
  let from = 0;
  let prev = -2;
  let score = 0;
  for (const ch of q) {
    const i = t.indexOf(ch, from);
    if (i === -1) return null;
    score += 1;
    if (i === prev + 1) score += 3;
    if (i === 0 || /[\s\-/·.&]/.test(t[i - 1])) score += 2;
    score -= Math.min(i - from, 6) * 0.15;
    prev = i;
    from = i + 1;
  }
  return score;
}

const rankOf = (list: Entry[], g: Group) => {
  const i = list.findIndex((e) => e.group === g);
  return i === -1 ? Infinity : i;
};

function rank(entries: Entry[], query: string) {
  if (!query.trim()) return entries;
  return entries
    .map((e) => {
      const title = fuzzyScore(query, e.title);
      const rest = fuzzyScore(query, `${e.subtitle} ${e.keywords}`);
      const score = Math.max(title === null ? -Infinity : title * 2, rest === null ? -Infinity : rest);
      return { e, score };
    })
    .filter((r) => r.score > -Infinity)
    .sort((a, b) => b.score - a.score)
    // drop weak, scattered matches (e.g. "road" spread across "Roles and timeline") once a strong one exists
    .filter((r, _, all) => r.score >= all[0].score * 0.4)
    .map((r) => r.e);
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const content = useContent();
  const entries = useMemo(() => buildEntries(content), [content]);
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");

  const results = useMemo(() => rank(entries, query), [entries, query]);
  // Grouped for display, keeping the ranked order inside each group; `flat` is the keyboard order.
  const grouped = useMemo(() => {
    let index = 0;
    // with a query, the group holding the best match comes first (results are already sorted by score)
    const order = query.trim()
      ? [...groupOrder].sort((a, b) => rankOf(results, a) - rankOf(results, b))
      : groupOrder;
    return order
      .map((g) => ({ group: g, items: results.filter((r) => r.group === g).map((entry) => ({ entry, index: index++ })) }))
      .filter((g) => g.items.length);
  }, [results, query]);
  const flat = useMemo(() => grouped.flatMap((g) => g.items.map((it) => it.entry)), [grouped]);
  const active = Math.min(activeIndex, Math.max(flat.length - 1, 0));

  // Open: remember focus, lock scroll, focus the input. Close: restore focus.
  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement as HTMLElement | null;
    lockScroll();
    inputRef.current?.focus();
    return () => {
      unlockScroll();
      restoreRef.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  // Keep the active option in view.
  useEffect(() => {
    if (!open) return;
    document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, uid]);

  const close = () => {
    onClose();
    setQuery("");
    setActiveIndex(0);
  };

  const run = (entry: Entry) => {
    const a = entry.action;
    close();
    if (a.kind === "section") {
      if (pathname === "/") {
        // let the overlay release the scroll lock first
        window.setTimeout(() => {
          scrollToSection(a.id);
          history.replaceState(null, "", a.id === "home" ? "/" : `/#${a.id}`);
        }, 30);
      } else {
        router.push(`/#${a.id}`);
      }
    } else if (a.kind === "route") {
      router.push(a.href);
    } else if (a.kind === "external") {
      if (a.href.startsWith("mailto:")) window.location.assign(a.href);
      else window.open(a.href, "_blank", "noopener,noreferrer");
    } else if (a.kind === "profile") {
      window.setTimeout(openGate, 30);
    } else {
      const link = document.createElement("a");
      link.href = a.href;
      link.download = a.file;
      link.click();
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(flat.length ? (active + 1) % flat.length : 0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(flat.length ? (active - 1 + flat.length) % flat.length : 0);
    } else if (e.key === "Enter" && e.target === inputRef.current) {
      e.preventDefault();
      if (flat[active]) run(flat[active]);
    } else if (e.key === "Tab") {
      // focus trap
      const focusables = [...(dialogRef.current?.querySelectorAll<HTMLElement>("input, button:not([disabled])") ?? [])];
      if (!focusables.length) return;
      e.preventDefault();
      const i = focusables.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? focusables.length - 1 : i - 1) : (i + 1) % focusables.length;
      focusables[next].focus();
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="cmdk"
          className="fixed inset-0 z-[80] flex items-start justify-center bg-ink/75 px-3 backdrop-blur-xl"
          style={{ paddingTop: "max(1rem, calc(env(safe-area-inset-top) + 9vh))" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(e) => e.target === e.currentTarget && close()}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Search sections and projects"
            data-testid="command-palette"
            onKeyDown={onKeyDown}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-ink-2/95 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/10"
          >
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-wine via-accent to-accent-2" />
            <div className="flex items-center gap-3 border-b border-white/[0.07] px-4">
              <Search className="size-5 shrink-0 text-accent-2" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls={`${uid}-list`}
                aria-autocomplete="list"
                aria-activedescendant={flat.length ? `${uid}-opt-${active}` : undefined}
                aria-label="Search sections and projects"
                placeholder={content.text["search.placeholder"]}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                className="h-14 min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-subtle sm:h-16 sm:text-lg"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={close}
                className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-xs font-bold text-muted transition hover:text-white"
              >
                <kbd className="rounded-md bg-white/[0.07] px-2 py-1 font-sans ring-1 ring-white/10">Esc</kbd>
                <span className="sr-only">{content.text["search.close"]}</span>
              </button>
            </div>

            <div id={`${uid}-list`} role="listbox" aria-label="Results" data-lenis-prevent className="max-h-[min(62vh,30rem)] overflow-y-auto overscroll-contain p-2">
              {grouped.map(({ group, items }) => (
                <div key={group} role="group" aria-labelledby={`${uid}-${group}`} className="pb-1">
                  <p id={`${uid}-${group}`} className="px-3 pt-2 pb-1.5 text-[0.66rem] font-bold tracking-[0.18em] text-subtle uppercase">
                    {group}
                  </p>
                  {items.map(({ entry, index: i }) => {
                    const selected = i === active;
                    const Icon = entry.icon;
                    return (
                      <div
                        key={entry.key}
                        id={`${uid}-opt-${i}`}
                        role="option"
                        aria-selected={selected}
                        data-testid="cmdk-option"
                        onMouseMove={() => activeIndex !== i && setActiveIndex(i)}
                        onClick={() => run(entry)}
                        className={cn(
                          "relative flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 transition-colors",
                          selected ? "bg-white/[0.07] text-white" : "text-muted",
                        )}
                      >
                        {selected ? <span aria-hidden="true" className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-accent shadow-[0_0_10px_rgba(var(--brand-rgb),0.8)]" /> : null}
                        {entry.project ? (
                          <span className="relative h-10 w-16 shrink-0 overflow-hidden rounded-md ring-1 ring-white/10">
                            <ProjectArt project={entry.project} sizes="64px" />
                          </span>
                        ) : Icon ? (
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] ring-1 ring-white/10">
                            <Icon className="size-[18px]" aria-hidden="true" />
                          </span>
                        ) : null}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.95rem] font-semibold text-white">{entry.title}</span>
                          <span className="block truncate text-xs text-subtle">{entry.subtitle}</span>
                        </span>
                        {selected ? <CornerDownLeft className="size-4 shrink-0 text-subtle" aria-hidden="true" /> : null}
                      </div>
                    );
                  })}
                </div>
              ))}
              {!flat.length ? (
                <p className="px-3 py-10 text-center text-sm text-muted" role="status">
                  No matches for &ldquo;{query}&rdquo;.
                </p>
              ) : null}
            </div>

            <div className="hidden items-center gap-4 border-t border-white/[0.07] px-4 py-2.5 text-[0.7rem] text-subtle sm:flex">
              <span>
                <kbd className="font-sans text-muted">↑ ↓</kbd> navigate
              </span>
              <span>
                <kbd className="font-sans text-muted">Enter</kbd> open
              </span>
              <span>
                <kbd className="font-sans text-muted">Esc</kbd> close
              </span>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
