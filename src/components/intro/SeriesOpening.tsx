"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { NameGlyph, layoutName } from "@/components/ui/NameGlyph";
import { usePathname } from "next/navigation";
import { PlayButton } from "./PlayButton";
import { SlotImage } from "@/components/ui/SlotImage";
import { useContent } from "@/lib/content/context";
import { cancelShot, nudgeCursor, whenQuiet } from "@/lib/cinema/shot";
import { depthPortal, rehearse } from "@/lib/cinema/to-profiles";
import { CINE, gsap, SplitText } from "@/lib/gsap";
import { GATE_WARM_ATTR, HANDOFF_ATTR, PROFILES_HASH, STAGE_KEY, hideOpening, showOpening, tagOpeningEntry, useOpeningVisible } from "@/lib/intro";
import { inertShell, lockScroll, releaseShell, unlockScroll } from "@/lib/smooth-scroll";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { hideGate, openGate } from "@/lib/viewer";

/** The opening portrait asks for the same width the CSS gives it (a square ≈75% of the screen height; ~130% of a phone's width). */
const PORTRAIT_SIZES = "(min-width: 768px) 80vh, 130vw";
/** The name's CSS size (.so-title) fits 13 letters; longer names ("SABARISHWARAN S") are scaled down by --so-fit to stay on one line. */
const FIT_LETTERS = 13;

/** Very faint drifting particles of light (deterministic, so server and client markup match). */
const particles = Array.from({ length: 16 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return {
    left: `${(4 + r(1) * 92).toFixed(1)}%`,
    bottom: `${(r(2) * 55).toFixed(1)}%`,
    "--d": `${(11 + r(3) * 10).toFixed(1)}s`,
    "--delay": `${(-r(4) * 18).toFixed(1)}s`,
    "--x": `${((r(5) - 0.5) * 70).toFixed(0)}px`,
    "--o": (0.18 + r(6) * 0.4).toFixed(2),
  } as CSSProperties;
});

/**
 * The master timeline (seconds; the admin's "animation speed" scales all of it). It starts once the page is
 * interactive; the stage lighting and the series label come in before that, by CSS, from the very first paint.
 */
const AT = {
  letters: 0.1, // 0.1–1.0  the letters rise into place one by one
  rise: 1.25, // 1.0–1.25 hold · 1.25–2.2 the name rises and shrinks while the portrait comes up from below
  roles: 1.85, // 1.85–2.4  developer titles
  play: 2.15, // 2.15–2.9  PLAY
};
/** Each letter's own move, the gap between one letter and the next, and the length of the joint rise. */
const LETTER_S = 0.62;
const LETTER_GAP_S = 0.034;
const RISE_S = 1.08;
/** On a slow connection the rise waits for the photograph, at most this long. */
const IMAGE_WAIT_S = 2.5;
/** The letters are measured, so the split waits for the web font (at most this long). */
const FONT_WAIT_MS = 1500;
/** Decoding the photograph before the sequence starts (the stage light and the label are already on screen). */
const DECODE_WAIT_MS = 450;
/** The cut-out has transparent space above the hair: this share of it may sit behind the roles line. */
const HEADROOM = 0.06;

/**
 * THE FIRST SCREEN: a title card that plays by itself on one screen (no scrolling, no clicking), one GSAP
 * master timeline:
 *
 *   first paint  near-black with navy and crimson light, film grain, "S ORIGINAL SERIES" (CSS)
 *   0.1 s  SABARISHWARAN S, letter by letter: each letter turns up out of a mask from below in
 *          perspective, lit as it arrives, while the spacing draws together around the exact centre
 *   0.9 s  a red light passes across the letters; a short hold
 *   1.25 s the name rises and shrinks to the top while the portrait comes up from below, uncovered from the
 *          bottom by a soft mask, its backlight opening behind it: one movement; the camera settles back
 *   1.85 s the developer titles, letter by letter out of a mask
 *   2.15 s PLAY
 *
 *   Desktop mouse: the name, portrait and light drift apart a little (parallax).
 *
 *   PLAY: the Cinematic Depth Portal (src/lib/cinema/to-profiles.ts): the camera pushes in and the portrait flies
 *   out of this scene into the SABARI card of the profile screen, which is already laid out underneath.
 *   The profile screen is its own history entry (/#profiles): Back returns here.
 *
 * Every position is measured, so the name starts exactly centred and nothing overlaps at any screen size.
 * Keyboard: Tab reaches PLAY and plays the rest of the sequence at once. Reduced motion / Back: the final frame,
 * without movement.
 */
