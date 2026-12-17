"use client";

import Image from "next/image";
import Link from "next/link";
import type { MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { SmileCurve } from "./SmileCurve";
import { useContent } from "@/lib/content/context";
import { scrollToSection } from "@/lib/smooth-scroll";
import { cn } from "@/lib/utils";

/**
 * Original SABARI wordmark: condensed capitals in a red gradient on a straight baseline, with the
 * SABARI swoosh (an original tapered crescent) drawn underneath. Not derived from any streaming brand.
 *
 * With `deferred`, the entrance waits while the first-visit intro overlay is showing.
 * Reduced motion: the global rule collapses the animations, so it renders static.
 */
export function Wordmark({ className, deferred = true }: { className?: string; deferred?: boolean }) {
  const { nav } = useContent();
  if (nav.logo) {
    // an uploaded logo (admin → Navigation) replaces the drawn wordmark, at the wordmark's height
    return (
      <span className={cn("relative inline-flex h-[1em] items-center select-none", className)}>
        <Image src={nav.logo} alt={nav.logoText} height={nav.logo.height} width={nav.logo.width} sizes="240px" className="h-full w-auto" priority />
      </span>
    );
  }
  return (
    <span className={cn("relative inline-block pb-[0.16em] leading-[0.8] select-none", deferred && "wm-deferred", className)}>
      <span className="wm-letters font-display block pt-[0.06em] tracking-[0.045em]">{nav.logoText}</span>
      <SmileCurve
        variant="mark"
        className="absolute right-[0.06em] bottom-0 left-[0.02em] h-[0.24em] w-auto origin-left transition-transform duration-500 ease-[var(--ease-cinema)] group-hover:scale-x-[1.05]"
      />
    </span>
  );
}

const wordmarkSize = {
  nav: "text-[clamp(1.95rem,6vw,2.3rem)]",
  footer: "text-[2.6rem]",
  gate: "text-[clamp(2.1rem,6.5vw,2.75rem)]",
  /** Only used by the previous hero (CinematicHero.tsx); the cinematic hero shows no logo. */
  hero: "text-[clamp(2rem,6vw,2.6rem)]",
} as const;

/**
 * THE BRAND LOGO, the single source for the navbar, the profile screen and the footer: the red lowercase "sabari"
 * with its smile arrow (public/sabari-smile.svg). `className` only sets the size (font-size: the logo is 2.5em wide).
 * A logo uploaded in admin → Navigation, or another brand name there, shows as <Wordmark /> in all three places.
 */
export function BrandLogo({ className, deferred = true }: { className?: string; deferred?: boolean }) {
  const { nav } = useContent();
  if (nav.logo || nav.logoText.trim().toUpperCase() !== "SABARI") return <Wordmark className={className} deferred={deferred} />;
  return (
    <span className={cn("inline-flex", deferred && "wm-deferred", className)}>
      <Image
        src="/sabari-smile.svg"
        alt={nav.logoText.toLowerCase()}
        width={116}
        height={55}
        className="wm-letters h-auto w-[2.5em]"
        style={{ background: "none", filter: "none" }}
        priority
      />
    </span>
  );
}

/** The brand logo as a link to the top of the home page (navbar). */
export function Logo({ className, size = "nav" }: { className?: string; size?: keyof typeof wordmarkSize }) {
  const { nav } = useContent();
  const pathname = usePathname();
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (pathname !== "/") return;
    e.preventDefault();
    scrollToSection("home");
    history.replaceState(null, "", "/");
  };
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label={`${nav.logoText} — back to home`}
      className={cn("group inline-flex min-h-11 items-center", className)}
    >
      <BrandLogo className={wordmarkSize[size]} />
    </Link>
  );
}
