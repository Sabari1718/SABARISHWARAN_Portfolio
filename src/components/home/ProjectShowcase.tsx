"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useScroll, useTransform } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProjectPoster } from "./projects/ProjectPoster";
import { openProjectCinematic, PROJECT_RETURN_EVENT } from "@/components/transitions/ProjectTransition";
import { CineTitle } from "@/components/ui/CineTitle";
import { useContent } from "@/lib/content/context";
import { accentWords } from "@/lib/content/text";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * PROJECTS — "SABARI ORIGINALS / SELECTED PROJECTS": a horizontal row of numbered posters (01–06, in
 * the order of src/data/projects.ts). Native swipe + scroll-snap on touch, arrows on desktop.
 * Hover (mouse): the poster tilts, lifts and previews the title, stack and "View Project".
 * Click / tap: the poster comes into focus and expands into its full-screen project page; coming back,
 * the poster you left from glows. (The older inline details panel, ProjectDetails.tsx, is no longer used.)
 */
export function ProjectShowcase() {
  const { projects, sections, settings } = useContent();
  const transitionOff = settings.motion?.projectTransition === false;
  const copy = sections.projects ?? { eyebrow: "", title: "Projects", accent: "", subtitle: "", description: "" };
  const ghost = (accentWords(copy.accent).join(" ") || copy.title.split(" ").pop() || "").toUpperCase();
  const reduce = usePrefersReducedMotion();
  const router = useRouter();
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [focusSlug, setFocusSlug] = useState<string | null>(null);
  const [returnSlug, setReturnSlug] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLUListElement>(null);
  const dragRef = useRef({ active: false, moved: false, startX: 0, startScroll: 0, lastX: 0, lastTime: 0, velocity: 0, raf: 0 });
  const [dragging, setDragging] = useState(false);

  // big outlined "ORIGINALS" drifting behind the heading
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] });
  const ghostX = useTransform(scrollYProgress, [0, 1], ["6%", "-18%"]);

  const update = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.deltaY === 0) return;
      const atStart = el.scrollLeft <= 1;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      if ((e.deltaY < 0 && atStart) || (e.deltaY > 0 && atEnd)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      el.removeEventListener("scroll", update);
      el.removeEventListener("wheel", onWheel);
      ro.disconnect();
    };
  }, [update]);

  // back from a project page: bring its poster into the row's view and let it glow for a moment
  useEffect(() => {
    let clear = 0;
    const onReturn = (e: Event) => {
      const slug = (e as CustomEvent<string>).detail;
      const row = scroller.current;
      const item = row?.querySelector<HTMLElement>(`[data-slug="${slug}"]`)?.closest("li");
      if (row && item) row.scrollTo({ left: Math.max(0, item.offsetLeft - row.clientWidth / 2 + item.offsetWidth / 2), behavior: "instant" });
      setReturnSlug(slug);
      window.clearTimeout(clear);
      clear = window.setTimeout(() => setReturnSlug(null), 2000);
    };
    window.addEventListener(PROJECT_RETURN_EVENT, onReturn);
    return () => {
      window.removeEventListener(PROJECT_RETURN_EVENT, onReturn);
      window.clearTimeout(clear);
    };
  }, []);

  const page = (dir: 1 | -1) => {
    scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const d = dragRef.current;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      cancelAnimationFrame(d.raf);
      d.active = true;
      d.moved = false;
      d.startX = e.clientX;
      d.lastX = e.clientX;
      d.lastTime = performance.now();
      d.velocity = 0;
      d.startScroll = el.scrollLeft;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!d.active) return;
      const dx = e.clientX - d.startX;
      if (!d.moved && Math.abs(dx) > 6) {
        d.moved = true;
        setDragging(true);
      }
      if (!d.moved) return;
      const now = performance.now();
      const dt = Math.max(1, now - d.lastTime);
      d.velocity = (d.lastX - e.clientX) / dt;
      d.lastX = e.clientX;
      d.lastTime = now;
      el.scrollLeft = d.startScroll - dx;
    };

    const stopDrag = () => {
      if (!d.active) return;
      d.active = false;
      if (!d.moved) return;
      setDragging(false);
      let v = d.velocity * 16;
      const step = () => {
        if (Math.abs(v) < 0.4) {
          d.moved = false;
          return;
        }
        el.scrollLeft += v;
        v *= 0.93;
        d.raf = requestAnimationFrame(step);
      };
      if (!reduce && Math.abs(v) > 0.8) {
        d.raf = requestAnimationFrame(step);
      } else {
        window.setTimeout(() => {
          d.moved = false;
        }, 60);
      }
    };

    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", stopDrag);
    window.addEventListener("pointercancel", stopDrag);
    return () => {
      cancelAnimationFrame(d.raf);
      el.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", stopDrag);
      window.removeEventListener("pointercancel", stopDrag);
    };
  }, [reduce]);

  /** Poster chosen: it steps forward while the others dim, then expands into the project page. */
  const opening = useRef(false);
  const open = (slug: string, el: HTMLElement) => {
    if (dragRef.current.moved) return;
    if (opening.current) return;
    if (reduce || transitionOff) {
      router.push(`/projects/${slug}`);
      return;
    }
    opening.current = true;
    setFocusSlug(slug);
    window.setTimeout(() => openProjectCinematic(slug, el), 220);
    // the transition covers the screen by now; un-dim the row in case this page is kept alive in the background
    window.setTimeout(() => {
      opening.current = false;
      setFocusSlug(null);
    }, 1600);
  };

  return (
    <section ref={sectionRef} id="projects" aria-labelledby="projects-heading" data-testid="projects" className="relative isolate overflow-hidden py-10 sm:py-14">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(55%_45%_at_12%_8%,rgba(var(--brand-rgb),0.19),transparent_70%),radial-gradient(45%_40%_at_95%_60%,rgba(var(--brand-rgb),0.128),transparent_70%)]" />
      <motion.p
        aria-hidden="true"
        style={reduce ? undefined : { x: ghostX }}
        className="font-display text-outline pointer-events-none absolute top-6 left-0 -z-10 text-[clamp(7rem,24vw,22rem)] leading-none whitespace-nowrap opacity-60 select-none"
      >
        {ghost} {ghost}
      </motion.p>

      <div className="gutter flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          <motion.p
            className="mb-3 inline-flex items-center gap-3 text-[0.72rem] font-extrabold tracking-[0.3em] text-accent-2 uppercase"
            initial={{ opacity: 0, x: -14 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease }}
          >
            <span aria-hidden="true" className="h-[2px] w-8 bg-accent shadow-[0_0_10px_rgba(var(--brand-rgb),0.9)]" />
            {copy.eyebrow}
          </motion.p>
          <CineTitle id="projects-heading" text={copy.title} accent={accentWords(copy.accent)} split="chars" className="text-[clamp(3.1rem,10vw,7rem)] uppercase" />
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease, delay: 0.25 }}
          >
            <p className="mt-3 text-[0.8rem] font-extrabold tracking-[0.3em] text-white uppercase" data-testid="projects-subheading">
              {copy.subtitle} <span className="text-subtle">· {String(projects.length).padStart(2, "0")} titles</span>
            </p>
            {copy.description ? <p className="mt-3 max-w-xl text-base leading-relaxed text-muted sm:text-lg">{copy.description}</p> : null}
          </motion.div>
        </div>

        <div className="hidden items-center gap-2 md:flex" role="group" aria-label="Scroll the projects row">
          {([-1, 1] as const).map((dir) => {
            const Icon = dir === 1 ? ChevronRight : ChevronLeft;
            const enabled = dir === 1 ? canNext : canPrev;
            return (
              <button
                key={dir}
                type="button"
                onClick={() => page(dir)}
                disabled={!enabled}
                aria-label={dir === 1 ? "Next projects" : "Previous projects"}
                data-testid={dir === 1 ? "posters-next" : "posters-prev"}
                className="inline-flex size-12 items-center justify-center rounded-full bg-white/[0.06] text-white ring-1 ring-white/15 transition-[background-color,opacity,transform] duration-300 ring-inset hover:bg-white hover:text-ink active:scale-90 disabled:opacity-30 disabled:hover:bg-white/[0.06] disabled:hover:text-white"
              >
                <Icon className="size-5" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="group/row relative mt-4 [--poster-w:clamp(9rem,39vw,13rem)] sm:mt-6 sm:[--poster-w:13.5rem] lg:[--poster-w:15rem] 2xl:[--poster-w:16.5rem]">
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 z-20 w-[clamp(1rem,4vw,3.5rem)] bg-gradient-to-r from-ink to-transparent transition-opacity duration-300",
            canPrev ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 z-20 w-[clamp(2rem,8vw,6rem)] bg-gradient-to-l from-ink to-transparent transition-opacity duration-300",
            canNext ? "opacity-100" : "opacity-0",
          )}
        />
        <motion.ul
          ref={scroller}
          aria-label={copy.title}
          data-testid="posters"
          data-focusing={focusSlug ? "true" : undefined}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          variants={{ show: { transition: { staggerChildren: 0.08 } } }}
          onDragStart={(e) => e.preventDefault()}
          className={cn(
            "posters no-scrollbar gutter flex scroll-px-[clamp(1rem,4vw,3.5rem)] gap-2 overflow-x-auto overscroll-x-contain pt-10 pb-12 select-none sm:gap-4",
            dragging ? "cursor-grabbing snap-none" : "cursor-grab snap-x snap-mandatory",
          )}
        >
          {projects.map((p, i) => (
            <ProjectPoster key={p.slug} project={p} index={i} focused={focusSlug === p.slug} returning={returnSlug === p.slug} onOpen={open} />
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
