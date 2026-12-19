"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { ProfileCard } from "./ProfileCard";
import { BrandLogo } from "@/components/ui/Logo";
import { useContent } from "@/lib/content/context";
import type { ViewerProfileContent as ViewerProfile } from "@/lib/content/types";
import { Shot, cancelShot, holdLoops, nudgeCursor, setScene } from "@/lib/cinema/shot";
import { SETTLED, profilesArrive } from "@/lib/cinema/to-profiles";
import { chooseProfile, enterWorld, prepareDestination, settleWorld } from "@/lib/cinema/to-world";
import { paintMist } from "@/lib/cinema/mist";
import { gsap } from "@/lib/gsap";
import { useOpeningHandoff, useOpeningVisible } from "@/lib/intro";
import { inertShell, lockScroll, releaseShell, scrollToSection, unlockScroll } from "@/lib/smooth-scroll";
import { useMediaQuery, usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { beginGateExit, closeGate, consumeProfilesEntry, dismissGate, setViewer, useGateDismissible, useGateOpen, useViewerId } from "@/lib/viewer";

type Phase = "idle" | "choosing" | "revealing";

/**
 * "WHO'S EXPLORING?" — the profile screen shown after PLAY (and again from "Change profile").
 * Visibility is CSS-driven (html[data-gate]) so it is on screen from first paint. The movement belongs to the
 * transition controller (src/lib/cinema):
 *
 *   entrance   to-profiles.ts. After PLAY it is already under way when this component learns that it is open
 *              (data-entered): the screen stands ready behind the opening and the portrait flies into its card.
 *              Opened in any other way (a link, "Change profile", Forward), it starts here.
 *   hover      a light in the hovered profile's colour comes up behind its card, the other cards step back
 *   select     to-world.ts: the chosen card becomes an object of its destination, each profile in its own way;
 *              the page underneath is brought to the profile's start section while the card is moving
 *
 * Keyboard: arrows move between profiles, Tab stays inside, Esc closes a reopened screen. Reduced motion: no
 * movement, choices apply at once. The starting states live in CSS (globals.css → "Profile gate") so nothing
 * flashes before hydration.
 */
export function ProfileSelection() {
  const { gate } = useContent();
  const viewerProfiles = gate.profiles;
  const open = useGateOpen();
  const openingVisible = useOpeningVisible();
  const reduce = usePrefersReducedMotion();
  const interactive = useMediaQuery("(hover: hover) and (pointer: fine) and (min-width: 640px)") && !reduce;
  const lastId = useViewerId();
  const dismissible = useGateDismissible();
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [chosen, setChosen] = useState<string | null>(null);
  // "Last viewed" means the previous visit: hold it while a choice is leaving, so the badge never jumps
  // onto the card that was just picked (setViewer records the new choice at the start of the exit)
  const [lastShown, setLastShown] = useState(lastId);
  if (chosen === null && lastShown !== lastId) setLastShown(lastId);
  const rootRef = useRef<HTMLDivElement>(null);
  const tintsRef = useRef<HTMLDivElement>(null);
  const pending = useRef<ViewerProfile | null>(null);
  const shotRef = useRef<Shot | null>(null); // the running transition
  const queued = useRef<AbortController | null>(null);
  const words = gate.heading.split(/\s+/).filter(Boolean);

  // the opening dissolves over this screen after PLAY: the entrance starts underneath it, not after it
  const handoff = useOpeningHandoff();
  const ready = open && (!openingVisible || handoff);

  const toPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  // Keep the last smoke field across the shared portrait flight. A direct
  // visit to #profiles has no opening, so paint a new field in that case.
  useLayoutEffect(() => {
    if (!open || reduce) return;
    const canvas = rootRef.current?.querySelector<HTMLCanvasElement>(".pg-mist");
    if (!canvas) return;
    if (canvas.width !== 512) paintMist(canvas);
  }, [open, reduce]);

  const covered = open || phase === "revealing";
  // During both phases lock page scroll and make the site behind it inert.
  useEffect(() => {
    if (!covered) return;
    lockScroll();
    inertShell();
    return () => {
      unlockScroll();
      releaseShell();
    };
  }, [covered]);

  /* ---------- entrance ---------- */
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (!open) {
      queued.current?.abort();
      queued.current = null;
      // closed, or standing ready behind the opening: at rest, with the artwork still
      if (phaseRef.current === "idle" && !root.dataset.moving) {
        if (document.documentElement.dataset.scene === "profiles") setScene(null);
        delete root.dataset.entered;
        root.querySelectorAll("svg").forEach((svg) => svg.pauseAnimations());
      }
      return;
    }
    if (!ready) return;
    if ("entered" in root.dataset) return;
    if (reduce) {
      setScene("profiles");
      root.dataset.entered = "";
      holdLoops(root, null);
      return;
    }
    const shot = new Shot();
    try {
      setScene("enter");
      profilesArrive(shot, root, { at: 0 });
      shot.beat(865, () => shot.cancel());
    } catch (error) {
      console.error("Profile entrance interrupted", error);
      shot.cancel();
      root.dataset.entered = "";
      holdLoops(root, null);
    }
  }, [open, ready, reduce]);

  // Warm only the pictures a visitor can reach. There is no second hidden
  // transition competing with a click for the persistent overlay.
  useEffect(() => {
    if (!ready) return;
    for (const p of viewerProfiles) prepareDestination(p.start);
  }, [ready, viewerProfiles]);

  // the portfolio keeps the width it will have with its scrollbar while this screen covers it (globals.css)
  useEffect(() => {
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;overflow:scroll;width:60px;height:60px";
    document.body.append(probe);
    document.documentElement.style.setProperty("--scrollbar", `${probe.offsetWidth - probe.clientWidth}px`);
    probe.remove();
  }, []);

  // Once visible, put keyboard focus on the last-viewed profile (or the first).
  useEffect(() => {
    if (!ready) return;
    const root = rootRef.current;
    const focusCard = () => {
      if (phaseRef.current !== "idle" || !root || root.contains(document.activeElement)) return;
      const target =
        root?.querySelector<HTMLButtonElement>(`[data-profile="${lastShown ?? viewerProfiles[0]?.id}"]`) ??
        root?.querySelector<HTMLButtonElement>("[data-profile]");
      target?.focus({ preventScroll: true });
    };
    if (root?.dataset.moving === "enter") root.addEventListener(SETTLED, focusCard, { once: true });
    else focusCard();
    return () => root?.removeEventListener(SETTLED, focusCard);
  }, [ready, lastShown, viewerProfiles]);

  /* ---------- hover: the screen takes on the hovered profile's colour ---------- */
  const hover = useCallback(
    (id: string | null, level = 0.74) => {
      if (phaseRef.current !== "idle") return;
      tintsRef.current?.querySelectorAll<HTMLElement>("[data-tint]").forEach((el) => {
        gsap.to(el, { autoAlpha: el.dataset.tint === id ? level : 0, duration: reduce ? 0 : 0.8, ease: "power2.out", overwrite: "auto" });
      });
    },
    [reduce],
  );

  /** After the screen has gone: ready for the next time it is opened. */
  const reset = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const tints = root.querySelectorAll("[data-tint]");
    gsap.killTweensOf(tints);
    gsap.set(tints, { clearProps: "all" });
    holdLoops(root, null);
    delete root.dataset.entered;
  }, []);

  const reveal = useCallback(
    (p: ViewerProfile) => {
      const root = rootRef.current;
      const card = root?.querySelector<HTMLElement>(`[data-profile="${p.id}"]`) ?? null;
      const shot = shotRef.current;
      const done = () => {
        shotRef.current = null;
        setScene(null);
        closeGate();
        toPhase("idle");
        setChosen(null);
        reset();
      };
      // the page underneath moves to the starting section (unseen), then the card travels into it
      scrollToSection(p.start, { immediate: true });
      toPhase("revealing");
      beginGateExit();
      if (reduce || !root || !card || !shot || shot.ended) {
        done();
        return;
      }
      try {
        shot.nextPhase();
        const landed = enterWorld(shot, { root, card, style: p.artwork, start: p.start });
        settleWorld(shot, landed + 195, done);
      } catch (error) {
        console.error("Destination transition interrupted", error);
        shot.cancel();
        done();
        setScene(null);
      }
      requestAnimationFrame(nudgeCursor); // the card has left from under the pointer
    },
    [reduce, reset, toPhase],
  );

  useEffect(() => () => {
    queued.current?.abort();
    shotRef.current?.cancel();
  }, []);

  // Chosen from another page ("Change profile" on a project page): reveal once the home page is mounted.
  useEffect(() => {
    if (pathname !== "/" || !pending.current) return;
    const p = pending.current;
    pending.current = null;
    const raf = requestAnimationFrame(() => reveal(p));
    return () => cancelAnimationFrame(raf);
  }, [pathname, reveal]);

  const select = (p: ViewerProfile, el: HTMLElement) => {
    if (phaseRef.current !== "idle") return;
    const root = rootRef.current;
    // a quick visitor: the cards are still flying into place; the choice is taken the moment they stand
    if (root?.dataset.moving === "enter") {
      if (queued.current) return;
      const controller = new AbortController();
      queued.current = controller;
      root.addEventListener(SETTLED, () => {
        queued.current = null;
        select(p, el);
      }, { once: true, signal: controller.signal });
      return;
    }
    prepareDestination(p.start);
    hover(p.id, 0.85); // a trace of the chosen profile's light (touch screens too); the screen itself stays dark
    toPhase("choosing");
    const go = () => {
      setViewer(p.id);
      setChosen(p.id);
      // the start section replaces the "#profiles" history entry, so Back leads to what came before
      // the profile screen (the series opening, or the page where "Change profile" was pressed)
      const hash = p.start === "home" ? "/" : `/#${p.start}`;
      consumeProfilesEntry();
      if (pathname === "/") {
        history.replaceState(null, "", hash);
        reveal(p);
      } else {
        pending.current = p;
        router.replace(hash, { scroll: false });
      }
    };
    if (reduce || !root) {
      go();
      return;
    }
    let shot: Shot;
    try {
      shot = chooseProfile(root, el);
    } catch (error) {
      console.error("Profile selection interrupted", error);
      cancelShot();
      go();
      return;
    }
    shotRef.current = shot;
    // a transition stopped before the page was reached (Back): the screen is usable again
    shot.onEnd(() => {
      if (phaseRef.current !== "choosing") return;
      pending.current = null;
      shotRef.current = null;
      setChosen(null);
      toPhase("idle");
      holdLoops(root, null);
      setScene("profiles");
    });
    // the press is on the compositor: React, history and scrolling can work underneath it
    shot.beat(360, go);
  };

  const dismiss = () => {
    if (!dismissible || phaseRef.current !== "idle") return;
    dismissGate();
  };

  // Arrow keys move between profiles; Tab stays inside the dialog; Esc closes when reopened via "Change profile".
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const root = rootRef.current;
    if (!root) return;
    if (e.key === "Escape") {
      e.preventDefault();
      dismiss();
      return;
    }
    const cards = [...root.querySelectorAll<HTMLButtonElement>("[data-profile]")];
    const i = cards.indexOf(document.activeElement as HTMLButtonElement);
    const move = (n: number) => {
      e.preventDefault();
      cards[(n + cards.length) % cards.length]?.focus();
    };
    if (i !== -1 && (e.key === "ArrowRight" || e.key === "ArrowDown")) return move(i + 1);
    if (i !== -1 && (e.key === "ArrowLeft" || e.key === "ArrowUp")) return move(i - 1);
    if (e.key === "Home") return move(0);
    if (e.key === "End") return move(cards.length - 1);
    if (e.key === "Tab") {
      const focusables = [...root.querySelectorAll<HTMLElement>("button:not([disabled])")];
      if (!focusables.length) return;
      e.preventDefault();
      const j = focusables.indexOf(document.activeElement as HTMLElement);
      focusables[e.shiftKey ? (j <= 0 ? focusables.length - 1 : j - 1) : (j + 1) % focusables.length].focus();
    }
  };

  return (
    <div
      ref={rootRef}
      id="profile-gate"
      className="profile-gate fixed inset-0 z-[90] flex-col overflow-y-auto overscroll-contain bg-ink"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-title"
      aria-describedby="gate-desc"
      data-testid="profile-gate"
      data-phase={phase}
      inert={!open || phase !== "idle"}
      data-lenis-prevent
      onKeyDown={onKeyDown}
    >
      {/* cinematic backdrop: crimson stage light, a slow drifting glow, one tint per profile (hover), grain */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        <canvas className="pg-mist" />
        <div ref={tintsRef} className="absolute inset-0">
          {viewerProfiles.map((p, i) => (
            <div
              key={p.id}
              data-tint={p.id}
              className="pg-tint"
              // a pool of light behind the profile's own card (the cards are ~18vw apart on desktop), not a coloured screen
              style={{ background: `radial-gradient(min(34rem, 85vw) min(30rem, 60vw) at calc(50% + ${i - (viewerProfiles.length - 1) / 2} * min(18vw, 18rem)) 62%, ${p.theme.glow}, transparent 72%)` }}
            />
          ))}
        </div>
        <div className="pg-beam" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black to-transparent" />
        <div className="grain absolute inset-0" />
      </div>

      <header className="pg-bar gutter flex h-16 shrink-0 items-center justify-between sm:h-20">
        <BrandLogo className="text-[clamp(2rem,6.5vw,2.6rem)]" deferred={false} />
        {dismissible ? (
          <button
            type="button"
            onClick={dismiss}
            className="inline-flex size-11 items-center justify-center rounded-full text-muted ring-1 ring-white/15 transition-colors ring-inset hover:bg-white/10 hover:text-white"
            aria-label="Close and keep the current profile"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        ) : null}
      </header>

      <div className="m-auto w-full max-w-6xl px-4 pt-2 pb-12 text-center sm:px-8 sm:pt-4 sm:pb-16">
        <div className="pg-head">
          <h2 id="gate-title" className="pg-title font-display text-[clamp(2.9rem,11vw,6rem)] leading-[0.9] tracking-[0.02em] text-white">
            <span className="sr-only">{gate.heading}</span>
            {/* each word is a mask; its letters rise out of it */}
            <span aria-hidden="true">
              {words.map((word, wi) => (
                <Fragment key={wi}>
                  {wi > 0 ? " " : null}
                  <span className="pg-word">
                    {[...word].map((ch, ci) => (
                      <span key={ci} className="pg-char">
                        {ch}
                      </span>
                    ))}
                  </span>
                </Fragment>
              ))}
            </span>
          </h2>
          <span aria-hidden="true" className="pg-rule" />
          <p id="gate-desc" className="pg-sub mx-auto mt-4 max-w-md text-[0.95rem] leading-relaxed text-muted sm:text-base">
            {gate.subtitle}
          </p>
        </div>

        <ul className="pf-grid mx-auto mt-6 grid max-w-[70rem] gap-3 text-left sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6" aria-label="Profiles">
          {viewerProfiles.map((p) => (
            <ProfileCard
              key={p.id}
              profile={p}
              isLast={lastShown === p.id}
              chosen={chosen === p.id}
              locked={phase !== "idle"}
              interactive={interactive}
              animated={!reduce}
              onSelect={select}
              onHover={hover}
            />
          ))}
        </ul>

        <p className="pg-foot mt-9 text-xs tracking-[0.18em] text-subtle uppercase sm:mt-12">Your choice is remembered on this device only</p>
      </div>
    </div>
  );
}
