"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { NameGlyph, layoutName } from "@/components/ui/NameGlyph";
import "./opening.css";
import { addBloodIntro, CinematicBloodIntro } from "./CinematicBloodIntro";
import { paintMist } from "@/lib/cinema/mist";
import { titleCloud } from "./title-cloud";
import { PlayButton } from "./PlayButton";
import { SlotImage } from "@/components/ui/SlotImage";
import { useContent } from "@/lib/content/context";
import type { MediaImage } from "@/lib/content/types";
import { cancelShot, nudgeCursor } from "@/lib/cinema/shot";
import { playToProfiles } from "@/lib/cinema/to-profiles";
import { gsap, useGSAP } from "@/lib/gsap";
import { GATE_WARM_ATTR, HANDOFF_ATTR, OPENING_WORDMARK_SRC, PROFILES_HASH, STAGE_KEY, hideOpening, showOpening, tagOpeningEntry, useOpeningVisible } from "@/lib/intro";
import { inertShell, lockScroll, releaseShell, unlockScroll } from "@/lib/smooth-scroll";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { hideGate, openGate, pushProfilesEntry } from "@/lib/viewer";

const PORTRAIT_SIZES = "(min-width: 768px) 70vh, 100vw";

// Match the contained photo inside the square stage, including the optional
// phone crop. Feather the actual photograph edges, not its letterboxing.
function portraitMaskSize({ width, height }: MediaImage) {
  if (!width || !height) return "100% 100%";
  return width < height ? `${100 * width / height}% 100%` : `100% ${100 * height / width}%`;
}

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

const CLOUD_RATE = 1.14;
const HOLD_END = 2.08 / CLOUD_RATE;
// Sample the same timeline at these poses if a slow frame would miss them:
// falling drop, splash, I, left span, right span, full title and portrait.
const REVEAL_POSES = [1.5, 2.14, 3.46, 5.28, 6.45, 8.16, 9.86].map(t => HOLD_END + t);

