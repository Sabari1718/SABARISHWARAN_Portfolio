"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring } from "framer-motion";
import { ChevronDown, Download, Mail, Search, UserRound } from "lucide-react";
import { CommandPalette } from "./CommandPalette";
import { MobileTabBar } from "./MobileTabBar";
import { isSectionLink } from "./nav-items";
import { Logo } from "@/components/ui/Logo";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { ProfileAvatar } from "@/components/profiles/ProfileAvatar";
import { useContent } from "@/lib/content/context";
import type { NavItemContent } from "@/lib/content/types";
import { useOpeningVisible } from "@/lib/intro";
import { lockScroll, scrollToSection, unlockScroll } from "@/lib/smooth-scroll";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { useScrollSpy } from "@/lib/use-scroll-spy";
import { openGate, useGateOpen, useViewerId } from "@/lib/viewer";
import { cn } from "@/lib/utils";

/** "⌘" on Apple platforms, "Ctrl" elsewhere (server/hydration: "Ctrl"). */
function useModKey() {
  return useSyncExternalStore(
    () => () => {},
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"),
    () => "Ctrl",
  );
}

/** Click ripple (transform + opacity only). */
function useRipple() {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const id = e.timeStamp;
    setRipples((list) => [...list, { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
    window.setTimeout(() => setRipples((list) => list.filter((it) => it.id !== id)), 650);
  };
  const nodes = (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {ripples.map((r) => (
        <span key={r.id} className="ripple" style={{ left: r.x, top: r.y }} />
      ))}
    </span>
  );
  return { onPointerDown, nodes };
}

/** On the home page, section links scroll smoothly (Lenis) instead of jumping (other links behave normally). */
function useSectionLink(onNavigate?: () => void) {
  const pathname = usePathname();
  return (id: string, href?: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    onNavigate?.();
    if (href !== undefined && !isSectionLink({ id, href })) return;
    if (pathname !== "/" || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    // let an overlay (drawer) release its scroll lock first
    window.setTimeout(() => {
      scrollToSection(id);
      history.replaceState(null, "", id === "home" ? "/" : `/#${id}`);
    }, 10);
  };
}

function NavLink({
  item,
  active,
  emphasised,
  magnetic,
  onClick,
}: {
  item: NavItemContent;
  active: boolean;
  emphasised: boolean;
  /** the label drifts towards the pointer (mouse, motion allowed) */
  magnetic: boolean;
  onClick: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 320, damping: 20 });
  const y = useSpring(my, { stiffness: 320, damping: 20 });
  return (
    <Link
      href={isSectionLink(item) ? `/#${item.id}` : item.href}
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      data-testid={`nav-${item.id === "link" ? item.key : item.id}`}
      {...(/^https?:/i.test(item.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onPointerMove={(e) => {
        if (!magnetic || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width - 0.5) * 10);
        my.set(((e.clientY - r.top) / r.height - 0.5) * 6);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className={cn(
        "group/nav relative flex h-11 items-center px-2 text-[0.76rem] font-bold tracking-[0.12em] uppercase transition-colors duration-300 xl:px-3.5 xl:tracking-[0.15em]",
        active ? "text-white" : "text-muted hover:text-white",
      )}
    >
      {active ? (
        <motion.span
          layoutId="nav-glow"
          aria-hidden="true"
          className="absolute inset-x-0 inset-y-1 rounded-md bg-[radial-gradient(60%_75%_at_50%_100%,rgba(229,9,36,0.3),transparent_75%)]"
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
        />
      ) : null}
      <motion.span style={magnetic ? { x, y } : undefined} className="relative inline-flex items-center gap-1.5">
        {item.label}
        {emphasised ? (
          <>
            <span aria-hidden="true" data-testid="nav-emphasis" className="size-1.5 rounded-full bg-accent-2 shadow-[0_0_8px_rgba(255,37,61,0.95)]" />
            <span className="sr-only">(suggested for your profile)</span>
          </>
        ) : null}
      </motion.span>
      {/* hover underline */}
      <span aria-hidden="true" className="absolute inset-x-2 bottom-1.5 h-[2px] origin-left scale-x-0 rounded-full bg-white/35 transition-transform duration-300 ease-[var(--ease-cinema)] group-hover/nav:scale-x-100 xl:inset-x-3.5" />
      {active ? (
        <motion.span
          layoutId="nav-underline"
          aria-hidden="true"
          data-testid="nav-pill"
          className="absolute inset-x-2 bottom-1.5 h-[2px] rounded-full bg-accent shadow-[0_0_12px_rgba(229,9,36,0.9)] xl:inset-x-3.5"
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
        />
      ) : null}
    </Link>
  );
}

/** The chosen viewer profile, if it is still one of the published profiles. */
function useViewer() {
  const { gate } = useContent();
  const id = useViewerId();
  return gate.profiles.find((p) => p.id === id);
}

function ProfileSwitcher({ onOpen }: { onOpen?: () => void }) {
  const viewer = useViewer();
  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.();
        openGate();
      }}
      data-testid="change-profile"
      aria-label={viewer ? `Viewing as ${viewer.short}. Change profile` : "Choose a profile"}
      title="Change profile"
      className="group/p inline-flex h-11 items-center gap-2 rounded-md px-1.5 transition-colors hover:bg-white/[0.06]"
    >
      <span className="relative size-8 overflow-hidden rounded-[5px] ring-1 ring-white/15 transition-transform duration-300 group-hover/p:scale-105">
        {viewer ? (
          <ProfileAvatar profile={viewer} className="size-full" />
        ) : (
          <span className="flex size-full items-center justify-center bg-card text-muted">
            <UserRound className="size-4" aria-hidden="true" />
          </span>
        )}
      </span>
      <span className="hidden flex-col items-start text-left leading-tight 2xl:flex">
        <span className="text-[0.58rem] font-bold tracking-[0.16em] text-subtle uppercase">Profile</span>
        <span className="text-xs font-bold text-white">{viewer?.short ?? "Choose"}</span>
      </span>
      <ChevronDown className="hidden size-4 text-muted transition-transform duration-300 group-hover/p:translate-y-0.5 group-hover/p:text-white sm:block" aria-hidden="true" />
    </button>
  );
}

function ResumeButton({ href, fileName, label }: { href: string; fileName: string; label: string }) {
  const { onPointerDown, nodes } = useRipple();
  return (
    <a
      href={href}
      download={fileName}
      onPointerDown={onPointerDown}
      data-testid="nav-resume"
      className="shimmer relative hidden h-10 items-center justify-center gap-2 overflow-hidden rounded-md bg-accent px-4 text-[0.8rem] font-extrabold tracking-[0.08em] text-white uppercase shadow-[0_8px_26px_-10px_rgba(229,9,36,0.9)] transition-[transform,background-color] duration-300 hover:-translate-y-0.5 hover:bg-accent-2 active:scale-95 sm:inline-flex"
    >
      <Download className="size-4" aria-hidden="true" />
      {label}
      {nodes}
    </a>
  );
}

/**
 * Cinematic navigation, fixed to the top and always visible (it never hides while scrolling): transparent
 * over the hero, a dark glass bar once scrolling starts. Red active underline (scroll-spy), red dot on the
 * section suggested for the chosen profile, profile switcher, search (Ctrl/⌘ K), resume, mobile drawer + tab bar.
 */
export function MainNavigation() {
  const { nav, resume, social, profile, gate } = useContent();
  const navItems = nav.items;
  const sectionIds = useMemo(() => navItems.filter((i) => isSectionLink(i)).map((i) => i.id), [navItems]);
  const showResume = nav.showResumeButton && resume.visible && Boolean(resume.url);
  const pathname = usePathname();
  const isHome = pathname === "/";
  const modKey = useModKey();
  const gateOpen = useGateOpen();
  const openingVisible = useOpeningVisible();
  const viewer = useViewer();
  const fine = useFinePointer();
  const reduce = usePrefersReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const active = useScrollSpy<string>(sectionIds, "home", isHome);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });

  useEffect(() => {
    let ticking = false;
    const update = () => {
      setScrolled(window.scrollY > 24 || !isHome);
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  // Ctrl/Cmd + K toggles the command palette (not while the opening or the profile screen is up).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (nav.showSearch && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        const d = document.documentElement;
        if (d.hasAttribute("data-gate") || d.hasAttribute("data-opening")) return;
        e.preventDefault();
        setOpen(false);
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nav.showSearch]);

  const closeMenu = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) menuButtonRef.current?.focus();
  }, []);

  // Drawer: scroll lock, Esc, focus trap (header controls + drawer), page made inert, close at desktop width.
  useEffect(() => {
    if (!open) return;
    lockScroll();
    const outside = ["main", "site-footer", "mobile-tabbar-root"].map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    outside.forEach((el) => el.setAttribute("inert", ""));

    const focusables = () =>
      [navRef.current, drawerRef.current]
        .flatMap((root) => [...(root?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [])])
        .filter((el) => el.getClientRects().length > 0);
    const first = drawerRef.current?.querySelector<HTMLElement>("a[href]");
    const t = window.setTimeout(() => first?.focus(), 50);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return closeMenu();
      if (e.key !== "Tab") return;
      const list = focusables();
      if (!list.length) return;
      e.preventDefault();
      const i = list.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? list.length - 1 : i - 1) : (i + 1) % list.length;
      list[next].focus();
    };
    window.addEventListener("keydown", onKey);
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => {
      window.clearTimeout(t);
      unlockScroll();
      outside.forEach((el) => el.removeAttribute("inert"));
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onChange);
    };
  }, [open, closeMenu]);

  // The opening / profile screen cover everything: close the drawer / palette when either appears.
  useEffect(() => {
    if (!gateOpen && !openingVisible) return;
    const t = window.setTimeout(() => {
      setOpen(false);
      setPaletteOpen(false);
    }, 0);
    return () => window.clearTimeout(t);
  }, [gateOpen, openingVisible]);

  const solid = scrolled || !isHome;
  const current = isHome ? active : null;
  const sectionLink = useSectionLink();
  const drawerLink = useSectionLink(() => closeMenu(false));

  return (
    <>
      <header
        id="site-header"
        data-hidden="false"
        data-solid={solid ? "true" : "false"}
        data-testid="site-header"
        className="fixed top-0 right-0 left-0 z-50"
      >
        {/* dark glass: light over the hero, deeper once scrolling starts (two layers cross-fade, opacity only) */}
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 bg-gradient-to-b from-black/60 to-black/25 backdrop-blur-md backdrop-saturate-125 transition-opacity duration-500",
            solid ? "opacity-0" : "opacity-100",
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 bg-ink/[0.82] shadow-[0_12px_40px_-18px_rgba(0,0,0,0.9)] backdrop-blur-xl backdrop-saturate-150 transition-opacity duration-500",
            solid ? "opacity-100" : "opacity-0",
          )}
        />
        {/* the red hairline under the bar */}
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />

        <nav ref={navRef} aria-label="Primary" className="gutter relative flex h-16 items-center gap-3 lg:h-[4.25rem] lg:gap-6">
          <Logo className="shrink-0" />

          <ul className="hidden items-center lg:flex">
            {navItems.map((item) => (
              <li key={item.key}>
                <NavLink item={item} active={current === item.id} emphasised={viewer?.focus === item.id} magnetic={fine && !reduce} onClick={sectionLink(item.id, item.href)} />
              </li>
            ))}
          </ul>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {nav.showSearch ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setPaletteOpen(true);
              }}
              aria-label={`Search sections and projects (${modKey}+K)`}
              aria-haspopup="dialog"
              data-testid="search-button"
              className="group/s inline-flex size-11 items-center justify-center rounded-md text-white transition-colors hover:bg-white/[0.06]"
            >
              <Search className="size-[19px] transition-transform duration-300 group-hover/s:scale-110" aria-hidden="true" />
            </button>
            ) : null}
            {nav.showProfileSwitcher && gate.profiles.length ? <ProfileSwitcher /> : null}
            {showResume ? <ResumeButton href={resume.url as string} fileName={resume.fileName} label={nav.resumeButtonLabel} /> : null}
            {/* hamburger ↔ X */}
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => (open ? closeMenu() : setOpen(true))}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              data-testid="menu-button"
              className="relative inline-flex size-11 items-center justify-center rounded-md text-white transition hover:bg-white/10 active:scale-95 lg:hidden"
            >
              <span aria-hidden="true" className="relative block h-3.5 w-5">
                <motion.span className="absolute top-0 left-0 h-[2px] w-5 rounded-full bg-white" animate={open ? { y: 6, rotate: 45 } : { y: 0, rotate: 0 }} />
                <motion.span className="absolute top-[6px] left-0 h-[2px] w-5 rounded-full bg-white" animate={open ? { opacity: 0, scaleX: 0.3 } : { opacity: 1, scaleX: 1 }} />
                <motion.span className="absolute top-[12px] left-0 h-[2px] w-5 rounded-full bg-white" animate={open ? { y: -6, rotate: -45 } : { y: 0, rotate: 0 }} />
              </span>
            </button>
          </div>
        </nav>

        {/* reading progress */}
        <motion.span
          aria-hidden="true"
          data-testid="scroll-progress"
          style={{ scaleX: progress }}
          className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-wine via-accent to-accent-2"
        />
      </header>

      {/* The menu slides in from the right over a dimmed page. It sits under the header (z-40), so the
          hamburger stays on top as the close button. Phones: full width; tablets: a 26rem panel. */}
      <AnimatePresence>
        {open ? (
          <motion.div
            key="menu-backdrop"
            aria-hidden="true"
            data-testid="menu-backdrop"
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[3px] lg:hidden"
            onClick={() => closeMenu()}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.15 : 0.4 }}
          />
        ) : null}
        {open ? (
          <motion.div
            key="menu-panel"
            ref={drawerRef}
            id="mobile-menu"
            role="dialog"
            aria-label="Site menu"
            data-testid="mobile-drawer"
            data-lenis-prevent
            className="fixed inset-y-0 right-0 z-40 flex w-full flex-col overflow-y-auto bg-ink/95 shadow-[-30px_0_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:w-[26rem] sm:border-l sm:border-white/[0.07] lg:hidden"
            style={{ paddingTop: "calc(env(safe-area-inset-top) + 5rem)", paddingBottom: "calc(env(safe-area-inset-bottom) + 1.5rem)" }}
            initial={reduce ? { opacity: 0 } : { x: "100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={reduce ? { duration: 0.2 } : { duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
          >
            {/* a red edge of light along the panel's leading side */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-px bg-gradient-to-b from-transparent via-accent/70 to-transparent" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_45%_at_100%_0%,rgba(87,11,21,0.55),transparent_70%)]" />
            <motion.ul
              className="gutter relative flex flex-col"
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.06 } } }}
            >
              {navItems.map((item, i) => {
                const isActive = current === item.id;
                return (
                  <motion.li
                    key={item.key}
                    variants={{ hidden: { opacity: 0, x: 28 }, show: { opacity: 1, x: 0 } }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Link
                      href={isSectionLink(item) ? `/#${item.id}` : item.href}
                      onClick={drawerLink(item.id, item.href)}
                      {...(/^https?:/i.test(item.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      aria-current={isActive ? "true" : undefined}
                      className={cn(
                        "font-sans font-semibold flex min-h-14 items-center gap-4 border-b border-white/[0.06] text-[2.1rem] leading-none tracking-[0.06em] transition-colors",
                        isActive ? "text-white" : "text-muted hover:text-white",
                      )}
                    >
                      <span className="w-7 font-sans text-xs font-bold tracking-normal text-subtle tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                      {item.label}
                      {viewer?.focus === item.id ? <span className="size-1.5 rounded-full bg-accent-2" aria-hidden="true" /> : null}
                      {isActive ? <span className="ml-auto h-[3px] w-8 rounded-full bg-accent" aria-hidden="true" /> : null}
                    </Link>
                  </motion.li>
                );
              })}
            </motion.ul>

            <motion.div
              className="gutter relative mt-auto flex flex-col gap-3 pt-10"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.4 }}
            >
              {resume.visible && resume.url ? (
                <a href={resume.url} download={resume.fileName} className="inline-flex h-13 items-center justify-center gap-2 rounded-md bg-accent px-6 text-base font-extrabold tracking-[0.06em] text-white uppercase">
                  <Download className="size-5" aria-hidden="true" />
                  {resume.label}
                </a>
              ) : null}
              {nav.showProfileSwitcher && gate.profiles.length ? (
              <button
                type="button"
                onClick={() => {
                  closeMenu(false);
                  openGate();
                }}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-white/[0.07] px-6 text-sm font-bold text-white ring-1 ring-white/12 ring-inset"
              >
                <UserRound className="size-4" aria-hidden="true" />
                Change profile{viewer ? ` · ${viewer.short}` : ""}
              </button>
              ) : null}
              <div className="mt-2 flex items-center justify-center gap-3" role="group" aria-label="Social links">
                {social.map((link) => (
                  <a key={link.id} href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} (opens in a new tab)`} className="inline-flex size-12 items-center justify-center rounded-full bg-white/[0.07] text-white ring-1 ring-white/10 ring-inset">
                    <SocialIcon link={link} size={20} />
                  </a>
                ))}
                {profile.email ? (
                  <a href={`mailto:${profile.email}`} aria-label={`Email ${profile.shortName}`} className="inline-flex size-12 items-center justify-center rounded-full bg-white/[0.07] text-white ring-1 ring-white/10 ring-inset">
                    <Mail className="size-5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div id="mobile-tabbar-root">
        <MobileTabBar items={navItems} active={current} focus={viewer?.focus ?? null} onNavigate={sectionLink} />
      </div>

      {nav.showSearch ? <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} /> : null}
    </>
  );
}
