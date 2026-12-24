"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { spring } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ProfileAvatar } from "./ProfileAvatar";
import { profileTheme } from "@/data/theme";
import { useContent } from "@/lib/content/context";
import type { ViewerProfileContent } from "@/lib/content/types";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface ProfileCardProps {
  profile: ViewerProfileContent;
  /** The profile chosen on a previous visit ("Last viewed"). */
  isLast: boolean;
  chosen: boolean;
  /** a choice is being made: the card stops following the pointer */
  locked: boolean;
  /** mouse effects (3D tilt, magnetic pull, parallax, spring): fine pointers at 640px+, never with reduced motion */
  interactive: boolean;
  /** looping details in the artwork (off with reduced motion) */
  animated: boolean;
  onSelect: (p: ViewerProfileContent, el: HTMLElement) => void;
  /** pointer / keyboard focus on a card (null = none): the screen takes on that profile's colour */
  onHover: (id: string | null) => void;
}

/** Tiny embers rising over a photograph card, in the profile's own colour (deterministic positions). */
const embers = Array.from({ length: 7 }, (_, i) => ({
  left: `${12 + ((i * 37) % 76)}%`,
  "--d": `${(4.5 + (i % 3) * 1.3).toFixed(1)}s`,
  "--delay": `${(-i * 1.15).toFixed(2)}s`,
}));

/** CREATIVE: motes at three depths; each follows the pointer by its own amount (deterministic positions). */
const motes = Array.from({ length: 12 }, (_, i) => ({
  left: `${6 + ((i * 41) % 88)}%`,
  top: `${6 + ((i * 29) % 58)}%`,
  "--depth": `${14 + (i % 3) * 20}px`,
  "--size": `${2 + (i % 3)}px`,
  "--d": `${(3.2 + (i % 4) * 0.8).toFixed(1)}s`,
  "--delay": `${(-i * 0.7).toFixed(1)}s`,
}));

/**
 * One profile on the "Who's exploring?" screen, in the profile's own colour identity (theme → CSS variables).
 * Phones: a row (artwork thumbnail + text). Tablets: 2 × 2 cards. Desktop: four tall cards.
 *
 * Mouse (GSAP): the card tilts in 3D towards the pointer and is pulled a little after it (quickTo on the button),
 * lifts and springs up in scale, its artwork moves the other way (parallax, on .pf-art), a spotlight and the
 * border light follow the pointer, its shadow falls away from it, its text floats a little above the picture, its
 * name rolls over letter by letter, and a layer of its own answers the pointer (.pf-id: key light on the
 * portrait, a silver sheen, a lit code grid, drifting motes) — all CSS variables. The other cards dim (CSS
 * on .pf-dim, an element GSAP never touches), and the screen takes on this profile's colour (ProfileSelection).
 * Every pointer: press-down feedback. The entrance and the selection are animated by ProfileSelection on the <li>.
 */
