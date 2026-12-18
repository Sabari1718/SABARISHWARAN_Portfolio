"use client";

import { useRef, type CSSProperties, type PointerEvent, type RefObject } from "react";
import { spring } from "framer-motion";
import { gsap, useGSAP } from "@/lib/gsap";

interface PlayButtonProps {
  label: string;
  onPlay: () => void;
  /** keyboard focus before the button has appeared: the opening jumps to its final frame */
  onFocus: () => void;
  /** mouse effects (magnetic pull, cursor light, hover spring): fine pointers only, never with reduced motion */
  interactive: boolean;
  /** press feedback (all pointers), off with reduced motion */
  motion: boolean;
  /** the PLAY transition is running: hover effects stand still, the parent animates the button */
  busy: boolean;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

/**
 * PLAY — a cinematic launch control in the portfolio's crimson and black (styles: globals.css → "PLAY").
 *
 *   surface   dark glass over crimson → black: bevelled, a curved reflection along the top, a deep shadow
 *   border    a thin lit rim with two lights travelling around it; on hover a brighter spot follows the pointer
 *   icon      a white play triangle in its own recessed disc (the opening timeline turns it in); hover fills the
 *             disc with crimson and draws the ring around it closed
 *   label     on hover each letter rolls over in turn, and the word opens up slightly
 *   aura      a faint breathing glow behind the button, wider on hover
 *   mouse     magnetic pull and a 3D tilt towards the pointer (GSAP quickTo on the frame); the icon, label and
 *             reflection shift by different amounts (CSS, --nx/--ny), so the button has real depth
 *   press     the button sinks (scale + 2px down, deeper inner shadow, the triangle squeezes) and springs back
 *
 * Element ownership: the frame's x/y/rotation belong to the pointer, the button's scale to the spring (and to the
 * parent's PLAY transition while `busy`), the parent's wrapper to the opening timeline.
 */
export function PlayButton({ label, onPlay, onFocus, interactive, motion, busy, buttonRef }: PlayButtonProps) {
  const frameRef = useRef<HTMLSpanElement>(null);
  const pull = useRef<Record<"x" | "y" | "rx" | "ry", gsap.QuickToFunc> | null>(null);
  const hot = useRef(false);

  useGSAP(
    () => {
      const frame = frameRef.current;
      if (!frame || !interactive) {
        pull.current = null;
        return;
      }
      gsap.set(frame, { transformPerspective: 700 });
      pull.current = {
        x: gsap.quickTo(frame, "x", { duration: 0.55, ease: "power3" }),
        y: gsap.quickTo(frame, "y", { duration: 0.55, ease: "power3" }),
        rx: gsap.quickTo(frame, "rotationX", { duration: 0.5, ease: "power3" }),
        ry: gsap.quickTo(frame, "rotationY", { duration: 0.5, ease: "power3" }),
      };
      return () => {
        pull.current = null;
      };
    },
    { scope: frameRef, dependencies: [interactive], revertOnUpdate: true },
  );

  const respond = (scale: number, press = false) => {
    const btn = buttonRef.current;
    if (!btn || !motion) return;
    const bounce = spring({ keyframes: [0,1], stiffness: 335, damping: 22 });
    gsap.to(
      btn,
      press ? { scale, y: 2, duration: 0.14, ease: "power2.out", overwrite: "auto" } : { scale, y: 0, duration: 0.58, ease: (t: number) => t === 1 ? 1 : bounce.next(t * 580).value, overwrite: "auto" },
    );
  };

  const onPointerEnter = (e: PointerEvent<HTMLButtonElement>) => {
    if (busy || !interactive || e.pointerType !== "mouse") return;
    hot.current = true;
    e.currentTarget.dataset.hot = "";
    respond(1.06);
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (busy || !interactive || e.pointerType !== "mouse") return;
    const btn = e.currentTarget;
    const r = btn.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    pull.current?.x(nx * r.width * 0.16);
    pull.current?.y(ny * r.height * 0.36);
    pull.current?.rx(ny * -16);
    pull.current?.ry(nx * 14);
    btn.style.setProperty("--px", `${((nx + 0.5) * 100).toFixed(1)}%`);
    btn.style.setProperty("--py", `${((ny + 0.5) * 100).toFixed(1)}%`);
    btn.style.setProperty("--nx", nx.toFixed(3));
    btn.style.setProperty("--ny", ny.toFixed(3));
  };
  const onPointerLeave = (e: PointerEvent<HTMLButtonElement>) => {
    hot.current = false;
    delete e.currentTarget.dataset.hot;
    delete e.currentTarget.dataset.pressed;
    pull.current?.x(0);
    pull.current?.y(0);
    pull.current?.rx(0);
    pull.current?.ry(0);
    e.currentTarget.style.setProperty("--nx", "0");
    e.currentTarget.style.setProperty("--ny", "0");
    if (!busy) respond(1);
  };
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (busy) return;
    e.currentTarget.dataset.pressed = "";
    respond(0.94, true);
  };
  const onPointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    delete e.currentTarget.dataset.pressed;
    if (!busy) respond(hot.current ? 1.06 : 1);
  };

  return (
    <span ref={frameRef} className="so-play-frame">
      <span aria-hidden="true" className="so-play-aura" />
      <button
        ref={buttonRef}
        type="button"
        onClick={onPlay}
        onFocus={onFocus}
        onPointerEnter={onPointerEnter}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        aria-describedby="opening-desc"
        aria-disabled={busy || undefined}
        data-testid="opening-play"
        className="so-play"
      >
        <span aria-hidden="true" className="so-play-surface" />
        <span aria-hidden="true" className="so-play-glass" />
        <span aria-hidden="true" className="so-play-light" />
        <span aria-hidden="true" className="so-play-shimmer" />
        <span aria-hidden="true" className="so-play-ring" />
        <span aria-hidden="true" className="so-play-edge" />
        <span aria-hidden="true" className="so-play-icon">
          <svg viewBox="0 0 40 40" width="40" height="40">
            <circle className="so-play-track" cx="20" cy="20" r="18.6" />
            <circle className="so-play-arc" cx="20" cy="20" r="18.6" pathLength="100" />
            <g className="so-play-tri-in">
              <path className="so-play-tri" d="M16.2 12.9c0-1.05 1.16-1.7 2.06-1.14l10.5 6.6c.84.53.84 1.75 0 2.28l-10.5 6.6c-.9.56-2.06-.09-2.06-1.14z" />
            </g>
          </svg>
        </span>
        <span className="sr-only">{label}</span>
        <span aria-hidden="true" className="so-play-label">
          {[...label].map((ch, i) => (
            <span key={i} className="so-play-ch" data-ch={ch} style={{ "--i": i } as CSSProperties}>
              {ch}
            </span>
          ))}
        </span>
      </button>
    </span>
  );
}
