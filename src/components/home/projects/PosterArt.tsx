import type { ReactElement } from "react";
import Image from "next/image";
import { LandPlot } from "lucide-react";
import { emblemIcons } from "@/components/ui/ProjectArt";
import { isSafeColorValue } from "@/lib/content/project-config";
import type { ProjectView as Project } from "@/lib/content/types";
import { blurOf, cn } from "@/lib/utils";

/*
 * Portrait (2:3) key art for the SABARI ORIGINALS posters. Each poster is composed from the project's
 * own imagery (real app screens, logos, storefront photography) or — where none exists — an abstract
 * motif tied to what the project does. Nothing here is a fabricated screenshot.
 */

const zoom = "absolute inset-0 transition-transform duration-[1100ms] ease-[var(--ease-cinema)] group-hover:scale-[1.08]";

function Road() {
  return (
    <svg viewBox="0 0 200 300" preserveAspectRatio="none" className="absolute inset-0 size-full opacity-60" aria-hidden="true">
      <path d="M86 300 L98 120 M114 300 L102 120" stroke="#fff" strokeOpacity="0.16" strokeWidth="1.2" />
      <path d="M100 300 L100 120" stroke="#FFD34D" strokeOpacity="0.5" strokeWidth="2" strokeDasharray="10 12" />
      <path d="M0 300 L92 120 M200 300 L108 120" stroke="#E50924" strokeOpacity="0.35" strokeWidth="1" />
    </svg>
  );
}

function Radar() {
  return (
    <svg viewBox="0 0 200 300" className="absolute inset-0 size-full" aria-hidden="true">
      {[30, 58, 86, 114].map((r, i) => (
        <circle key={r} cx="100" cy="128" r={r} fill="none" stroke="#FF6B4A" strokeOpacity={0.36 - i * 0.07} />
      ))}
      <path d="M100 128 L196 76" stroke="#FF6B4A" strokeOpacity="0.5" strokeWidth="1.5" />
    </svg>
  );
}

function Dashboard() {
  return (
    <svg viewBox="0 0 200 300" className="absolute inset-0 size-full" aria-hidden="true">
      {Array.from({ length: 4 }).flatMap((_, row) =>
        Array.from({ length: 3 }).map((__, col) => (
          <rect
            key={`${row}-${col}`}
            x={22 + col * 56}
            y={34 + row * 46}
            width="44"
            height="34"
            rx="6"
            fill="#fff"
            fillOpacity={(row + col) % 3 === 0 ? 0.09 : 0.04}
            stroke="#E0325F"
            strokeOpacity={(row + col) % 4 === 0 ? 0.45 : 0.12}
          />
        )),
      )}
    </svg>
  );
}

function Contours() {
  return (
    <svg viewBox="0 0 200 300" className="absolute inset-0 size-full" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path
          key={i}
          d={`M-10 ${70 + i * 30} C 40 ${50 + i * 30}, 70 ${100 + i * 28}, 120 ${78 + i * 30} S 190 ${60 + i * 32}, 215 ${84 + i * 30}`}
          fill="none"
          stroke="#E0B04A"
          strokeOpacity={0.32 - i * 0.04}
        />
      ))}
      <rect x="62" y="96" width="76" height="58" fill="none" stroke="#E0B04A" strokeOpacity="0.55" strokeDasharray="4 5" />
    </svg>
  );
}

function Route() {
  return (
    <svg viewBox="0 0 200 300" className="absolute inset-0 size-full" aria-hidden="true">
      <path d="M24 250 C 40 190, 150 210, 150 150 S 60 110, 90 40" fill="none" stroke="#FF4D6D" strokeOpacity="0.55" strokeWidth="2.5" strokeDasharray="1 7" strokeLinecap="round" />
      {[
        [24, 250],
        [118, 196],
        [146, 142],
        [76, 98],
        [90, 40],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 2 ? 5 : 3.5} fill={i === 2 ? "#FF4D6D" : "#fff"} fillOpacity={i === 2 ? 1 : 0.7} />
      ))}
    </svg>
  );
}

