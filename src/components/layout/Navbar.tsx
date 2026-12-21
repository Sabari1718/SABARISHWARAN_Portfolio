"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { Download, Mail, Search } from "lucide-react";
import { CommandPalette } from "./CommandPalette";
import { MobileTabBar } from "./MobileTabBar";
import { navItems, tabBarIds, type NavItem, type SectionId } from "./nav-items";
import { Magnetic } from "@/components/home/hero/HeroBits";
import { Logo } from "@/components/ui/Logo";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/BrandIcons";
import { profile } from "@/data/profile";
import { useScrollSpy } from "@/lib/use-scroll-spy";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

/** The legacy navbar's tab bar shows the original section list. */
const legacyIcons: Record<SectionId, string> = { home: "Home", projects: "Clapperboard", skills: "Cpu", experience: "Briefcase", education: "GraduationCap", about: "User", "special-episode": "Star", contact: "Mail" };
const legacyTabItems = navItems.map((i) => ({
  id: i.id,
  key: i.id,
  label: i.label,
  href: i.id === "home" ? "/" : `/#${i.id}`,
  hint: i.hint,
  icon: legacyIcons[i.id],
  showInTabBar: tabBarIds.includes(i.id),
}));

const sectionIds = navItems.map((i) => i.id);
const morph = { type: "spring", stiffness: 260, damping: 32 } as const;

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

/** "⌘" on Apple platforms, "Ctrl" elsewhere (server/hydration: "Ctrl"). */
function useModKey() {
  return useSyncExternalStore(
    () => () => {},
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"),
    () => "Ctrl",
  );
}

function NavLink({ item, active, magnetic }: { item: NavItem; active: boolean; magnetic: boolean }) {
  const { onPointerDown, nodes } = useRipple();
  const Icon = item.icon;
  return (
    <Magnetic enabled={magnetic} strength={0.3}>
      <Link
        href={`/#${item.id}`}
        onPointerDown={onPointerDown}
        aria-current={active ? "true" : undefined}
        className={cn(
          "group/nav relative isolate flex h-10 items-center gap-1.5 rounded-full px-2.5 text-[0.84rem] font-semibold transition-[color,transform] duration-300 hover:-translate-y-0.5 xl:px-3.5 xl:text-[0.9rem]",
          active ? "text-white" : "text-muted hover:text-white",
        )}
      >
        {/* hover glow */}
        <span
          aria-hidden="true"
          className="absolute inset-0 -z-10 rounded-full bg-white/[0.05] opacity-0 shadow-[0_6px_24px_-8px_rgba(37,158,255,0.65)] transition-opacity duration-300 group-hover/nav:opacity-100"
        />
        {active ? (
          <motion.span
            layoutId="nav-pill"
            aria-hidden="true"
            data-testid="nav-pill"
            className="absolute inset-0 -z-10 rounded-full bg-accent/[0.14] shadow-[0_0_22px_-4px_rgba(37,158,255,0.6)] ring-1 ring-accent/40 ring-inset"
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          />
        ) : null}
        <Icon className={cn("size-[15px] shrink-0 transition-transform duration-300 ease-[var(--ease-cinema)]", item.iconHover)} aria-hidden="true" />
        {item.label}
        {nodes}
      </Link>
    </Magnetic>
  );
}

