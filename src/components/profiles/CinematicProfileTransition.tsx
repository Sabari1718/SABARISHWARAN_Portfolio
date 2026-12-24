"use client";

import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CINE, gsap } from "@/lib/gsap";
import { setScene, type Shot } from "@/lib/cinema/shot";
import { scrollToSection } from "@/lib/smooth-scroll";
import { theatreRenderer } from "./theatre-renderer";
import "./theatre.css";

type Props = {
  profile?: string;
  title?: string;
  /** the caption over the hand-off (admin → Site text) */
  caption?: string;
  destination?: string;
  shot?: Shot;
  destinationReady: boolean;
};

const THROUGH = 2.1;
// Leave the last few frames of the three-second window for the page to paint unmasked.
const CROSSING = 0.8;

export function CinematicProfileTransition({ profile, title, caption = "Now Playing", destination, shot, destinationReady }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const projection = useRef<HTMLDivElement>(null);
  const renderer = useRef<ReturnType<typeof theatreRenderer> | null>(null);
  const ready = useRef(false);
  const resume = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    const surface = theatreRenderer(grid.current!);
    renderer.current = surface;
    return () => {
      surface.dispose();
      renderer.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    ready.current = destinationReady;
    if (destinationReady) resume.current?.();
  }, [destinationReady]);

  useLayoutEffect(() => {
    if (!shot || shot.ended) return;
    const layer = stage.current!;
    const screen = projection.current!;
    const room = layer.querySelector<HTMLElement>(".theatre-room")!;
    let w = 1, h = 1;
    const alignSection = () => {
      if (destination && ready.current) scrollToSection(destination, { immediate: true });
    };
    const measure = () => {
      if (!layer.clientWidth || !layer.clientHeight) return;
      w = screen.offsetWidth / layer.clientWidth;
      h = screen.offsetHeight / layer.clientHeight;
      // Rotation can change the height of every section above the destination.
      alignSection();
    };
    const resize = new ResizeObserver(measure);
    resize.observe(screen);
    resize.observe(layer);
    measure();

    const camera = { zoom: 0.72, crossing: 0 };
    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({ paused: true })
        .to(layer, { opacity: 1, duration: 0.23, ease: "power2.inOut" }, 0.2)
        .fromTo(".theatre-light", { opacity: 0 }, { opacity: 1, duration: 0.7, ease: CINE.move }, 0.4)
        .fromTo(screen, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: "sine.inOut" }, 0.55)
        .to(camera, { zoom: 0.93, duration: 0.7, ease: CINE.land }, 0.4)
        .to(camera, { zoom: 1.035, duration: 1, ease: "none" }, 1.1)
        .fromTo(".theatre-label", { opacity: 0, yPercent: 40 }, { opacity: 1, yPercent: 0, duration: 0.3 }, 1.06)
        .fromTo(".theatre-title", { clipPath: "inset(0 100% 0 0)", scale: 1.08, filter: "blur(4px)" }, {
          clipPath: "inset(0 0% 0 0)", scale: 1, filter: "blur(0px)", duration: 0.54, ease: CINE.move,
        }, 1.1)
        .fromTo(".theatre-sweep", { xPercent: -110 }, { xPercent: 110, duration: 0.78, ease: "sine.inOut" }, 1.14)
        .to(camera, { crossing: 1, duration: CROSSING, ease: "power2.inOut" }, THROUGH)
        .to(".theatre-type", { opacity: 0, scale: 1.12, duration: 0.25, ease: "power2.in" }, THROUGH)
        .to(screen, { autoAlpha: 0, duration: 0.45, ease: "sine.inOut" }, 2.18);

      const paint = (time: number) => {
        timeline.time(time);
        if (time < 0.4) return;
        const { crossing, zoom } = camera;
        const fill = 1.06 / Math.min(w, h);
        const scale = zoom * Math.pow(fill / 1.035, crossing);
        screen.style.transform = `scale(${scale})`;
        // Open the exact projection rectangle onto the live page underneath.
        // Its edges follow the screen all the way past the viewport.
        if (crossing > 0) {
          const x = Math.max(0, 50 * (1 - w * scale));
          const y = Math.max(0, 50 * (1 - h * scale));
          room.style.clipPath = `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,
            ${x}% ${y}%,${100-x}% ${y}%,${100-x}% ${100-y}%,${x}% ${100-y}%,${x}% ${y}%)`;
          if (x === 0 && y === 0) return;
        }
        renderer.current?.draw(time, time * 1.26 + 3.6 * crossing);
      };

      // Shot supplies a single real-time clock for the card, GSAP and the GPU.
      // On a slow cross-route load, hold the title until the new section mounts.
      const exit = (at: number) => {
        alignSection();
        setScene("reveal");
        shot.track(at, CROSSING * 1000, p => paint(THROUGH + p * CROSSING));
        shot.beat(at + CROSSING * 1000, () => shot.cancel());
      };
      shot.track(0, THROUGH * 1000, p => paint(p * THROUGH));
      shot.beat(THROUGH * 1000, () => {
        if (ready.current) exit(THROUGH * 1000);
        else resume.current = () => {
          resume.current = null;
          shot.nextPhase();
          exit(0);
        };
      });
    }, layer);

    return () => {
      resume.current = null;
      resize.disconnect();
      ctx.revert();
      room.style.removeProperty("clip-path");
      screen.style.removeProperty("transform");
    };
  }, [shot, destination]);

  return createPortal(
    <div ref={stage} className="profile-theatre" data-profile-id={profile} data-destination={destination} aria-hidden="true">
      <div className="theatre-room">
        <div className="theatre-light">
          <div ref={grid} className="theatre-grid" />
          <div className="theatre-spill" />
        </div>
      </div>
      <div ref={projection} className="theatre-screen">
        <div className="theatre-type">
          <span className="theatre-label">{caption}</span>
          <span className="theatre-title font-display">{title}</span>
        </div>
        <div className="theatre-sweep" />
      </div>
    </div>,
    document.body,
  );
}
