import { useId, type CSSProperties } from "react";
import { SlotImage } from "@/components/ui/SlotImage";
import { profileTheme } from "@/data/theme";
import type { ViewerProfileContent } from "@/lib/content/types";
import { cn } from "@/lib/utils";

/*
 * Artwork for the four viewer profiles, each in its own colour identity:
 *   SABARI     Sabarishwaran's own photograph (public/images/sabari-portrait.jpg) with a crimson grade
 *   RECRUITER  platinum résumé sheet + verified badge on graphite pinstripe
 *   PROJECTS   browser window with code + phone app screen, electric blue on deep navy
 *   CREATIVE   violet planet, orbits and sparks on deep purple
 * The drawings are original and abstract (no people). Composed on a 120 × 150 canvas, focal content in the
 * middle so square thumbnails, 4:5 and 3:4 cards all crop well. Hover motion is CSS (transform only),
 * keyed to the parent button's `group` class.
 * `animated` (the profile screen only) adds small looping details, styled in globals.css (.pf-card .pfa-*):
 *   RECRUITER  a scan passes down the résumé, its lines are "typed", then the verified tick draws and pings
 *   PROJECTS   code lines type with a blinking caret, the phone screen shimmers, its dots cycle, data travels
 *   CREATIVE   two moons travel the orbits, the planet's light breathes, stars twinkle, motes drift up
 * Without it (the navbar avatar) the artwork is exactly the static drawing.
 */

const fx = "[transform-box:fill-box] [transform-origin:center] transition-transform duration-700 ease-[var(--ease-cinema)]";

interface ProfileAvatarProps {
  /** the profile card's content: its own image slot ("profile:<key>") if one is set, else its built-in artwork */
  profile: Pick<ViewerProfileContent, "id" | "name" | "artwork" | "image" | "theme">;
  className?: string;
  /** "card": profile screen; "mini": the 32 px navbar avatar (the photo is zoomed onto the face). */
  variant?: "card" | "mini";
  /** looping details for the profile screen (off everywhere else) */
  animated?: boolean;
}