export function ProfileCard({ profile, isLast, chosen, locked, interactive, animated, onSelect, onHover }: ProfileCardProps) {
  const cardRef = useRef<HTMLButtonElement>(null);
  const artRef = useRef<HTMLSpanElement>(null);
  const movers = useRef<Record<"rx" | "ry" | "x" | "y" | "ax" | "ay", gsap.QuickToFunc> | null>(null);
  const hot = useRef(false);
  /** the card's box, measured once per hover (reading it on every pointer event forced a style + layout pass each time) */
  const box = useRef<DOMRect | null>(null);
  /** the latest pointer position, applied once per frame (mice can report up to 1000 moves a second) */
  const pending = useRef<{ x: number; y: number } | null>(null);
  const frame = useRef(0);
  const { nav, text } = useContent();
  const start = nav.items.find((n) => n.id === profile.start)?.label ?? "Home";
  const { accent, accent2, tint, glow } = profileTheme(profile.theme);
  const photo = Boolean(profile.image?.image);

  useGSAP(
    () => {
      const card = cardRef.current;
      const art = artRef.current;
      if (!card || !art || !interactive) {
        movers.current = null;
        return;
      }
      gsap.set(card, { transformPerspective: 1000 });
      const to = (el: Element, prop: string, duration: number) => gsap.quickTo(el, prop, { duration, ease: "power3" });
      movers.current = {
        rx: to(card, "rotationX", 0.6),
        ry: to(card, "rotationY", 0.6),
        x: to(card, "x", 0.7),
        y: to(card, "y", 0.7),
        ax: to(art, "x", 0.9),
        ay: to(art, "y", 0.9),
      };
      return () => {
        movers.current = null;
      };
    },
    { scope: cardRef, dependencies: [interactive], revertOnUpdate: true },
  );

  // the cached box is stale once the screen scrolls (short windows) or the window resizes; a pending frame never
  // outlives the card
  useEffect(() => {
    const forget = () => (box.current = null);
    const gate = cardRef.current?.closest(".profile-gate");
    gate?.addEventListener("scroll", forget, { passive: true });
    window.addEventListener("resize", forget);
    return () => {
      gate?.removeEventListener("scroll", forget);
      window.removeEventListener("resize", forget);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const scaleTo = (scale: number, press = false) => {
    const card = cardRef.current;
    if (!card || (!interactive && !press)) return;
    const lift = spring({ keyframes: [0, 1], stiffness: 285, damping: 24 });
    gsap.to(card, {
      scale, duration: press ? .105 : .58,
      ease: press ? "power2.out" : (t: number) => t === 1 ? 1 : lift.next(t * 580).value,
      overwrite: "auto",
    });
  };

  const settle = (el: HTMLElement) => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    pending.current = null;
    box.current = null;
    const m = movers.current;
    m?.rx(0);
    m?.ry(0);
    m?.x(0);
    m?.y(0);
    m?.ax(0);
    m?.ay(0);
    for (const v of ["--sx", "--sy"]) el.style.setProperty(v, "0px");
    for (const v of ["--nx", "--ny"]) el.style.setProperty(v, "0");
    hot.current = false;
    scaleTo(1, !interactive);
  };

  const onPointerEnter = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.closest("[data-moving]")) return;
    onHover(profile.id);
    if (locked || !interactive || e.pointerType !== "mouse") return;
    hot.current = true;
    box.current = null;
    scaleTo(1.032);
  };
  const applyPointer = () => {
    frame.current = 0;
    const m = movers.current;
    const el = cardRef.current;
    const p = pending.current;
    pending.current = null;
    if (!m || !el || !p || locked || el.closest("[data-moving]")) return;
    // measured at the start of a frame, before this frame's writes; re-read after the screen scrolls or resizes
    // (the effect above clears it)
    const r = (box.current ??= el.getBoundingClientRect());
    const e = p;
    const px = gsap.utils.clamp(0, 1, (e.x - r.left) / r.width);
    const py = gsap.utils.clamp(0, 1, (e.y - r.top) / r.height);
    const nx = px - 0.5;
    const ny = py - 0.5;
    m.rx(-ny * 7);
    m.ry(nx * 8);
    m.x(nx * 14);
    m.y(ny * 9 - 10); // lifted while hovered
    m.ax(-nx * 20);
    m.ay(-ny * 15);
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--nx", nx.toFixed(3));
    el.style.setProperty("--ny", ny.toFixed(3));
    el.style.setProperty("--sx", `${(-nx * 30).toFixed(1)}px`);
    el.style.setProperty("--sy", `${(-ny * 22).toFixed(1)}px`);
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (locked || !movers.current || e.pointerType !== "mouse") return;
    pending.current = { x: e.clientX, y: e.clientY };
    if (!frame.current) frame.current = requestAnimationFrame(applyPointer);
  };
  const onPointerLeave = (e: PointerEvent<HTMLButtonElement>) => {
    onHover(null);
    hot.current = false;
    if (!locked) settle(e.currentTarget);
  };
  const onPointerDown = () => {
    if (!locked && animated) scaleTo(0.97, true);
  };
  const onPointerUp = () => {
    if (!locked && animated) scaleTo(hot.current ? 1.032 : 1, !interactive);
  };

  return (
    <li className="pf-item relative">
      {/* dims, desaturates and shrinks a little while another card is hovered (CSS :has, never animated by GSAP) */}
      <span className="pf-dim">
        {/* coloured halo behind the card (opacity only) */}
        <span aria-hidden="true" className="pf-halo" style={{ "--pf-glow": glow } as CSSProperties} />
        <button
          ref={cardRef}
          type="button"
          data-profile={profile.id}
          data-artwork={profile.artwork}
          data-testid="profile-card"
          data-chosen={chosen ? "" : undefined}
          data-cursor="card"
          data-cursor-label={text["profiles.cursor"]}
          onClick={(e) => {
            if (!locked) settle(e.currentTarget); // flat again before it leaves the row
            onSelect(profile, e.currentTarget);
          }}
          onPointerEnter={onPointerEnter}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          // keyboard focus lights the screen like hover; the screen's own initial focus (after PLAY) does not
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible")) onHover(profile.id);
          }}
          onBlur={() => onHover(null)}
          aria-labelledby={`profile-${profile.id}-name profile-${profile.id}-sub`}
          aria-describedby={`profile-${profile.id}-desc profile-${profile.id}-go`}
          className="pf-card group"
          style={{ "--pf-accent": accent, "--pf-accent-2": accent2, "--pf-tint": tint, "--pf-glow": glow } as CSSProperties}
        >
          <span ref={artRef} className="pf-art">
            {/* the entrance uncovers the artwork and a choice zooms it (ProfileSelection, GSAP) */}
            <span className="pf-art-in">
              <ProfileAvatar profile={profile} className="size-full" animated={animated} />
            </span>
          </span>
          {/* photographs: premium light from the top corner and a few rising embers in the profile's colour */}
          {photo ? (
            <span aria-hidden="true" className="pf-fx-photo">
              <span className="pf-fx-rim" />
              {animated
                ? embers.map((style, i) => <span key={i} className="pf-fx-ember" style={style as CSSProperties} />)
                : null}
            </span>
          ) : null}
          {/* slow drifting light in the profile's colours (the card's living background) */}
          <span aria-hidden="true" className="pf-ambient" />
          <span aria-hidden="true" className="pf-id" data-identity={photo ? "portrait" : profile.artwork}>
            {profile.artwork === "creative" && !photo && animated
              ? motes.map((style, i) => <span key={i} className="pf-mote" style={style as CSSProperties} />)
              : null}
          </span>
          <span aria-hidden="true" className="pf-shade" />
          <span aria-hidden="true" className="pf-spot" />
          <span aria-hidden="true" className="pf-sweep" />
          <span aria-hidden="true" className="pf-border" />
          <span aria-hidden="true" className="pf-border pf-border-hot" />

          <span className="pf-body">
            <span id={`profile-${profile.id}-sub`} className="pf-sub">
              {profile.subtitle}
            </span>
            <span id={`profile-${profile.id}-name`} aria-label={profile.name} className="pf-name font-display">
              {[...profile.name].map((ch, i) => (
                <span key={i} aria-hidden="true" className="pf-ch" data-ch={ch} style={{ "--i": i } as CSSProperties}>
                  {ch === " " ? "\u00a0" : ch}
                </span>
              ))}
            </span>
            <span aria-hidden="true" data-testid="profile-indicator" className={cn("pf-line", (isLast || chosen) && "pf-line-on")} />
            <span className="pf-more">
              <span>
                <span id={`profile-${profile.id}-desc`} className="pf-desc">
                  {profile.description}
                </span>
                <span id={`profile-${profile.id}-go`} className="pf-go">
                  Starts at {start}
                  <ArrowRight className="pf-go-arrow size-3.5" aria-hidden="true" />
                </span>
              </span>
            </span>
          </span>

          {isLast ? <span className="pf-badge">{text["profiles.lastViewed"]}</span> : null}
        </button>
      </span>
    </li>
  );
}
