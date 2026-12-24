"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode , useContext } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SegmentedText } from "@/components/ui/SegmentedText";
import { useContent } from "@/lib/content/context";
import { scrollToSection } from "@/lib/smooth-scroll";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { ContentContextOptional } from "@/lib/content/context";

/*
 * Cinematic hand-off between a project poster and its full-screen detail page (/projects/<slug>):
 *   open: the poster's frame expands (clip-path) to fill the screen in the project's colours → the
 *         detail page loads underneath → the layer dissolves into the page's banner.
 *   back: a black curtain rises → the home page loads at "Sabari Originals" → the curtain lifts and the
 *         poster you came from glows.
 * The layer lives in the root layout, so it survives the route change it covers.
 */

type Rect = { top: number; left: number; width: number; height: number };
type Job = { id: number; kind: "open"; slug: string; rect: Rect } | { id: number; kind: "back"; slug: string | null };

export const PROJECT_RETURN_EVENT = "sabari:project-return";

let job: Job | null = null;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const read = () => job;

/** Start the poster → detail transition from the clicked element's on-screen rectangle. */
export function openProjectCinematic(slug: string, el: Element) {
  const r = el.getBoundingClientRect();
  job = { id: ++seq, kind: "open", slug, rect: { top: r.top, left: r.left, width: r.width, height: r.height } };
  emit();
}

/** Start the detail → "Sabari Originals" transition. */
export function backToProjectsCinematic(slug: string | null) {
  job = { id: ++seq, kind: "back", slug };
  emit();
}

function finish() {
  job = null;
  emit();
}

const isModified = (e: MouseEvent) => e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

/** "Back to Projects" link with the curtain transition (a normal link for new-tab clicks and reduced motion). */
export function BackToProjects({ slug, className, children }: { slug: string | null; className?: string; children: ReactNode }) {
  const reduce = usePrefersReducedMotion();
  const off = useContext(ContentContextOptional)?.settings.motion?.projectTransition === false;
  return (
    <Link
      href="/#projects"
      className={className}
      data-testid="back-to-projects"
      onClick={(e) => {
        if (reduce || off || isModified(e)) return;
        e.preventDefault();
        backToProjectsCinematic(slug);
      }}
    >
      {children}
    </Link>
  );
}

export function ProjectTransitionLayer() {
  const { projects, sections, text } = useContent();
  const current = useSyncExternalStore(subscribe, read, () => null);
  const router = useRouter();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const [covered, setCovered] = useState<number | null>(null); // id of the job whose cover animation finished

  const project = current?.kind === "open" ? (projects.find((p) => p.slug === current.slug) ?? null) : null;
  const number = project ? String(projects.indexOf(project) + 1).padStart(2, "0") : "";
  const target = current ? (current.kind === "open" ? `/projects/${current.slug}` : "/") : null;

  // 1) cover the screen, then navigate
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!current || !panel) return;
    const ease = "cubic-bezier(0.76, 0, 0.24, 1)";
    let anim: Animation;
    let navTimer = 0;
    if (current.kind === "open") {
      const { top, left, width, height } = current.rect;
      const inset = `inset(${top}px ${window.innerWidth - left - width}px ${window.innerHeight - top - height}px ${left}px round 8px)`;
      anim = panel.animate([{ clipPath: inset, opacity: 0.6 }, { clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1 }], {
        duration: 760,
        easing: ease,
        fill: "forwards",
      });
      navTimer = window.setTimeout(() => router.push(`/projects/${current.slug}`), 180);
    } else {
      anim = panel.animate([{ clipPath: "inset(100% 0px 0px 0px)" }, { clipPath: "inset(0% 0px 0px 0px)" }], { duration: 560, easing: ease, fill: "forwards" });
      navTimer = window.setTimeout(() => router.push("/#projects", { scroll: false }), 400);
    }
    const id = current.id;
    anim.finished.then(() => setCovered(id)).catch(() => {});
    // never leave the screen covered if something goes wrong
    const failsafe = window.setTimeout(finish, 6000);
    return () => {
      window.clearTimeout(navTimer);
      window.clearTimeout(failsafe);
    };
  }, [current, router]);

  // 2) once covered AND the destination is on screen: reveal it
  useEffect(() => {
    const panel = panelRef.current;
    if (!current || !panel || covered !== current.id || pathname !== target) return;
    let cancelled = false;
    const reveal = () => {
      if (cancelled) return;
      if (current.kind === "back") {
        scrollToSection("projects", { immediate: true });
        if (current.slug) window.dispatchEvent(new CustomEvent(PROJECT_RETURN_EVENT, { detail: current.slug }));
        panel
          .animate([{ clipPath: "inset(0% 0px 0% 0px)" }, { clipPath: "inset(0% 0px 100% 0px)" }], {
            duration: 680,
            easing: "cubic-bezier(0.76, 0, 0.24, 1)",
            fill: "forwards",
          })
          .finished.then(finish, finish);
      } else {
        window.scrollTo({ top: 0, behavior: "instant" });
        panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 620, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished.then(finish, finish);
      }
    };
    // two frames + a beat so the new page has painted under the layer
    const t = window.setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(reveal)), 140);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [current, covered, pathname, target]);

  if (!current) return null;

  return (
    <div
      ref={panelRef}
      key={current.id}
      aria-hidden="true"
      data-testid="project-transition"
      data-kind={current.kind}
      className="pointer-events-auto fixed inset-0 z-[85] overflow-hidden bg-ink"
      style={{ clipPath: current.kind === "back" ? "inset(100% 0px 0px 0px)" : undefined } as CSSProperties}
    >
      {current.kind === "open" && project ? (
        <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${project.theme.from} 0%, #0B0B0D 55%, #050505 85%)` }}>
          <div className="absolute inset-0 bg-[radial-gradient(60%_70%_at_75%_40%,rgba(var(--brand-rgb),0.25),transparent_70%)]" />
          {/* the title card appears once the frame has (nearly) filled the screen, never half-clipped */}
          <div className="gutter absolute inset-x-0 bottom-[16svh] [animation:so-fade_0.45s_ease_0.42s_both]">
            <p className="flex items-center gap-2 text-[0.72rem] font-extrabold tracking-[0.24em] text-accent-2 uppercase">
              <span className="font-display text-[1.15rem] leading-none tracking-normal">S</span>
              {text["project.original"]} · {number}
            </p>
            <p className="font-display mt-3 text-[clamp(3.2rem,12vw,7.25rem)] leading-[0.88] tracking-[0.01em] text-white uppercase">
              <SegmentedText segments={project.titleSegments} fallback={project.title} />
            </p>
          </div>
        </div>
      ) : (
        <div className="absolute inset-0 bg-black">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-accent-2 to-transparent shadow-[0_0_30px_6px_rgba(var(--brand-rgb),0.6)]" />
          <p className="font-display absolute inset-0 flex items-center justify-center text-[clamp(3rem,10vw,7rem)] tracking-[0.02em] text-white/10 uppercase">
            {sections.projects?.title || "Sabari Originals"}
          </p>
        </div>
      )}
    </div>
  );
}