export function ProfileAvatar({ profile, className, variant = "card", animated = false }: ProfileAvatarProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const g = (name: string) => `${name}-${uid}`;
  const id = profile.artwork;

  if (profile.image?.image) {
    return (
      <span className={cn("relative block overflow-hidden bg-burgundy", className)} data-testid="profile-photo">
        {/* same quality and sizes as the hero, so when both locations use the same file it comes straight from the browser cache */}
        <SlotImage
          slot={profile.image}
          alt=""
          fill
          quality={90}
          sizes="(min-width: 1024px) 54vw, 640px"
          placeholder="blur"
          className={cn(
            "object-cover [filter:saturate(0.8)_contrast(1.06)_brightness(0.92)]",
            variant === "mini" ? "scale-[1.9]" : "transition-transform duration-700 ease-[var(--ease-cinema)] group-hover:scale-[1.07]",
          )}
          style={{ transformOrigin: variant === "mini" ? "47% 30%" : "50% 30%" }}
        />
        {/* crimson grade: light from the top right, deep red floor */}
        <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(80%_60%_at_85%_8%,rgba(var(--brand-rgb),0.32),transparent_70%)] mix-blend-screen" />
        <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(var(--brand-rgb),0.139)_100%)]" />
      </span>
    );
  }

  if (id !== "recruiter" && id !== "projects" && id !== "creative") {
    const { accent2, tint } = profileTheme(profile.theme);
    // a profile without a picture or built-in artwork: its initial on its own colours
    return (
      <span
        aria-hidden="true"
        className={cn("relative flex items-center justify-center overflow-hidden", className)}
        style={{ background: `radial-gradient(90% 70% at 30% 15%, ${accent2}55, transparent 70%), linear-gradient(160deg, ${tint}, #050505)` }}
      >
        <span className="font-display text-[clamp(1rem,40%,6rem)] leading-none text-white">{profile.name.slice(0, 1)}</span>
      </span>
    );
  }

  return (
    <svg viewBox="0 0 120 150" className={cn("block", className)} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={g("hl")} cx="0.25" cy="0.12" r="0.9">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.03" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {id === "recruiter" ? (
          <>
            <linearGradient id={g("bg")} x1="0" y1="0" x2="0.6" y2="1">
              <stop offset="0" stopColor="#3C4047" />
              <stop offset="0.5" stopColor="#1E2125" />
              <stop offset="1" stopColor="#0B0C0E" />
            </linearGradient>
            <radialGradient id={g("light")} cx="0.5" cy="0.1" r="0.75">
              <stop offset="0" stopColor="#F2F4F7" stopOpacity="0.4" />
              <stop offset="1" stopColor="#F2F4F7" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={g("sheet")} x1="0" y1="0" x2="0.3" y2="1">
              <stop offset="0" stopColor="#FAFBFC" />
              <stop offset="1" stopColor="#CDD2D9" />
            </linearGradient>
            {animated ? (
              <>
                <linearGradient id={g("scan")} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#9FB4D6" stopOpacity="0" />
                  <stop offset="0.7" stopColor="#9FB4D6" stopOpacity="0.45" />
                  <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.9" />
                </linearGradient>
                <clipPath id={g("sheetclip")}>
                  <rect x="30" y="32" width="58" height="78" rx="6" />
                </clipPath>
              </>
            ) : null}
          </>
        ) : null}
        {id === "projects" ? (
          <>
            <linearGradient id={g("bg")} x1="0" y1="0" x2="0.7" y2="1">
              <stop offset="0" stopColor="#16295A" />
              <stop offset="0.5" stopColor="#0A1733" />
              <stop offset="1" stopColor="#030817" />
            </linearGradient>
            <radialGradient id={g("light")} cx="0.8" cy="0.82" r="0.7">
              <stop offset="0" stopColor="#2E7CFF" stopOpacity="0.65" />
              <stop offset="1" stopColor="#2E7CFF" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={g("screen")} x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0" stopColor="#5CC8FF" />
              <stop offset="0.45" stopColor="#2E7CFF" />
              <stop offset="1" stopColor="#0B2A6B" />
            </linearGradient>
            {animated ? (
              <>
                <linearGradient id={g("shine")} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#fff" stopOpacity="0.32" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
                <clipPath id={g("screenclip")}>
                  <rect x="71.5" y="64" width="31" height="58" rx="3.5" />
                </clipPath>
              </>
            ) : null}
          </>
        ) : null}
        {id === "creative" ? (
          <>
            <linearGradient id={g("bg")} x1="0" y1="0" x2="0.8" y2="1">
              <stop offset="0" stopColor="#34176B" />
              <stop offset="0.5" stopColor="#1E0B3D" />
              <stop offset="1" stopColor="#090414" />
            </linearGradient>
            <radialGradient id={g("light")} cx="0.55" cy="0.4" r="0.6">
              <stop offset="0" stopColor="#8B5CF6" stopOpacity="0.6" />
              <stop offset="1" stopColor="#8B5CF6" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={g("planet")} cx="0.34" cy="0.3" r="0.85">
              <stop offset="0" stopColor="#F3E8FF" />
              <stop offset="0.35" stopColor="#C084FC" />
              <stop offset="0.72" stopColor="#8B5CF6" />
              <stop offset="1" stopColor="#2E1A78" />
            </radialGradient>
            <linearGradient id={g("wave")} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#8B5CF6" stopOpacity="0.2" />
              <stop offset="0.5" stopColor="#C084FC" />
              <stop offset="1" stopColor="#8B5CF6" stopOpacity="0.3" />
            </linearGradient>
          </>
        ) : null}
      </defs>

      <rect width="120" height="150" fill={`url(#${g("bg")})`} />
      <rect width="120" height="150" fill={`url(#${g("light")})`} />

      {id === "recruiter" ? (
        <>
          {/* charcoal pinstripe */}
          <path d="M-20 60L60 -20M-20 100L100 -20M-20 140L140 -20M0 160L140 20M40 160L140 60M80 160L140 100" stroke="#fff" strokeOpacity="0.045" />
          <g className={cn(fx, "rotate-[7deg] group-hover:rotate-[10deg] group-hover:translate-x-1")}>
            <rect x="35" y="38" width="54" height="72" rx="5" fill="#8A919B" fillOpacity="0.4" />
          </g>
          <g className={cn(fx, "-rotate-[4deg] group-hover:rotate-0 group-hover:-translate-y-1.5")}>
            <rect x="30" y="32" width="58" height="78" rx="6" fill={`url(#${g("sheet")})`} />
            <path d="M30 38a6 6 0 0 1 6-6h46a6 6 0 0 1 6 6v8H30z" fill="#2B2F36" />
            <rect x="36" y="37" width="22" height="2.6" rx="1.3" fill="#C9CDD3" />
            <circle cx="43" cy="57" r="8" fill="#5E6570" />
            <circle cx="43" cy="54.6" r="3" fill="#E4E7EB" />
            <path d="M37.6 62.4a5.4 4.6 0 0 1 10.8 0" fill="#E4E7EB" />
            <rect x="56" y="51.5" width="25" height="3.6" rx="1.8" fill="#3E444D" />
            <rect x="56" y="58.5" width="17" height="3" rx="1.5" fill="#99A0AA" />
            <rect x="37" y="74" width="44" height="3" rx="1.5" fill="#B4BAC3" />
            <rect x="37" y="81" width="36" height="3" rx="1.5" fill="#B4BAC3" />
            <rect x="37" y="88" width="40" height="3" rx="1.5" fill="#B4BAC3" />
            <rect x="37" y="95" width="24" height="3" rx="1.5" fill="#B4BAC3" />
            {animated ? (
              <>
                {/* the lines are "typed" one after another */}
                <rect className="pfa-type" style={{ "--d": "0s" } as CSSProperties} x="37" y="74" width="44" height="3" rx="1.5" fill="#5E6570" />
                <rect className="pfa-type" style={{ "--d": "0.35s" } as CSSProperties} x="37" y="81" width="36" height="3" rx="1.5" fill="#5E6570" />
                <rect className="pfa-type" style={{ "--d": "0.7s" } as CSSProperties} x="37" y="88" width="40" height="3" rx="1.5" fill="#5E6570" />
                <rect className="pfa-type" style={{ "--d": "1.05s" } as CSSProperties} x="37" y="95" width="24" height="3" rx="1.5" fill="#5E6570" />
                {/* a scan passes down the sheet */}
                <g clipPath={`url(#${g("sheetclip")})`}>
                  <rect className="pfa-scan" x="30" y="23" width="58" height="9" fill={`url(#${g("scan")})`} />
                </g>
              </>
            ) : null}
          </g>
          <g className={cn(fx, "group-hover:scale-[1.15]")}>
            {animated ? <circle className="pfa-ping" cx="87" cy="106" r="13" fill="none" stroke="#F2F4F7" strokeWidth="1.4" /> : null}
            <circle cx="87" cy="106" r="13" fill="#F2F4F7" stroke="#1C1E22" strokeWidth="3" />
            <path
              d="M81.2 106.3l4 4 7.6-7.8"
              fill="none"
              stroke="#1C1E22"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={animated ? "pfa-check" : undefined}
              pathLength={animated ? 1 : undefined}
            />
          </g>
          <rect x="18" y="130" width="84" height="1" fill="#C9CDD3" fillOpacity="0.4" />
        </>
      ) : null}

      {id === "projects" ? (
        <>
          <path d="M0 30H120M0 60H120M0 90H120M0 120H120M30 0V150M60 0V150M90 0V150" stroke="#fff" strokeOpacity="0.045" />
          {/* browser window: full-stack */}
          <g className={cn(fx, "group-hover:-translate-x-1.5 group-hover:-translate-y-1")}>
            <rect x="10" y="36" width="74" height="56" rx="5" fill="#111F40" stroke="#fff" strokeOpacity="0.16" />
            <path d="M10 41a5 5 0 0 1 5-5h64a5 5 0 0 1 5 5v5H10z" fill="#1A2C55" />
            <circle cx="16" cy="41" r="1.6" fill="#2E7CFF" />
            <circle cx="21" cy="41" r="1.6" fill="#5CC8FF" />
            <circle cx="26" cy="41" r="1.6" fill="#fff" fillOpacity="0.4" />
            <path d="M23 58l-6 6 6 6M41 58l6 6-6 6" fill="none" stroke="#2E7CFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M35 55.5l-6 17" stroke="#5CC8FF" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="53" y="57" width="23" height="2.6" rx="1.3" fill="#fff" fillOpacity="0.55" />
            <rect x="53" y="63" width="16" height="2.6" rx="1.3" fill="#fff" fillOpacity="0.28" />
            <rect x="53" y="69" width="20" height="2.6" rx="1.3" fill="#fff" fillOpacity="0.28" />
            <rect x="17" y="80" width="40" height="2.4" rx="1.2" fill="#fff" fillOpacity="0.16" />
            <rect x="17" y="85" width="28" height="2.4" rx="1.2" fill="#fff" fillOpacity="0.16" />
            {animated ? (
              <>
                <rect className="pfa-type" style={{ "--d": "0s" } as CSSProperties} x="53" y="57" width="23" height="2.6" rx="1.3" fill="#5CC8FF" />
                <rect className="pfa-type" style={{ "--d": "0.4s" } as CSSProperties} x="53" y="63" width="16" height="2.6" rx="1.3" fill="#5CC8FF" fillOpacity="0.75" />
                <rect className="pfa-type" style={{ "--d": "0.8s" } as CSSProperties} x="53" y="69" width="20" height="2.6" rx="1.3" fill="#5CC8FF" fillOpacity="0.75" />
                <rect className="pfa-caret" x="75" y="68.2" width="1.3" height="4.2" fill="#5CC8FF" />
              </>
            ) : null}
          </g>
          {/* phone: mobile apps */}
          <g className={cn(fx, "rotate-[3deg] group-hover:rotate-[7deg] group-hover:-translate-y-2")}>
            <rect x="68" y="58" width="38" height="70" rx="7" fill="#050B1A" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.2" />
            <rect x="71.5" y="64" width="31" height="58" rx="3.5" fill={`url(#${g("screen")})`} />
            <rect x="81" y="60.6" width="12" height="1.8" rx="0.9" fill="#fff" fillOpacity="0.45" />
            <rect x="75" y="69" width="17" height="3" rx="1.5" fill="#fff" fillOpacity="0.92" />
            <rect x="75" y="75" width="11" height="2.4" rx="1.2" fill="#fff" fillOpacity="0.55" />
            <rect x="75" y="82" width="24" height="20" rx="3" fill="#000" fillOpacity="0.28" />
            <path d="M84.5 87v10l8.4-5z" fill="#fff" />
            <circle cx="79" cy="115" r="1.5" fill="#fff" fillOpacity="0.85" />
            <circle cx="87" cy="115" r="1.5" fill="#fff" fillOpacity="0.4" />
            <circle cx="95" cy="115" r="1.5" fill="#fff" fillOpacity="0.4" />
            {animated ? (
              <>
                <g clipPath={`url(#${g("screenclip")})`}>
                  <rect className="pfa-shine" x="71.5" y="46" width="31" height="18" fill={`url(#${g("shine")})`} />
                </g>
                <path className="pfa-pulse" d="M84.5 87v10l8.4-5z" fill="#fff" />
                <circle className="pfa-dot" style={{ "--d": "0s" } as CSSProperties} cx="79" cy="115" r="1.5" fill="#fff" />
                <circle className="pfa-dot" style={{ "--d": "0.6s" } as CSSProperties} cx="87" cy="115" r="1.5" fill="#fff" />
                <circle className="pfa-dot" style={{ "--d": "1.2s" } as CSSProperties} cx="95" cy="115" r="1.5" fill="#fff" />
              </>
            ) : null}
          </g>
          <rect x="14" y="136" width="92" height="2.4" rx="1.2" fill="#fff" fillOpacity="0.14" />
          <rect x="14" y="136" width="54" height="2.4" rx="1.2" fill="#2E7CFF" className={cn(fx, "origin-left! group-hover:scale-x-[1.55]")} />
          {animated ? (
            <>
              {/* data travelling along the line, and a few bits drifting up */}
              <circle className="pfa-packet" cx="14" cy="137.2" r="1.7" fill="#9BDCFF" />
              <rect className="pfa-bit" style={{ "--d": "0s" } as CSSProperties} x="20" y="26" width="2.4" height="2.4" rx="0.5" fill="#5CC8FF" />
              <rect className="pfa-bit" style={{ "--d": "1.6s" } as CSSProperties} x="96" y="30" width="2" height="2" rx="0.5" fill="#2E7CFF" />
              <rect className="pfa-bit" style={{ "--d": "3.1s" } as CSSProperties} x="58" y="22" width="1.8" height="1.8" rx="0.5" fill="#9BDCFF" />
            </>
          ) : null}
        </>
      ) : null}

      {id === "creative" ? (
        <>
          {[
            [18, 22, 0.9, 0.7],
            [98, 18, 1.1, 0.55],
            [108, 78, 0.8, 0.5],
            [12, 96, 1, 0.45],
            [50, 16, 0.7, 0.5],
          ].map(([cx, cy, r, o], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill="#fff"
              fillOpacity={o}
              className={animated ? "pfa-twinkle" : undefined}
              style={animated ? ({ "--d": `${(i * 0.7).toFixed(1)}s` } as CSSProperties) : undefined}
            />
          ))}
          <g className={cn(fx, "group-hover:rotate-[16deg]")}>
            <ellipse cx="62" cy="66" rx="46" ry="14" fill="none" stroke="#C084FC" strokeOpacity="0.55" strokeWidth="1.2" transform="rotate(-22 62 66)" />
            <circle cx="104.6" cy="48.8" r="3" fill="#E9D5FF" />
            {animated ? (
              <g transform="rotate(-22 62 66)">
                <circle r="1.8" fill="#F5D0FE" className="pfa-moon">
                  <animateMotion dur="9s" repeatCount="indefinite" path="M108 66 A46 14 0 1 1 16 66 A46 14 0 1 1 108 66" />
                </circle>
              </g>
            ) : null}
          </g>
          <g className={cn(fx, "group-hover:-rotate-[14deg]")}>
            <ellipse cx="62" cy="66" rx="36" ry="9" fill="none" stroke="#8B5CF6" strokeOpacity="0.6" strokeWidth="1.1" transform="rotate(28 62 66)" />
            <circle cx="30.2" cy="49.1" r="2.2" fill="#C4B5FD" />
            {animated ? (
              <g transform="rotate(28 62 66)">
                <circle r="1.5" fill="#C4B5FD" className="pfa-moon">
                  <animateMotion dur="6.5s" repeatCount="indefinite" path="M26 66 A36 9 0 1 0 98 66 A36 9 0 1 0 26 66" />
                </circle>
              </g>
            ) : null}
          </g>
          <g className={cn(fx, "group-hover:scale-110")}>
            {animated ? <circle className="pfa-breathe" cx="62" cy="66" r="27" fill={`url(#${g("light")})`} /> : null}
            <circle cx="62" cy="66" r="17" fill={`url(#${g("planet")})`} />
          </g>
          <path d="M28 25l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff" className={cn(fx, "group-hover:rotate-45 group-hover:scale-125")} />
          <path d="M97 97l1.4 3.6 3.6 1.4-3.6 1.4L97 107l-1.4-3.6L92 102l3.6-1.4z" fill="#E9D5FF" className={cn(fx, "group-hover:-rotate-45 group-hover:scale-125")} />
          <path
            d="M-4 120 C 20 104 40 134 62 118 S 100 104 124 116"
            fill="none"
            stroke={`url(#${g("wave")})`}
            strokeWidth="3.4"
            strokeLinecap="round"
            className={cn(fx, "group-hover:-translate-y-1.5")}
          />
          <path d="M-4 131 C 22 119 42 143 66 129 S 104 119 124 127" fill="none" stroke="#C084FC" strokeOpacity="0.32" strokeWidth="2" strokeLinecap="round" className={cn(fx, "group-hover:translate-y-1")} />
          {animated ? (
            <>
              <circle className="pfa-bit" style={{ "--d": "0s" } as CSSProperties} cx="36" cy="104" r="0.9" fill="#E9D5FF" />
              <circle className="pfa-bit" style={{ "--d": "1.4s" } as CSSProperties} cx="84" cy="96" r="1.1" fill="#C084FC" />
              <circle className="pfa-bit" style={{ "--d": "2.6s" } as CSSProperties} cx="60" cy="108" r="0.8" fill="#F5D0FE" />
              <circle className="pfa-bit" style={{ "--d": "3.8s" } as CSSProperties} cx="100" cy="112" r="0.9" fill="#E9D5FF" />
            </>
          ) : null}
        </>
      ) : null}

      <rect width="120" height="150" fill={`url(#${g("hl")})`} />
    </svg>
  );
}
