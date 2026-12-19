"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { NameGlyph, layoutName } from "@/components/ui/NameGlyph";
import { usePathname } from "next/navigation";
import "./opening.css";
import { formName } from "./name-formation";
import { atmosphere } from "./atmosphere";
import { prepareScatter, titleCloud } from "./title-cloud";
import { PlayButton } from "./PlayButton";
import { SlotImage } from "@/components/ui/SlotImage";
import { useContent } from "@/lib/content/context";
import { cancelShot, nudgeCursor, whenQuiet } from "@/lib/cinema/shot";
import { preloadFlight } from "@/lib/cinema/portal";
import { depthPortal } from "@/lib/cinema/to-profiles";
import { CINE, gsap, SplitText } from "@/lib/gsap";
import { GATE_WARM_ATTR, HANDOFF_ATTR, PROFILES_HASH, STAGE_KEY, hideOpening, showOpening, tagOpeningEntry, useOpeningVisible } from "@/lib/intro";
import { inertShell, lockScroll, releaseShell, unlockScroll } from "@/lib/smooth-scroll";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { hideGate, openGate, pushProfilesEntry } from "@/lib/viewer";

const PORTRAIT_SIZES = "(min-width: 768px) 70vh, 100vw";
/** The name's CSS size (.so-title) fits 13 letters; longer names ("SABARISHWARAN S") are scaled down by --so-fit to stay on one line. */
const FIT_LETTERS = 13;

/** Very faint drifting particles of light (deterministic, so server and client markup match). */
const particles = Array.from({ length: 16 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return {
    left: `${(4 + r(1) * 92).toFixed(1)}%`,
    bottom: `${(r(2) * 76).toFixed(1)}%`,
    "--d": `${(11 + r(3) * 10).toFixed(1)}s`,
    "--delay": `${(-r(4) * 18).toFixed(1)}s`,
    "--x": `${((r(5) - 0.5) * 70).toFixed(0)}px`,
    "--o": (0.09 + r(6) * 0.19).toFixed(2),
  } as CSSProperties;
});