const motifs: Record<string, () => ReactElement> = {
  roadbuddy: Road,
  "roadbuddy-partner": Radar,
  "sva-business-user": Dashboard,
  "buy-land-india": Contours,
  easygo: Route,
};

export function PosterArt({ project, sizes = "(max-width: 640px) 46vw, 260px" }: { project: Project; sizes?: string }) {
  const { art, theme } = project;
  const Motif = motifs[project.slug];
  const look = project.appearance;
  const solid = look?.backgroundColor && isSafeColorValue(look.backgroundColor) ? look.backgroundColor : "";
  const background =
    look && !look.gradientEnabled
      ? solid || theme.from
      : `radial-gradient(120% 65% at 50% 0%, ${theme.accent}38, transparent 62%), radial-gradient(110% 55% at 50% 108%, rgba(229,9,36,0.38), transparent 68%), linear-gradient(180deg, ${solid || theme.from} 0%, ${theme.to || "#0b0b0d"} 72%)`;
  const EmblemIcon = art.kind === "emblem" && art.icon ? emblemIcons[art.icon] : LandPlot;
  const overlay = look?.overlayOpacity;

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background }}>
      <div className={zoom}>
        {art.kind === "cover" ? (
          <>
            <Image src={art.image} alt="" fill sizes={sizes} placeholder={blurOf(art.image)} className="object-cover" style={art.position ? { objectPosition: art.position } : undefined} />
            {/* red-black grade so the photograph sits inside the palette */}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(49,7,13,0.15),rgba(87,11,21,0.35)_55%,rgba(5,5,5,0.9))] mix-blend-multiply" />
          </>
        ) : null}

        {Motif ? <Motif /> : null}

        {art.kind === "device" ? (
          <>
            <div className="absolute top-[14%] left-1/2 h-[60%] w-[60%] -translate-x-1/2 rounded-full blur-3xl" style={{ background: theme.accent, opacity: 0.32 }} />
            <div
              className={cn(
                "absolute top-[11%] left-1/2 h-[66%] -translate-x-1/2 overflow-hidden rounded-[1rem] bg-black shadow-[0_30px_60px_-15px_rgba(0,0,0,0.9)] ring-1 ring-white/15",
                project.slug === "roadbuddy-partner" ? "rotate-[5deg]" : "-rotate-[5deg]",
              )}
              style={{ aspectRatio: `${art.image.width} / ${art.image.height}` }}
            >
              <Image src={art.image} alt="" fill sizes="(max-width: 640px) 30vw, 170px" placeholder={blurOf(art.image)} className="scale-[1.04] object-cover object-top" />
            </div>
            {art.logo ? (
              <div className="absolute top-[6%] right-[8%] aspect-square w-[20%] overflow-hidden rounded-full shadow-lg ring-2 ring-white/25">
                <Image src={art.logo} alt="" fill sizes="64px" className="scale-[1.12] object-cover" />
              </div>
            ) : null}
          </>
        ) : null}

        {art.kind === "emblem" ? (
          <div className="absolute inset-x-0 top-[16%] flex justify-center">
            <div
              className="relative flex aspect-square w-[46%] items-center justify-center overflow-hidden rounded-[24%] ring-1 ring-white/25"
              style={{ background: `linear-gradient(145deg, ${theme.accent}, ${theme.from})`, boxShadow: `0 28px 60px -18px ${theme.accent}aa` }}
            >
              {art.logo ? (
                <Image src={art.logo} alt="" fill sizes="120px" placeholder={blurOf(art.logo)} className="object-cover" />
              ) : (
                <EmblemIcon className="size-[52%] text-white drop-shadow-lg" strokeWidth={1.6} aria-hidden="true" />
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* poster grade + title legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,5,5,0.35)_0%,transparent_22%,transparent_45%,rgba(5,5,5,0.92)_80%,#050505_100%)]"
        style={typeof overlay === "number" ? { opacity: Math.min(1, overlay / 70) } : undefined}
      />
      {typeof overlay === "number" && overlay > 70 ? <div aria-hidden="true" className="absolute inset-0 bg-black" style={{ opacity: (overlay - 70) / 100 }} /> : null}
    </div>
  );
}