function ResumeButton() {
  const { onPointerDown, nodes } = useRipple();
  return (
    <span className="group/r relative hidden sm:inline-flex">
      {/* accent glow on hover */}
      <span aria-hidden="true" className="absolute -inset-1 rounded-full bg-name-accent/45 opacity-0 blur-md transition-opacity duration-300 group-hover/r:opacity-100" />
      <a
        href={profile.resume}
        download={profile.resumeFileName}
        onPointerDown={onPointerDown}
        className="shimmer relative inline-flex h-10 items-center justify-center gap-2 overflow-hidden rounded-full bg-white px-4 text-sm font-bold text-ink transition-transform duration-300 hover:-translate-y-0.5 active:scale-95"
      >
        <Download className="size-4" aria-hidden="true" />
        Resume
        {nodes}
      </a>
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const reduce = usePrefersReducedMotion();
  const fine = useFinePointer();
  const modKey = useModKey();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [open, setOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const active = useScrollSpy<SectionId>(sectionIds, "home", isHome);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });

  // Pill after scrolling; hide on scroll down, reveal on scroll up.
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (y < 120) setHidden(false);
      else if (y > lastY + 6) setHidden(true);
      else if (y < lastY - 6) setHidden(false);
      lastY = y;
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
  }, []);

  // Ctrl/Cmd + K toggles the command palette from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(false);
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const closeMenu = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) menuButtonRef.current?.focus();
  }, []);

  // Drawer: scroll lock, Esc, focus trap (header controls + drawer), page made inert, close at desktop width.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const outside = ["main", "site-footer", "mobile-tabbar-root"].map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    outside.forEach((el) => el.setAttribute("inert", ""));

    const focusables = () =>
      [navRef.current, drawerRef.current]
        .flatMap((root) => [...(root?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [])])
        .filter((el) => el.getClientRects().length > 0);
    const first = drawerRef.current?.querySelector<HTMLElement>("a[href]");
    window.setTimeout(() => first?.focus(), 50);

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
      document.body.style.overflow = previous;
      outside.forEach((el) => el.removeAttribute("inert"));
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onChange);
    };
  }, [open, closeMenu]);

  const pill = scrolled || !isHome;
  const isHidden = hidden && !open && !focusWithin && !paletteOpen;
  const current = isHome ? active : null;

  return (
    <>
      <motion.header
        layoutRoot
        data-hidden={isHidden ? "true" : "false"}
        // keep the bar visible only for keyboard focus (a mouse click on a link must not pin it)
        onFocus={(e) => setFocusWithin(e.target.matches(":focus-visible"))}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setFocusWithin(false)}
        className={cn(
          "pointer-events-none fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-[var(--ease-cinema)]",
          isHidden ? "-translate-y-[130%]" : "translate-y-0",
        )}
      >
        {/* Shell morphs (layout animation = transforms): full-width transparent bar → centred glass pill. */}
        <motion.div
          layout={!reduce}
          transition={morph}
          data-testid="nav-shell"
          data-state={pill ? "pill" : "bar"}
          style={{ borderRadius: pill ? 9999 : 0 }}
          className={cn(
            "pointer-events-auto relative mx-auto",
            pill ? "mt-3 w-[calc(100%-1.5rem)] max-w-[78rem] sm:mt-4 lg:w-[calc(100%-3rem)]" : "mt-0 w-full",
          )}
        >
          <motion.div
            aria-hidden="true"
            layout={!reduce}
            transition={morph}
            style={{ borderRadius: pill ? 9999 : 0 }}
            className="nav-glass absolute inset-0"
            initial={false}
            animate={{ opacity: pill ? 1 : 0 }}
          />
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ opacity: pill ? 0 : 1 }}
            className="absolute inset-x-0 top-0 h-[150%] bg-gradient-to-b from-ink/75 to-transparent"
          />

          <motion.nav
            ref={navRef}
            layout={reduce ? false : "position"}
            transition={morph}
            aria-label="Primary"
            className={cn("relative flex items-center gap-2 lg:gap-4", pill ? "h-14 pr-2 pl-4 sm:pl-5" : "gutter h-16 lg:h-[4.5rem]")}
          >
            <Logo className="shrink-0" />

            <ul className="isolate ml-2 hidden items-center lg:flex xl:ml-4">
              {navItems.map((item) => (
                <li key={item.id}>
                  <NavLink item={item} active={current === item.id} magnetic={fine && !reduce} />
                </li>
              ))}
            </ul>

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setPaletteOpen(true);
                }}
                aria-label={`Search sections and projects (${modKey}+K)`}
                aria-haspopup="dialog"
                data-testid="search-button"
                className="group/s inline-flex h-11 items-center gap-2 rounded-full px-3 text-muted ring-1 ring-white/10 transition-[color,background-color,transform] duration-300 ring-inset hover:-translate-y-0.5 hover:bg-white/[0.06] hover:text-white"
              >
                <Search className="size-[18px] transition-transform duration-300 group-hover/s:scale-110" aria-hidden="true" />
                <kbd className="hidden rounded-md bg-white/[0.07] px-1.5 py-0.5 font-sans text-[0.68rem] font-bold text-muted ring-1 ring-white/10 xl:inline">
                  {modKey} K
                </kbd>
              </button>
              <ResumeButton />
              {/* hamburger ↔ X */}
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => (open ? closeMenu() : setOpen(true))}
                aria-label={open ? "Close menu" : "Open menu"}
                aria-expanded={open}
                aria-controls="mobile-menu"
                data-testid="menu-button"
                className="relative inline-flex size-11 items-center justify-center rounded-full text-white ring-1 ring-white/15 transition ring-inset hover:bg-white/10 active:scale-95 lg:hidden"
              >
                <span aria-hidden="true" className="relative block h-3.5 w-5">
                  <motion.span className="absolute top-0 left-0 h-[2px] w-5 rounded-full bg-white" animate={open ? { y: 6, rotate: 45 } : { y: 0, rotate: 0 }} />
                  <motion.span className="absolute top-[6px] left-0 h-[2px] w-5 rounded-full bg-white" animate={open ? { opacity: 0, scaleX: 0.3 } : { opacity: 1, scaleX: 1 }} />
                  <motion.span className="absolute top-[12px] left-0 h-[2px] w-5 rounded-full bg-white" animate={open ? { y: -6, rotate: -45 } : { y: 0, rotate: 0 }} />
                </span>
              </button>
            </div>
          </motion.nav>

          {/* scroll progress, blue → accent */}
          <motion.span
            aria-hidden="true"
            data-testid="scroll-progress"
            style={{ scaleX: progress }}
            className={cn(
              "absolute bottom-0 h-[2px] origin-left rounded-full bg-gradient-to-r from-accent via-accent to-name-accent",
              pill ? "inset-x-8" : "inset-x-0",
            )}
          />
        </motion.div>
      </motion.header>

      {/* Drawer sits under the header (z-40), so the morphing hamburger stays on top as the close button. */}
      <AnimatePresence>
        {open ? (
          <motion.div
            ref={drawerRef}
            id="mobile-menu"
            role="dialog"
            aria-label="Site menu"
            data-testid="mobile-drawer"
            className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-ink/80 backdrop-blur-2xl backdrop-saturate-150 lg:hidden"
            style={{ paddingTop: "calc(env(safe-area-inset-top) + 5.5rem)", paddingBottom: "calc(env(safe-area-inset-bottom) + 1.5rem)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <motion.ul
              className="gutter flex flex-col gap-1"
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.06 } } }}
            >
              {navItems.map((item) => {
                const isActive = current === item.id;
                const Icon = item.icon;
                return (
                  <motion.li
                    key={item.id}
                    variants={{ hidden: { opacity: 0, x: 28 }, show: { opacity: 1, x: 0 } }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Link
                      href={`/#${item.id}`}
                      onClick={() => closeMenu(false)}
                      aria-current={isActive ? "true" : undefined}
                      className={cn(
                        "group/nav flex min-h-14 items-center gap-4 rounded-2xl px-3 text-2xl font-bold tracking-tight transition-colors",
                        isActive ? "bg-white/[0.07] text-white" : "text-muted hover:text-white",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-11 items-center justify-center rounded-xl ring-1 ring-inset",
                          isActive ? "bg-accent/15 text-accent ring-accent/40" : "bg-white/[0.04] ring-white/10",
                        )}
                      >
                        <Icon className={cn("size-5 transition-transform duration-300", item.iconHover)} aria-hidden="true" />
                      </span>
                      {item.label}
                      {isActive ? <span className="ml-auto size-2 rounded-full bg-accent shadow-[0_0_10px_rgba(37,158,255,0.9)]" aria-hidden="true" /> : null}
                    </Link>
                  </motion.li>
                );
              })}
            </motion.ul>

            <motion.div
              className="gutter mt-auto flex flex-col gap-4 pt-10"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.4 }}
            >
              <a href={profile.resume} download={profile.resumeFileName} className="inline-flex h-13 items-center justify-center gap-2 rounded-xl bg-white px-6 text-base font-bold text-ink">
                <Download className="size-5" aria-hidden="true" />
                Download Resume
              </a>
              <div className="flex items-center justify-center gap-3" role="group" aria-label="Social links">
                <a href={profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in a new tab)" className="inline-flex size-12 items-center justify-center rounded-full bg-white/[0.07] text-white ring-1 ring-white/10 ring-inset">
                  <GitHubIcon size={20} />
                </a>
                <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)" className="inline-flex size-12 items-center justify-center rounded-full bg-white/[0.07] text-white ring-1 ring-white/10 ring-inset">
                  <LinkedInIcon size={19} />
                </a>
                <a href={`mailto:${profile.email}`} aria-label="Email Sabarishwaran" className="inline-flex size-12 items-center justify-center rounded-full bg-white/[0.07] text-white ring-1 ring-white/10 ring-inset">
                  <Mail className="size-5" aria-hidden="true" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div id="mobile-tabbar-root">
        <MobileTabBar active={current} items={legacyTabItems} />
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