// Seconds on the single GSAP clock; CMS speed applies to the entire shot.
const CLOUD_RATE = 1.14;
const NAME_START = 2.08 / CLOUD_RATE; // end of the PORTFOLIO hold
const AT = {
  rise: NAME_START + 6.2,
  portrait: NAME_START + 6.2,
  roles: NAME_START + 8.17,
  play: NAME_START + 8.8,
  end: NAME_START + 9.5,
};
/** On a slow connection the rise waits for the photograph, at most this long. */
const IMAGE_WAIT_S = 2.5;
/** The letters are measured, so the split waits for the web font (at most this long). */
const FONT_WAIT_MS = 900;
/** Decoding the photograph before the sequence starts (the stage light is already on screen). */
const DECODE_WAIT_MS = 160;
/** The original photo and SVG lettering remain the final, full-resolution frame. */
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
  const nameRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLParagraphElement>(null);
  const rolesRef = useRef<HTMLDivElement>(null);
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
  const skipRef = useRef<HTMLButtonElement>(null);
  const [playing, setPlaying] = useState(false);

  /* ---------- measured geometry (px) and the rise (0 = name alone in the centre, 1 = settled at the top) ---------- */
  const geom = useRef({ shift: 0, scale: 1, glowShift: 0 });
  const rise = useRef({ t: 0 });

  const applyRise = useCallback(() => {
    const t = rise.current.t;
    const { shift, scale, glowShift } = geom.current;
    if (groupRef.current) gsap.set(groupRef.current, { y: t * shift });
    if (titleRef.current) gsap.set(titleRef.current, { scale: 1 - t * (1 - scale), transformOrigin: "50% 0%" });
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
      // Allocate five measured rows. The original title starts centered; only
      // its final scale and travel change with the available safe area.
      const styles = getComputedStyle(stage);
      const top = parseFloat(styles.paddingTop), bottom = parseFloat(styles.paddingBottom);
      const inner = H - top - bottom;
      const gap = Math.max(4, Math.min(16, inner * 0.016));
      const mark = label.offsetHeight + parseFloat(getComputedStyle(label).marginBottom);
      const s = Math.min(1, inner * 0.158 / h, (W - 24) / Math.max(1, title.scrollWidth));
      const text = mark + h * s + gap + roles.offsetHeight;
      const free = inner - text - wrap.offsetHeight - gap * 5;
      const size = Math.max(1, Math.min(W - 4, free, 1500));
      const nameTop = top + mark + gap * 1.5 + (free - size) * 0.5;
      const creditTop = nameTop + h * s + gap;
      const pt = creditTop + roles.offsetHeight + gap;
      const playTop = pt + size + gap;
      stage.style.setProperty("--credits", `${creditTop}px`);
      stage.style.setProperty("--pt", `${pt}px`);
      stage.style.setProperty("--ps", `${size}px`);
      stage.style.setProperty("--play-top", `${playTop}px`);
      // offsetTop ignores transforms, so this is the distance from the centred position at any moment
      geom.current = { shift: nameTop - group.offsetTop, scale: s, glowShift: pt + size * 0.6 - H * 0.54 };
      applyRise();
    };
    measure();
    document.fonts.ready.then(() => { if (stage.isConnected) measure(); });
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
    let dispose = () => {};
    let releaseSamples = () => {};
    const prepareGate = () => {
      document.documentElement.setAttribute(GATE_WARM_ATTR, "");
      whenQuiet(() => {
        if (!cancelled && !playingRef.current && name && !reduce) releaseSamples = prepareScatter(name);
      });
    };

    if (!reduce) whenQuiet(() => { if (!cancelled) void preloadFlight().catch(() => {}); });
    const build = () => {
      if (cancelled || !section || !name) return;
      // desktop mouse: light, portrait and name drift apart a little (depth); setters created inside the context
      type Moves = Record<"px" | "py" | "pr" | "nx" | "ny" | "gx" | "gy", (v: number) => void>;
      let moves = null as Moves | null; // assigned inside the context callback below
      ctx = gsap.context(() => {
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

        // The next scene stays mounted. Start decoding its independent photo
        // slots now, even while their containers are still hidden.
        document.querySelectorAll<HTMLImageElement>("#profile-gate .pf-art img").forEach(photo => {
          photo.loading = "eager";
          void photo.decode().catch(() => {});
        });
        const img = portraitInRef.current?.querySelector<HTMLImageElement>("img");
        const stage = stageRef.current!;
        const dust = stage.querySelector<HTMLCanvasElement>(".so-cloud")!;
        let cloud = animate ? titleCloud(dust, name, typeof WebGL2RenderingContext === "undefined") : undefined;
        let smoke = img && cloud ? atmosphere(stage, img, name, cloud.target) : undefined;
        if (skipRef.current) skipRef.current.hidden = !animate;
        const clock = { time: 0 };
        // Drive only this paused timeline from elapsed visible time. GSAP's
        // global lag smoothing can otherwise stretch the shot on slow GPUs.
        let frame = 0;
        let last = 0;
        const tick = (now: number) => {
          if (cancelled || skipping.current || document.hidden || waiting.current) return;
          const delta = last ? (now - last) / 1000 : 0;
          last = now;
          tl.time(tl.time() + delta * speed, false);
          if (tl.progress() < 1 && !waiting.current) frame = requestAnimationFrame(tick);
        };
        const visibility = () => {
          cancelAnimationFrame(frame);
          last = 0;
          if (!document.hidden) frame = requestAnimationFrame(tick);
        };
        dispose = () => {
          cancelAnimationFrame(frame);
          document.removeEventListener("visibilitychange", visibility);
          cloud?.dispose();
          smoke?.dispose();
          smoke = undefined;
          cloud = undefined;
        };
        const seps = rolesRef.current?.querySelectorAll(".so-role-sep") ?? [];
        // the titles: every letter in its own mask
        const roles = SplitText.create(rolesRef.current?.querySelectorAll(".so-role") ?? [], { type: "words,chars", mask: "chars", tag: "span", charsClass: "so-rc", aria: "none" });

        const tri = playWrapRef.current?.querySelector(".so-play-tri-in");
        const playLabel = playWrapRef.current?.querySelector(".so-play-label");
        riseState.t = 0;
        skipping.current = false;

        const tl = gsap.timeline({
          paused: true,
          onComplete: () => {
            if (skipRef.current) skipRef.current.hidden = true;
            dispose();
            prepareGate();
          },
        });
        // never rise into an empty frame: on a slow connection wait (briefly) for the photograph
        const waitForPortrait = () => {
          if (skipping.current || !img || (img.complete && img.naturalWidth > 0)) return;
          const resume = () => {
            cancel();
            if (!skipping.current) visibility();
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

        if (animate) formName(tl, stage, name, NAME_START);
        tl.fromTo(stage, { scale: 1.035 }, { scale: 1, duration: 5.38, ease: "power2.inOut" }, 0)
          .fromTo(dust, { opacity: 1 }, { opacity: 0, duration: .23, ease: "power1.inOut" }, NAME_START)
          .to(".so-far, .so-haze", { opacity: 0, duration: .25 }, NAME_START)
          .set(name, { visibility: "visible" }, NAME_START + 1.9)
          .call(waitForPortrait, undefined, AT.rise)
          .to(riseState, { t: 1, duration: 2.6, ease: CINE.move, onUpdate: applyRise }, AT.rise)
          .to(".so-far", { opacity: 1, duration: 1.3, ease: "power1.inOut" }, AT.portrait)
          .to(".so-haze", { opacity: .21, duration: 1.45 }, AT.portrait)
          .fromTo(labelRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: .55 }, AT.rise + 1.85)
          .fromTo(".so-veil", { opacity: 0, yPercent: 17, scale: .85 },
            { opacity: .33, yPercent: 0, scale: 1, duration: 1.04, ease: "power1.out" }, AT.portrait)
          .to(".so-veil", { opacity: 0, yPercent: -10, scale: 1.22, duration: 1.1, ease: "power1.inOut" }, AT.portrait + 1.04)
          // Hand off the fully exposed texture to the original DOM photo for parallax and PLAY.
          .fromTo(portraitInRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: .28 }, AT.portrait + 2.18)
          .fromTo(".so-exposure", { opacity: 1 }, { opacity: 0, duration: .22 }, AT.portrait + 2.31)
          .fromTo(portraitGlowRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: .38 }, AT.portrait + 2.18)
          .fromTo(seps, { autoAlpha: 0, scale: 0 }, { autoAlpha: 1, scale: 1, duration: 0.32, ease: "back.out(2)" }, AT.roles + 0.14)
          .fromTo(".so-edge", { opacity: 0 }, { opacity: 0.55, duration: 0.68 }, AT.portrait + 1.35)
          .fromTo(playWrapRef.current, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none" }, AT.play)
          .set(playWrapRef.current, { pointerEvents: "auto" }, AT.play + 0.1)
          .fromTo(playWrapRef.current, { y: 30, scale: 0.8 }, { y: 0, scale: 1, duration: 0.7, ease: "power3.out" }, AT.play);
        rolesRef.current?.querySelectorAll(".so-role").forEach((role, index) => {
          const chars = roles.chars.filter(char => role.contains(char));
          tl.fromTo(chars, { xPercent: index ? 110 : -110, opacity: 0 }, {
            xPercent: 0, opacity: 1, duration: 0.36, ease: CINE.land,
            stagger: { each: 0.012, from: index ? "end" : "start" },
          }, AT.roles);
        });
        if (playLabel) tl.fromTo(playLabel, { autoAlpha: 0, letterSpacing: "0.6em" }, { autoAlpha: 1, letterSpacing: "0.26em", duration: 0.44, ease: "power3.out", clearProps: "letterSpacing,opacity,visibility" }, AT.play + 0.06);
        if (tri) tl.fromTo(tri, { autoAlpha: 0, scale: 0.3, rotation: -90, transformOrigin: "50% 50%" }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.38, ease: "back.out(2)" }, AT.play + 0.12);
        // Sample the moving title after its transform updates. The portrait
        // renderer uses seconds 3–5.4 for the flight and noise matte.
        tl.to(clock, {
          time: AT.end, duration: AT.end, ease: "none",
          onUpdate: () => {
            if (clock.time <= NAME_START + .23) cloud?.draw(clock.time * CLOUD_RATE);
            smoke?.draw(3 + (clock.time - AT.portrait) * (2.4 / 2.6));
          },
        }, 0);
        timeline.current = tl;

        if (!animate) {
          prepareGate();
          tl.progress(1, true);
          riseState.t = 1;
          applyRise();
          gsap.set(nameLayerRef.current, { opacity: 1 });
          return;
        }
        gsap.set(nameLayerRef.current, { opacity: 1 });
        document.addEventListener("visibilitychange", visibility);
        visibility();
      }, section);

      if (moves) {
        const m = moves;
        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== "mouse" || playingRef.current || timeline.current?.progress() !== 1) return;
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          m.px(nx * -16);
          m.py(ny * -4);
          m.pr(nx * 4);
          m.nx(nx * 9);
          m.ny(ny * 3);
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
      releaseSamples();
      detach();
      dispose();
      section?.querySelectorAll<HTMLCanvasElement>(".so-mist, .so-veil, .so-edge, .so-haze").forEach(layer => { layer.width = layer.height = 1; });
      waiting.current?.();
      if (timeline.current) gsap.killTweensOf(timeline.current);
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
    gsap.killTweensOf(tl);
    tl.pause();
    if (duration <= 0) {
      tl.progress(1, true);
      rise.current.t = 1;
      applyRise();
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
    try {
      pushProfilesEntry();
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
    } catch (error) {
      console.error("Opening transition interrupted", error);
      cancelShot();
      if (html.getAttribute("data-gate") !== "open") openGate();
      finish();
    }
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
      <button
        hidden
        ref={skipRef}
        type="button"
        className="so-skip"
        onClick={() => {
          if (!timeline.current) return;
          finishSequence(0);
          playRef.current?.focus({ preventScroll: true });
        }}
      >
        Skip intro
      </button>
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
          <canvas aria-hidden="true" className="so-mist" />
          <div className="so-near absolute inset-0">
            {particles.map((style, i) => (
              <span key={i} className="ember so-particle" style={style} />
            ))}
          </div>
          <div className="grain absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/80 to-transparent" />
        </div>

        <div className="so-point" aria-hidden="true">
          <span className="so-impact" />
          <span className="so-wave" />
          <span className="so-stop" />
          {Array.from({ length: 12 }, (_, i) => <span className="so-spark" key={i} />)}
        </div>
        <div className="so-exposure" aria-hidden="true" />
        <canvas className="so-cloud" aria-hidden="true" />
        {/* ---- the photograph: a square under the settled name, down to the bottom of the screen (measured) ---- */}
        <div className="so-actor absolute left-1/2 -translate-x-1/2" style={{ top: "var(--pt, 24svh)", width: "var(--ps, 76svh)", height: "var(--ps, 76svh)" }}>
          <canvas className="so-edge" aria-hidden="true" />
          <canvas className="so-haze" aria-hidden="true" />
          <canvas className="so-veil" aria-hidden="true" />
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

        {/* The title settles above the credits and the photograph. */}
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
                <span aria-hidden="true" className="so-drop">
                  <span ref={nameRef} className="so-name">
                    {layoutName(NAME).map((letter, index) => (
                      <span key={index} data-letter={letter.char} className="so-ch align-middle" style={{ width: letter.width * 0.0094 + "em", height: "0.94em" }}>
                        <NameGlyph letter={letter} />
                      </span>
                    ))}
                  </span>
                </span>
              </h2>
            </div>
          </div>
        </div>

        <div ref={rolesRef} className="so-credits absolute inset-x-0 flex justify-center">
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