export function SeriesOpening() {
  const { intro, images, profile } = useContent();
  // "Name on screen" left empty now means the full name (src/lib/content/assemble.ts). Snapshots published before
  // that change stored the old default, the first name in capitals: treat that value as "not set" too.
  const NAME =
    intro.displayName === profile.firstName.toUpperCase() && profile.name.trim() ? profile.name.toUpperCase() : intro.displayName;
  const ROLES = intro.designations;
  const portrait = images.intro;
  const speed = intro.speed > 0 ? intro.speed : 1;
  const fit = NAME.length > FIT_LETTERS ? FIT_LETTERS / NAME.length : 1;
  const visible = useOpeningVisible();
  const reduce = usePrefersReducedMotion();
  const fine = useFinePointer();
  const pathname = usePathname();

  // Element ownership (one animator per element): wrappers exist so that no two animations share a transform.
  const sectionRef = useRef<HTMLElement>(null); // PLAY: fades out
  const stageRef = useRef<HTMLDivElement>(null); // camera: settles back with the rise, pushes in on PLAY
  const nameLayerRef = useRef<HTMLDivElement>(null); // parallax
  const groupRef = useRef<HTMLDivElement>(null); // rise: y
  const titleRef = useRef<HTMLHeadingElement>(null); // rise: scale
  const dropRef = useRef<HTMLSpanElement>(null); // the letters' mask (clip-path)
  const nameRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLParagraphElement>(null); // entrance: CSS
  const rolesRef = useRef<HTMLDivElement>(null); // rise: y (follows the scaled title)
  const portraitInRef = useRef<HTMLDivElement>(null); // entrance
  const portraitParRef = useRef<HTMLDivElement>(null); // parallax
  const portraitGlowRef = useRef<HTMLDivElement>(null);
  const glowParRef = useRef<HTMLDivElement>(null); // parallax
  const stageGlowRef = useRef<HTMLDivElement>(null); // rise: y + scale
  const playWrapRef = useRef<HTMLDivElement>(null); // entrance
  const playRef = useRef<HTMLButtonElement>(null);

  const timeline = useRef<gsap.core.Timeline | null>(null);
  const waiting = useRef<(() => void) | null>(null); // cancels a pending wait for the photograph
  const skipping = useRef(false); // the sequence is being fast-forwarded: never wait for anything
  const playingRef = useRef(false);
  const rehearsed = useRef(false); // once per page view
  const [playing, setPlaying] = useState(false);

  /* ---------- measured geometry (px) and the rise (0 = name alone in the centre, 1 = settled at the top) ---------- */
  const geom = useRef({ shift: 0, scale: 1, h: 0, glowShift: 0 });
  const rise = useRef({ t: 0 });

  const applyRise = useCallback(() => {
    const t = rise.current.t;
    const { shift, scale, h, glowShift } = geom.current;
    if (groupRef.current) gsap.set(groupRef.current, { y: t * shift });
    if (titleRef.current) gsap.set(titleRef.current, { scale: 1 - t * (1 - scale), transformOrigin: "50% 0%" });
    if (rolesRef.current) gsap.set(rolesRef.current, { y: -t * h * (1 - scale) });
    if (stageGlowRef.current) gsap.set(stageGlowRef.current, { y: t * glowShift, scale: 0.9 + t * 0.35 });
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const group = groupRef.current;
    const title = titleRef.current;
    const label = labelRef.current;
    const roles = rolesRef.current;
    const wrap = playWrapRef.current;
    if (!stage || !group || !title || !label || !roles || !wrap) return;
    const measure = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!H) return; // hidden (display: none)
      const h = title.offsetHeight;
      // the name stays large (about 15% of the screen height)
      const s = Math.min(1, Math.max(0.5, (H * 0.155) / h));
      const labelBlock = label.offsetHeight + (parseFloat(getComputedStyle(label).marginBottom) || 0);
      const rolesBlock = (parseFloat(getComputedStyle(roles).marginTop) || 0) + roles.offsetHeight;
      const top = Math.max(H * 0.04, 16);
      const titleBlock = labelBlock + h * s + rolesBlock;
      const gap = Math.max(H * 0.008, 4);
      const avail = H - top - titleBlock - gap;
      // a square photograph from under the roles to the bottom of the screen (wider than a phone is fine:
      // its sides are transparent)
      const size = Math.max(0, Math.min(avail / (1 - HEADROOM), W * (W < 640 ? 1.16 : 1.3), 1500));
      const offset = Math.max(0, (avail - size * (1 - HEADROOM)) / 2); // tall phones: centre the whole card
      const nameTop = top + offset + labelBlock;
      const pt = top + offset + titleBlock + gap - size * HEADROOM;
      const margin = Math.max(H * 0.03, W < 1024 ? 34 : 14);
      const playTop = Math.min(pt + size * 0.8, H - margin - wrap.offsetHeight);
      stage.style.setProperty("--pt", `${pt}px`);
      stage.style.setProperty("--ps", `${size}px`);
      stage.style.setProperty("--play-top", `${playTop}px`);
      // offsetTop ignores transforms, so this is the distance from the centred position at any moment
      geom.current = { shift: nameTop - group.offsetTop, scale: s, h, glowShift: pt + size * 0.3 - H * 0.54 };
      applyRise();
    };
    measure();
    const ro = new ResizeObserver(measure);
    [stage, title, label, roles, wrap].forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [applyRise]);

  /* ---------- while on screen: page locked + inert, the name split, the master timeline built and played ---------- */
  useEffect(() => {
    if (!visible) return;
    lockScroll();
    inertShell();

    const section = sectionRef.current;
    const name = nameRef.current;
    const riseState = rise.current;
    // "intro" plays the sequence; "show" (Back from the profile screen, reduced motion) is the final frame
    const animate = document.documentElement.getAttribute("data-opening") === "intro" && !reduce;
    let cancelled = false;
    let ctx: gsap.Context | null = null;
    let detach = () => {};

    const build = () => {
      if (cancelled || !section || !name) return;
      // desktop mouse: light, portrait and name drift apart a little (depth); setters created inside the context
      type Moves = Record<"px" | "py" | "pr" | "nx" | "ny" | "gx" | "gy", (v: number) => void>;
      let moves = null as Moves | null; // assigned inside the context callback below
      ctx = gsap.context(() => {

        // Animate the same vector contours throughout the rise.
        const letters = Array.from(name.querySelectorAll<HTMLElement>(".so-ch"));

        if (fine && !reduce) {
          const to = (el: Element | null, prop: string, duration: number) => (el ? gsap.quickTo(el, prop, { duration, ease: "power3" }) : () => {});
          if (portraitParRef.current) gsap.set(portraitParRef.current, { transformPerspective: 1100 });
          moves = {
            px: to(portraitParRef.current, "x", 1.1),
            py: to(portraitParRef.current, "y", 1.1),
            pr: to(portraitParRef.current, "rotationY", 1.1),
            nx: to(nameLayerRef.current, "x", 1.3),
            ny: to(nameLayerRef.current, "y", 1.3),
            gx: to(glowParRef.current, "x", 1.6),
            gy: to(glowParRef.current, "y", 1.6),
          };
        }

        const img = portraitInRef.current?.querySelector<HTMLImageElement>("img");
        const portraitMask = portraitInRef.current?.querySelector(".so-portrait-mask") ?? null;
        const seps = rolesRef.current?.querySelectorAll(".so-role-sep") ?? [];
        // the titles: every letter in its own mask
        const roles = SplitText.create(rolesRef.current?.querySelectorAll(".so-role") ?? [], { type: "words,chars", mask: "chars", tag: "span", charsClass: "so-rc", aria: "none" });
        const mid = (letters.length - 1) / 2;
        const tri = playWrapRef.current?.querySelector(".so-play-tri-in");
        const playLabel = playWrapRef.current?.querySelector(".so-play-label");
        riseState.t = 0;
        skipping.current = false;

        const tl = gsap.timeline({
          paused: true,
          onComplete: () => {
            document.documentElement.setAttribute(GATE_WARM_ATTR, "");
            const gate = document.getElementById("profile-gate");
            if (gate && !rehearsed.current) {
              // two quiet moments later: the profile screen has been laid out by then
              whenQuiet(() => whenQuiet(() => {
                if (cancelled || playingRef.current || rehearsed.current) return;
                rehearsed.current = true;
                rehearse(gate);
              }));
            }
          },
        });
        // never rise into an empty frame: on a slow connection wait (briefly) for the photograph
        const waitForPortrait = () => {
          if (skipping.current || !img || (img.complete && img.naturalWidth > 0)) return;
          tl.pause();
          const resume = () => {
            cancel();
            if (!skipping.current) tl.play();
          };
          const cancel = () => {
            img.removeEventListener("load", resume);
            img.removeEventListener("error", resume);
            window.clearTimeout(timer);
            waiting.current = null;
          };
          img.addEventListener("load", resume);
          img.addEventListener("error", resume);
          const timer = window.setTimeout(resume, (IMAGE_WAIT_S * 1000) / speed);
          waiting.current = cancel;
        };

        // 0.1–1.0 the letters turn up out of the mask one by one; their spacing draws together around the centre.
        // The mask's lower edge is the baseline until the last letter is in, then it drops away (nothing is cut)
        tl.fromTo(dropRef.current, { clipPath: "inset(-0.5em -3em -0.02em -3em)" }, { clipPath: "inset(-0.5em -3em -1.4em -3em)", duration: 0.35, ease: "power2.out", clearProps: "clipPath" }, AT.letters + 0.62)
          .fromTo(
            letters,
            { yPercent: 112, z: -140, rotationX: -78, filter: "brightness(2.6)", transformPerspective: 620, transformOrigin: "50% 100% -0.2em" },
            { yPercent: 0, z: 0, rotationX: 0, filter: "brightness(1)", duration: LETTER_S, ease: CINE.land, stagger: LETTER_GAP_S },
            AT.letters,
          )
          .fromTo(letters, { opacity: 0 }, { opacity: 1, duration: 0.18, ease: "none", stagger: LETTER_GAP_S }, AT.letters)
          .fromTo(
            letters,
            { x: (i: number) => `${((i - mid) * 0.075).toFixed(3)}em` },
            // settled: no transform left, so every letter's fill sits above every letter's depth/glow again
            { x: 0, duration: 1.08, ease: "power3.out", clearProps: "transform,filter" },
            AT.letters + 0.04,
          )
          .call(waitForPortrait, undefined, AT.rise - 0.01)
          // 1.25–2.3 one movement: the name rises and shrinks, the portrait comes up, the camera settles back
          .to(riseState, { t: 1, duration: RISE_S, ease: CINE.move, onUpdate: applyRise }, AT.rise)
          .fromTo(stageRef.current, { scale: 1.05 }, { scale: 1, duration: AT.rise + RISE_S - 0.1, ease: "power2.inOut", transformOrigin: "50% 45%" }, 0.1)
          .fromTo(portraitInRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: "none" }, AT.rise)
          .fromTo(
            portraitInRef.current,
            { yPercent: 54, scale: 1.12, rotationX: 14, transformPerspective: 1300, transformOrigin: "50% 100%" },
            { yPercent: 0, scale: 1, rotationX: 0, duration: RISE_S + 0.08, ease: CINE.move },
            AT.rise,
          )
          // uncovered from the bottom up by a soft edge that runs a little ahead of the movement
          .fromTo(portraitMask, { "--so-reveal": "-30%" }, { "--so-reveal": "130%", duration: RISE_S * 0.8, ease: "power1.out" }, AT.rise)
          .fromTo(portraitGlowRef.current, { autoAlpha: 0, scale: 0.5 }, { autoAlpha: 1, scale: 1, duration: 1.15, ease: "power3.out" }, AT.rise + 0.4)
          // 1.85–2.4 the developer titles
          .fromTo(roles.chars, { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: CINE.land, stagger: 0.011 }, AT.roles)
          .fromTo(seps, { autoAlpha: 0, scale: 0 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(2.4)" }, AT.roles + 0.2)
          // 2.15–2.9 PLAY: comes forward, its label draws together and the play mark turns in
          .fromTo(playWrapRef.current, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none" }, AT.play)
          .set(playWrapRef.current, { pointerEvents: "auto" }, AT.play + 0.1)
          .fromTo(playWrapRef.current, { y: 30, scale: 0.8 }, { y: 0, scale: 1, duration: 0.85, ease: "back.out(1.5)" }, AT.play);
        if (playLabel) tl.fromTo(playLabel, { autoAlpha: 0, letterSpacing: "0.6em" }, { autoAlpha: 1, letterSpacing: "0.26em", duration: 0.65, ease: "power3.out", clearProps: "letterSpacing,opacity,visibility" }, AT.play + 0.06);
        if (tri) tl.fromTo(tri, { autoAlpha: 0, scale: 0.3, rotation: -90, transformOrigin: "50% 50%" }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.6, ease: "back.out(2)" }, AT.play + 0.12);
        // the letters' starting states are in place: the name may show (it is hidden before the split)
        gsap.set(name, { visibility: "visible" });
        timeline.current = tl;

        if (!animate) {
          tl.progress(1, true);
          riseState.t = 1;
          applyRise();
          gsap.set(nameLayerRef.current, { opacity: 1 });
          return;
        }
        gsap.set(nameLayerRef.current, { opacity: 1 });
        tl.timeScale(speed);
        // begin in a quiet moment (the page has just become interactive): the first letters never stutter
        const begin = () => !cancelled && !skipping.current && tl.play();
        if ("requestIdleCallback" in window) window.requestIdleCallback(begin, { timeout: 350 });
        else begin();
      }, section);

      if (moves) {
        const m = moves;
        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== "mouse" || playingRef.current) return;
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          m.px(nx * -16);
          m.py(ny * -9);
          m.pr(nx * 4);
          m.nx(nx * 9);
          m.ny(ny * 5);
          m.gx(nx * 34);
          m.gy(ny * 18);
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        detach = () => window.removeEventListener("pointermove", onMove);
      }
    };

    // the letters are measured: split once the web font is in (it normally already is)
    if (animate && document.fonts) {
      const atMost = (p: Promise<unknown>, ms: number) => Promise.race([p.catch(() => {}), new Promise((r) => window.setTimeout(r, ms))]);
      // …and the photograph is decoded ahead of its entrance, if it is here already
      const photo = portraitInRef.current?.querySelector("img");
      Promise.all([atMost(document.fonts.ready, FONT_WAIT_MS), photo ? atMost(photo.decode(), DECODE_WAIT_MS) : null]).then(build);
    } else build();

    return () => {
      cancelled = true;
      document.documentElement.removeAttribute(GATE_WARM_ATTR);
      detach();
      waiting.current?.();
      timeline.current = null;
      ctx?.revert();
      
      riseState.t = 0;
      unlockScroll();
      releaseShell();
    };
  }, [visible, reduce, fine, speed, applyRise]);

  useEffect(() => {
    if (visible && pathname === "/") tagOpeningEntry();
  }, [visible, pathname]);

  // leaving the site mid-transition: stop it
  useEffect(
    () => () => {
      cancelShot();
      document.documentElement.removeAttribute(HANDOFF_ATTR);
    },
    [],
  );

  /* ---------- browser Back / Forward between the stages ---------- */
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      cancelShot(); // in the middle of a transition: it ends here, then the stage below is shown
      const d = document.documentElement;
      const stage = (e.state as Record<string, unknown> | null)?.[STAGE_KEY];
      if (window.location.hash === PROFILES_HASH) {
        if (d.hasAttribute("data-opening")) hideOpening();
        if (d.getAttribute("data-gate") !== "open") openGate({ push: false });
        return;
      }
      if (stage === "opening" && window.location.pathname === "/") {
        if (d.hasAttribute("data-gate")) hideGate();
        showOpening("show");
        return;
      }
      // the portfolio itself: lift whatever covers it. The page underneath never moved while it was
      // covered, so the reader is back exactly where they were (no jump to the hash's section).
      if (d.hasAttribute("data-opening")) hideOpening();
      if (d.getAttribute("data-gate") === "open") hideGate();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /** Skip to the final frame (now, or quickly over `duration`). */
  const finishSequence = (duration: number) => {
    const tl = timeline.current;
    if (!tl || tl.progress() >= 1) return;
    skipping.current = true;
    waiting.current?.();
    tl.pause();
    if (duration <= 0) {
      tl.progress(1, true);
      tl.eventCallback("onComplete")?.();
    } else gsap.to(tl, { progress: 1, duration, ease: "power2.out" });
  };

  /** Keyboard focus on PLAY before it has appeared: play the rest of the sequence at once. */
  const revealAll = () => {
    if (!reduce) finishSequence(0.2 + 0.6 * (1 - (timeline.current?.progress() ?? 1)));
  };

  /* ---------- PLAY: the camera goes through this scene into the profile screen ---------- */
  const play = () => {
    if (playingRef.current) return;
    playingRef.current = true;
    setPlaying(true);
    const html = document.documentElement;
    const finish = () => {
      hideOpening();
      html.removeAttribute(HANDOFF_ATTR);
      playingRef.current = false;
      setPlaying(false);
      nudgeCursor();
    };
    const opening = sectionRef.current;
    const button = playRef.current;
    const gate = document.getElementById("profile-gate");
    if (reduce || !opening || !button || !gate) {
      openGate(); // pushes /#profiles
      finish();
      return;
    }
    finishSequence(0); // a keyboard press before the entrance ended: everything in place first
    depthPortal({
      opening,
      gate,
      button,
      swap: () => {
        html.setAttribute(HANDOFF_ATTR, "");
        openGate();
        requestAnimationFrame(nudgeCursor); // the pointer is over the next scene from now on
      },
      done: finish,
    });
  };

  return (
    <section
      ref={sectionRef}
      id="series-opening"
      className="series-opening fixed inset-0 z-[95] bg-black text-white"
      role="dialog"
      aria-modal="true"
      aria-labelledby="opening-title"
      aria-describedby="opening-desc"
      data-testid="opening"
      data-playing={playing ? "true" : undefined}
      style={{
        ...(intro.textColor ? { color: intro.textColor } : {}),
        ...(intro.accentColor ? ({ "--color-accent": intro.accentColor, "--color-accent-2": intro.accentColor } as CSSProperties) : {}),
      }}
    >
      <div ref={stageRef} data-testid="opening-stage" className="absolute inset-0 overflow-hidden">
        {/* ---- light: dark crimson atmosphere, a red glow (under the centred name, then behind the head), grain ---- */}
        <div aria-hidden="true" className="so-far pointer-events-none absolute inset-0">
          {intro.background ? (
            intro.background.kind === "video" ? (
              <video
                className="absolute inset-0 size-full object-cover"
                style={{ opacity: intro.backgroundOpacity / 100 }}
                src={intro.background.src}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- decorative full-screen backdrop
              <img className="absolute inset-0 size-full object-cover" style={{ opacity: intro.backgroundOpacity / 100 }} src={intro.background.src} alt="" />
            )
          ) : null}
          <div className="so-ambient absolute inset-0" />
          <div className="so-glow absolute inset-0">
            <div ref={glowParRef} className="absolute inset-0">
              {/* centred with offsets, not a CSS translate (GSAP owns this element's transform) */}
              <div
                ref={stageGlowRef}
                className="absolute top-[calc(54%-25svh)] left-[calc(50%-min(57.5vw,31rem))] h-[50svh] w-[min(115vw,62rem)] rounded-full bg-[radial-gradient(closest-side,rgba(229,9,36,0.3),rgba(110,8,22,0.18)_52%,transparent)] blur-2xl"
              />
            </div>
          </div>
          <div className="so-near absolute inset-0">
            {particles.map((style, i) => (
              <span key={i} className="ember so-particle" style={style} />
            ))}
          </div>
          <div className="grain absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/80 to-transparent" />
        </div>

        {/* ---- the photograph: a square under the settled name, down to the bottom of the screen (measured) ---- */}
        <div className="absolute left-1/2 -translate-x-1/2" style={{ top: "var(--pt, 24svh)", width: "var(--ps, 76svh)", height: "var(--ps, 76svh)" }}>
          <div ref={portraitInRef} data-testid="opening-portrait" className="so-portrait-in relative size-full">
            <div ref={portraitParRef} className="relative size-full">
              <div className="so-portrait-zoom relative size-full">
                {/* dark-red ambient light behind the figure (never over the face) */}
                <div ref={portraitGlowRef} aria-hidden="true" className="so-portrait-glow" />
                <div className="so-portrait-mask absolute inset-0">
                  {portrait?.image ? (
                    <SlotImage slot={portrait} fill loading="eager" fetchPriority="high" quality={90} sizes={PORTRAIT_SIZES} className="object-contain" />
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ---- the name: exactly centred at first; label above and roles below hang off it ---- */}
        <div ref={nameLayerRef} className="so-name-layer pointer-events-none absolute inset-0 flex items-center justify-center px-4">
          <div>
            <div ref={groupRef} style={fit < 1 ? ({ "--so-fit": fit.toFixed(4) } as CSSProperties) : undefined} className="relative">
              <p
                ref={labelRef}
                aria-hidden="true"
                className="so-label absolute bottom-full left-0 right-0 mb-[1.6svh] flex items-center justify-center gap-2 text-[0.64rem] font-extrabold tracking-[0.36em] whitespace-nowrap text-white/80 uppercase sm:text-[0.72rem]"
              >
                {intro.seriesMark ? <span className="font-display text-[1.35rem] leading-none tracking-normal text-accent-2">{intro.seriesMark}</span> : null}
                {intro.seriesLabel}
              </p>

              <h2 ref={titleRef} id="opening-title" className="so-title relative text-center whitespace-nowrap">
                <span className="sr-only">{NAME}</span>
                {/* the mask the letters fall through; each span contains a single glyph */}
                <span ref={dropRef} aria-hidden="true" className="so-drop">
                  <span ref={nameRef} className="so-name">
                    {layoutName(NAME).map((letter, index) => (
                      <span key={index} className="so-ch align-middle" style={{ width: letter.width * 0.0094 + "em", height: "0.94em" }}>
                        <NameGlyph letter={letter} />
                      </span>
                    ))}
                  </span>
                </span>
              </h2>

              <div ref={rolesRef} className="absolute top-full left-0 right-0 mt-[1.8svh] flex justify-center">
                <p
                  aria-hidden="true"
                  className="so-roles flex flex-col items-center gap-1.5 text-[clamp(0.62rem,0.95vw,0.86rem)] font-extrabold tracking-[0.42em] whitespace-nowrap text-white uppercase sm:flex-row sm:gap-4"
                >
                  {ROLES.map((role, i) => (
                    <Fragment key={`${i}-${role}`}>
                      {i > 0 ? <span className="so-role-sep" /> : null}
                      <span className="so-role pl-[0.42em]">{role}</span>
                    </Fragment>
                  ))}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ---- PLAY: over the lower part of the photograph (measured) ---- */}
        <div ref={playWrapRef} style={{ top: "var(--play-top, 82svh)" }} className="so-play-wrap absolute inset-x-0 z-10 flex justify-center">
          <PlayButton label={intro.playLabel} onPlay={play} onFocus={revealAll} interactive={fine && !reduce} motion={!reduce} busy={playing} buttonRef={playRef} />
          <p id="opening-desc" className="sr-only">
            Starts the portfolio: choose a profile, then explore {profile.name}&rsquo;s work.
          </p>
        </div>
      </div>
    </section>
  );
}