export function SeriesOpening() {
  const { intro, images, profile, text } = useContent();
  const portrait = images.intro;
  const speed = intro.speed > 0 ? intro.speed : 1;
  const visible = useOpeningVisible();
  const reduce = usePrefersReducedMotion();
  const fine = useFinePointer();
  const pathname = usePathname();

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const guideRef = useRef<HTMLSpanElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const playingRef = useRef(false);
  const finishSequence = useRef<() => void>(() => {});
  const [playing, setPlaying] = useState(false);

  // The original PORTFOLIO canvas samples this invisible guide for its size and exit.
  const guide = intro.displayName === profile.firstName.toUpperCase() ? profile.name.toUpperCase() : intro.displayName;
  const fit = Math.min(1, 13 / guide.length);

  useGSAP(() => {
    const stage = stageRef.current;
    const skip = skipRef.current;
    const word = guideRef.current;
    if (!visible || !stage || !skip || !word) return;
    lockScroll();
    inertShell();
    const root = document.documentElement;
    if (reduce) root.dataset.opening = "show";
    const animate = root.dataset.opening === "intro";
    const dust = stage.querySelector<HTMLCanvasElement>(".so-cloud")!;
    const camera = stage.querySelector<HTMLElement>(".so-camera")!;
    const photo = stage.querySelector<HTMLImageElement>(".so-portrait-mask img");
    const opening = gsap.timeline({ paused: true });
    opening.fromTo(camera, { scale: 1.035 }, { scale: 1, duration: 5.38, ease: "power2.inOut" });
    const title = addBloodIntro(stage, opening, HOLD_END);
    let disposed = false;
    let cloud: ReturnType<typeof titleCloud>;
    let frame = 0;
    let last = 0;
    let elapsed = 0;
    let nextPose = 0;
    let running = false;
    let artworkReady = false;

    function stop() {
      running = false;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", visibility);
      cloud?.dispose();
      cloud = undefined;
    }

    const settle = () => {
      stop();
      opening.progress(1, true);
      title.draw(opening.duration() - HOLD_END);
      skip.hidden = true;
      root.setAttribute(GATE_WARM_ATTR, "");
    };

    // Keep PORTFOLIO's original visible-time clock. The name starts at its
    // existing handoff, then follows the same clock through the PLAY reveal.
    function tick(now: number) {
      if (!running || document.hidden) return;
      const delta = last ? (now - last) / 1000 : 0;
      last = now;
      elapsed += elapsed < HOLD_END ? delta * speed : Math.min(delta * speed, 1);
      if (elapsed >= HOLD_END && !artworkReady) {
        elapsed = HOLD_END;
        opening.time(HOLD_END);
        cloud?.draw(HOLD_END * CLOUD_RATE);
        running = false;
        return;
      }
      // Keep elapsed time independent of the sampled pose. Catch up on the
      // following frame instead of extending the animation on slower GPUs.
      let time = elapsed;
      const pose = REVEAL_POSES[nextPose];
      if (pose !== undefined && elapsed >= pose) {
        if (elapsed - pose > 0.06) time = pose;
        nextPose++;
      }
      if (time >= opening.duration()) return settle();
      opening.time(time);
      if (time < HOLD_END + 0.23) cloud?.draw(time * CLOUD_RATE);
      else if (cloud) {
        cloud.dispose();
        cloud = undefined;
      }
      if (time >= HOLD_END) title.draw(time - HOLD_END);
      frame = requestAnimationFrame(tick);
    }

    function visibility() {
      cancelAnimationFrame(frame);
      last = 0;
      if (running && !document.hidden) frame = requestAnimationFrame(tick);
    }

    finishSequence.current = () => { if (!skip.hidden) settle(); };
    skip.hidden = !animate;
    title.ready.then(() => {
      if (disposed || skip.hidden) return;
      artworkReady = true;
      // Only resume a cloud waiting at the handoff. Reset the frame clock
      // so network and decode time never count toward the title sequence.
      if (cloud && !running) {
        running = true;
        visibility();
      }
    }).catch(error => {
      if (!disposed) console.error("Opening title could not be decoded", error);
    });
    if (animate) {
      paintMist(...stage.querySelectorAll<HTMLCanvasElement>(".so-mist,.so-veil,.so-haze,.so-vapour"));
      const atMost = (p: Promise<unknown>, ms: number) =>
        Promise.race([p.catch(() => {}), new Promise(resolve => window.setTimeout(resolve, ms))]);
      Promise.all([atMost(document.fonts.ready, 900), photo ? atMost(photo.decode(), 160) : null]).then(() => {
        if (disposed || skip.hidden) return;
        cloud = titleCloud(dust, word, typeof WebGL2RenderingContext === "undefined");
        running = true;
        document.addEventListener("visibilitychange", visibility);
        visibility();
      });
    } else settle();

    document.querySelectorAll<HTMLImageElement>("#profile-gate .pf-art img").forEach(image => {
      image.loading = "eager";
      void image.decode().catch(() => {});
    });

    return () => {
      disposed = true;
      stop();
      title.dispose();
      finishSequence.current = () => {};
      root.removeAttribute(GATE_WARM_ATTR);
      stage.querySelectorAll<HTMLCanvasElement>(".so-mist, .so-veil, .so-haze, .so-vapour").forEach(layer => {
        layer.width = layer.height = 1;
      });
      unlockScroll();
      releaseShell();
    };
  }, { scope: sectionRef, dependencies: [visible, reduce, speed], revertOnUpdate: true });

  // Input capability can change on a tablet without restarting the opening.
  useGSAP(() => {
    if (!visible || !fine || reduce) return;
    const to = (selector: string, prop: string, duration: number) =>
      gsap.quickTo(selector, prop, { duration, ease: "power3" });
    gsap.set(".so-parallax", { transformPerspective: 1100 });
    const px = to(".so-parallax", "x", 1.1), py = to(".so-parallax", "y", 1.1);
    const turn = to(".so-parallax", "rotationY", 1.1);
    const nx = to(".so-name-layer", "x", 1.3), ny = to(".so-name-layer", "y", 1.3);
    const gx = to(".so-glow", "x", 1.6), gy = to(".so-glow", "y", 1.6);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || playingRef.current || !skipRef.current?.hidden) return;
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      px(x * -16); py(y * -4); turn(x * 4);
      nx(x * 9); ny(y * 3);
      gx(x * 34); gy(y * 18);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, { scope: sectionRef, dependencies: [visible, fine, reduce], revertOnUpdate: true });

  useEffect(() => {
    if (visible && pathname === "/") tagOpeningEntry();
  }, [visible, pathname]);

  // This load skipped the opening (a deep link, a project page, or a later page view in the visit): its pictures are not
  // fetched up front, so they never compete with this page's own. Once the page has loaded and gone idle they are warmed
  // in the background, so a replay (the hero's PLAY, Back) finds them ready. Skipped on Save-Data and slow connections,
  // where a replay simply loads them (the sequence already waits for its artwork).
  useEffect(() => {
    if (document.documentElement.hasAttribute("data-opening")) return;
    const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (net?.saveData || /(^|-)(2g|3g)$/.test(net?.effectiveType ?? "")) return;
    let timer = 0;
    let idle = 0;
    const warm = () => {
      if (document.documentElement.hasAttribute("data-opening")) return; // showing loads them anyway
      const art = new window.Image();
      art.decoding = "async";
      art.src = OPENING_WORDMARK_SRC;
      sectionRef.current?.querySelectorAll<HTMLImageElement>("img[loading=lazy]").forEach((img) => (img.loading = "eager"));
    };
    const schedule = () => {
      timer = window.setTimeout(() => {
        if ("requestIdleCallback" in window) idle = window.requestIdleCallback(warm, { timeout: 5000 });
        else warm();
      }, 3000);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      window.clearTimeout(timer);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, []);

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

  /* ---------- PLAY: carry the portrait into the profile screen ---------- */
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
    finishSequence.current(); // a keyboard press before the entrance ended: everything in place first
    try {
      pushProfilesEntry();
      playToProfiles({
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
          finishSequence.current();
          playRef.current?.focus({ preventScroll: true });
        }}
      >
        {text["intro.skip"]}
      </button>
      <div ref={stageRef} data-testid="opening-stage" className="absolute inset-0 overflow-hidden">
        <div className="so-camera absolute inset-0" aria-hidden="true">
          <div className="so-far pointer-events-none absolute inset-0">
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
              <div className="absolute top-[calc(54%-25svh)] left-[calc(50%-min(57.5vw,31rem))] h-[50svh] w-[min(115vw,62rem)] rounded-full bg-[radial-gradient(closest-side,rgba(var(--brand-rgb),0.3),rgba(var(--brand-rgb),0.086)_52%,transparent)] blur-2xl" />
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
          <canvas className="so-cloud" />
          <div className="so-actor absolute left-1/2 -translate-x-1/2">
            <canvas className="so-veil" />
            <canvas className="so-haze" />
          </div>
          <div className="invisible absolute inset-0 flex items-center justify-center px-4">
            <div className="so-title text-center whitespace-nowrap" style={{ "--so-fit": fit } as CSSProperties}>
              <span ref={guideRef} className="so-name">
                {layoutName(guide).map((letter, index) => (
                  <span key={index} className="so-ch align-middle" style={{ width: letter.width * 0.0094 + "em", height: "0.94em" }}>
                    <NameGlyph letter={letter} />
                  </span>
                ))}
              </span>
            </div>
          </div>
        </div>

        <CinematicBloodIntro />

        <div className="so-actor so-photo absolute left-1/2 -translate-x-1/2">
          <div data-testid="opening-portrait" className="so-portrait-in relative size-full">
            <div className="so-parallax relative size-full">
              <div className="so-portrait-zoom relative size-full">
                <div aria-hidden="true" className="so-portrait-glow" />
                <div className="so-portrait-mask absolute inset-0">
                  {portrait?.image ? (
                    <SlotImage
                      slot={portrait} fill loading="lazy" fetchPriority="high" quality={90} sizes={PORTRAIT_SIZES} className="object-contain"
                      style={{
                        "--portrait-size": portraitMaskSize(portrait.image),
                        "--portrait-phone-size": portrait.mobile ? portraitMaskSize(portrait.mobile) : undefined,
                        "--portrait-focus": `${portrait.focusX}% ${portrait.focusY}%`,
                      } as CSSProperties}
                    />
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="so-credits absolute inset-x-0 flex justify-center">
          <p className="so-roles flex items-center whitespace-nowrap uppercase">
            {intro.designations.map((role, i) => (
              <Fragment key={role}>
                {i > 0 ? <span className="so-role-sep">•</span> : null}
                <span>{role}</span>
              </Fragment>
            ))}
          </p>
        </div>

        <div style={{ top: "var(--play-top, 82svh)" }} className="so-play-wrap absolute inset-x-0 z-10 flex justify-center">
          <PlayButton label={intro.playLabel} onPlay={play} onFocus={() => finishSequence.current()} interactive={fine && !reduce} motion={!reduce} busy={playing} buttonRef={playRef} />
          <p id="opening-desc" className="sr-only">
            Starts the portfolio: choose a profile, then explore {profile.name}&rsquo;s work.
          </p>
        </div>
      </div>
    </section>
  );
}
