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
 * the order of src/data/projects.ts). Native swipe + scroll-snap on touch; mouse drag, Shift + wheel and arrows on desktop.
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
  /** true from the moment a mouse drag starts until the click its release produces has been swallowed */
  const dragged = useRef(false);
  /** the arrows: glide a viewport's worth of posters that way (set up with the rest of the row's movement below) */
  const pageBy = useRef<(dir: 1 | -1) => void>(() => {});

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

    return () => {
      el.removeEventListener("scroll", update);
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

  // How the row moves. Its own scrollLeft is the only position there is: nothing animates a copy of it, and at
  // most one smooth scroll runs on it at a time. Mandatory scroll-snap rests the row on a poster for touch and
  // keyboard, but it is off ([data-free]) while a mouse is over the row: left on, it pulls every small step (a mouse
  // drag, a wheel notch, a slow trackpad swipe) back to the poster it came from, and the row looks stuck. Instead,
  // when a gesture ends, one native smooth scroll (a "glide") carries the row on to a poster; leaving the row
  // glides it to the nearest one and hands snapping back to the browser.
  //
  //  - Vertical wheel (mouse or trackpad) scrolls the page wherever the pointer is: the row never turns it into
  //    sideways movement, and cannot take it either (overflow-y: hidden), so neither Lenis nor the browser treats
  //    it as a nested scroller. One native catch: the browser hands a whole wheel gesture to the first scroller
  //    that can take any part of it, so a trackpad's vertical swipe with a pixel of sideways wobble would go to
  //    the row, which takes the wobble and drops the rest. Without Lenis (which scrolls the page itself), such a
  //    swipe is put on the page here, delta for delta.
  //  - Sideways wheel (trackpad swipe, tilt wheel) is scrolled by the browser, with its own physics and momentum,
  //    and kept from Lenis, which would scroll the page with the gesture's vertical wobble. When it stops, the row
  //    glides on to the next poster that way.
  //  - Shift + wheel, whichever way the browser reports it: one poster per notch.
  //  - Mouse drag: follows the pointer 1:1; the release throws the row on by the pointer's speed. The pointer is
  //    captured once the press becomes a drag (a plain click keeps its target), and every way a drag can end lets
  //    go of it: pointerup, pointercancel, lostpointercapture, window blur, or a move with the button already up.
  //  - Previous / Next: a glide too.
  //  - Touch and pen pan natively (touch-action is left alone), with native scroll-snap.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const THRESHOLD = 6;
    let hovered = false; // a mouse is over the row
    let pointer = -1; // the mouse button being tracked for a drag
    let dragging = false;
    let wheeling = false; // a sideways wheel gesture is under way
    let aim: number | null = null; // where the glide under way ends
    let lastScroll = 0;
    let watch = 0;

    /** where each poster sits when snapped (its start against the row's scroll-padding), ascending */
    const snapPoints = () => {
      const max = el.scrollWidth - el.clientWidth;
      const origin = el.getBoundingClientRect().left + el.clientLeft - el.scrollLeft + (parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0);
      const points = Array.from(el.children, (li) => Math.min(max, Math.max(0, li.getBoundingClientRect().left - origin)));
      return [...new Set(points.map((p) => Math.round(p)))].sort((a, b) => a - b);
    };
    const nearest = (points: number[], x: number) => points.reduce((best, p) => (Math.abs(p - x) < Math.abs(best - x) ? p : best), points[0] ?? 0);
    /** the next poster past x that way (or the last one there is) */
    const next = (x: number, dir: number) => {
      const points = snapPoints();
      return (dir > 0 ? points.find((p) => p > x + 2) : [...points].reverse().find((p) => p < x - 2)) ?? nearest(points, x);
    };

    const free = () => (el.dataset.free = "");
    /** the row has come to rest on a poster: snapping goes back on, unless a mouse is still over the row */
    const rest = () => {
      window.clearTimeout(watch);
      aim = null;
      if (!hovered && pointer === -1 && !wheeling) delete el.dataset.free;
    };
    const stopGlide = () => {
      window.clearTimeout(watch);
      aim = null;
    };
    /** one native smooth scroll onto a poster (its end is read off the row's scroll events: Lenis swallows scrollend) */
    const glideTo = (target: number) => {
      window.clearTimeout(watch);
      free();
      aim = target;
      if (reduce || Math.abs(target - el.scrollLeft) < 1) {
        el.scrollLeft = target;
        return rest();
      }
      const started = performance.now();
      el.scrollTo({ left: target, behavior: "smooth" });
      const check = () => {
        if (aim !== target) return; // a newer gesture took over
        const now = performance.now();
        if (Math.abs(el.scrollLeft - target) < 1 || now - Math.max(lastScroll, started) > 150 || now - started > 1500) return rest();
        watch = window.setTimeout(check, 60);
      };
      watch = window.setTimeout(check, 60);
    };
    const onRowScroll = () => (lastScroll = performance.now());

    pageBy.current = (dir) => {
      const from = aim ?? el.scrollLeft;
      const target = nearest(snapPoints(), from + dir * el.clientWidth * 0.8);
      glideTo((target - from) * dir > 1 ? target : next(from, dir));
    };

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      hovered = true;
      free();
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      hovered = false;
      if (pointer === -1 && !wheeling && aim === null) glideTo(nearest(snapPoints(), el.scrollLeft));
    };

    // ---- wheel
    let wheelFrom = 0;
    let wheelTimer = 0;
    let notch = 0;
    let notchTimer = 0;
    const wheelDone = () => {
      // still moving (the browser's smooth wheel step, a trackpad's momentum): look again shortly
      if (performance.now() - lastScroll < 90) {
        wheelTimer = window.setTimeout(wheelDone, 90);
        return;
      }
      wheeling = false;
      const at = el.scrollLeft;
      const travelled = at - wheelFrom;
      const points = snapPoints();
      // a stray sideways nudge settles back; a real swipe or notch rests on the nearest poster past where it began
      const ahead = Math.abs(travelled) < 24 ? [] : points.filter((p) => (p - wheelFrom) * Math.sign(travelled) > 2);
      glideTo(nearest(ahead.length ? ahead : points, at));
    };
    const unit = (e: WheelEvent, size: number) => (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? size : 1);
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || pointer !== -1 || el.scrollWidth - el.clientWidth < 2) return;
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!sideways && !e.shiftKey) {
        // vertical: the page's (see above for the wobble)
        const html = document.documentElement;
        const rowWouldTakeIt = e.deltaX < 0 ? el.scrollLeft > 0.5 : e.deltaX > 0 && el.scrollLeft < el.scrollWidth - el.clientWidth - 0.5;
        if (rowWouldTakeIt && !html.classList.contains("lenis") && !html.hasAttribute("data-scroll-lock")) {
          e.preventDefault();
          window.scrollBy({ top: e.deltaY * unit(e, window.innerHeight), behavior: "instant" });
        }
        return;
      }
      e.stopPropagation();
      if (e.shiftKey) {
        e.preventDefault();
        const delta = sideways ? e.deltaX : e.deltaY;
        notch += delta * unit(e, el.clientWidth);
        window.clearTimeout(notchTimer);
        notchTimer = window.setTimeout(() => (notch = 0), 220);
        if (Math.abs(notch) < 50) return; // fine-grained deltas add up to a notch first
        const dir = Math.sign(notch);
        notch = 0;
        glideTo(next(aim ?? el.scrollLeft, dir));
        return;
      }
      if (!wheeling) {
        wheeling = true;
        wheelFrom = el.scrollLeft;
      }
      stopGlide();
      free();
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(wheelDone, 140);
    };

    // ---- mouse drag
    let startX = 0;
    let startScroll = 0;
    let samples: { x: number; t: number }[] = [];
    let clickTimer = 0;

    /** pointer px/ms over the last 100 ms, in scroll direction (pointer moving left = row moving right) */
    const velocity = (now: number) => {
      const recent = samples.filter((s) => now - s.t < 100);
      if (recent.length < 2) return 0;
      const a = recent[0];
      const b = recent[recent.length - 1];
      return (a.x - b.x) / Math.max(16, b.t - a.t);
    };
    /** the release: glide to the poster the throw points at (a flick always moves on at least one) */
    const release = (v: number) => {
      const from = el.scrollLeft;
      const reach = Math.max(-el.clientWidth, Math.min(el.clientWidth, v * 220));
      let target = nearest(snapPoints(), from + reach);
      if (v > 0.35 && target <= from + 1) target = next(from, 1);
      if (v < -0.35 && target >= from - 1) target = next(from, -1);
      glideTo(target);
    };

    const end = (fling: boolean, now = performance.now()) => {
      if (pointer === -1) return;
      const id = pointer;
      const wasDragging = dragging;
      pointer = -1;
      dragging = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onCancel);
      delete el.dataset.dragging;
      if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
      if (!wasDragging) return;
      release(fling ? velocity(now) : 0);
      // the click this release produces is dispatched in the same task; a release away from the row produces none
      window.clearTimeout(clickTimer);
      clickTimer = window.setTimeout(() => (dragged.current = false), 250);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      if (!(e.buttons & 1)) return end(false); // released somewhere the up never reached us
      if (!dragging) {
        if (Math.abs(e.clientX - startX) < THRESHOLD) return;
        dragging = true;
        dragged.current = true;
        window.clearTimeout(clickTimer);
        stopGlide();
        free();
        el.dataset.dragging = "";
        try {
          el.setPointerCapture(pointer);
        } catch {}
        // start from here, so the row picks up without jumping the threshold
        startX = e.clientX;
        startScroll = el.scrollLeft;
        samples = [];
      }
      el.scrollLeft = startScroll - (e.clientX - startX);
      samples.push({ x: e.clientX, t: e.timeStamp });
      if (samples.length > 12) samples.shift();
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId === pointer) end(true, e.timeStamp);
    };
    const onCancel = () => end(false);
    const onLost = (e: PointerEvent) => {
      if (e.pointerId === pointer) end(false);
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || pointer !== -1) return;
      dragged.current = false;
      if (el.scrollWidth - el.clientWidth < 2) return;
      pointer = e.pointerId;
      dragging = false;
      startX = e.clientX;
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("blur", onCancel);
    };

    // Posters are links (and pictures), which the browser drags natively: left alone, a press that turns sideways
    // starts dragging the link, and the browser cancels the pointer, so the row never moves. The row is the only
    // thing dragged here. (This has to be a DOM listener: on a motion element, onDragStart is motion's own gesture.)
    const onNativeDrag = (e: DragEvent) => e.preventDefault();

    // a drag that ends over a poster must not open it
    const onClick = (e: MouseEvent) => {
      if (!dragged.current) return;
      dragged.current = false;
      e.preventDefault();
      e.stopPropagation();
    };

    el.addEventListener("scroll", onRowScroll, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("lostpointercapture", onLost);
    el.addEventListener("dragstart", onNativeDrag);
    el.addEventListener("click", onClick, true);
    return () => {
      end(false);
      hovered = false;
      wheeling = false;
      rest();
      window.clearTimeout(wheelTimer);
      window.clearTimeout(notchTimer);
      window.clearTimeout(clickTimer);
      pageBy.current = () => {};
      el.removeEventListener("scroll", onRowScroll);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("lostpointercapture", onLost);
      el.removeEventListener("dragstart", onNativeDrag);
      el.removeEventListener("click", onClick, true);
    };
  }, [reduce]);

  /** Poster chosen: it steps forward while the others dim, then expands into the project page. */
  const opening = useRef(false);
  const open = (slug: string, el: HTMLElement) => {
    if (dragged.current) return;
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
                onClick={() => pageBy.current(dir)}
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
          className={cn(
            "posters no-scrollbar gutter flex scroll-px-[clamp(1rem,4vw,3.5rem)] gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain pt-10 pb-12 select-none sm:gap-4",
            "cursor-grab snap-x snap-mandatory data-dragging:cursor-grabbing data-free:snap-none",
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
