import Image from "next/image";
import { BriefcaseBusiness, Bus, Code2, Cpu, Globe, LandPlot, ShoppingCart, Smartphone, type LucideIcon } from "lucide-react";
import type { ProjectIcon } from "@/lib/content/project-config";
import type { ProjectView as Project } from "@/lib/content/types";
import { blurOf, cn } from "@/lib/utils";

export const emblemIcons: Record<ProjectIcon, LucideIcon> = {
  briefcase: BriefcaseBusiness,
  land: LandPlot,
  bus: Bus,
  cart: ShoppingCart,
  smartphone: Smartphone,
  globe: Globe,
  code: Code2,
  cpu: Cpu,
};

interface ProjectArtProps {
  project: Project;
  /** card = carousel poster, hero = detail-page key art (right-hand visual). */
  variant?: "card" | "hero";
  sizes?: string;
  priority?: boolean;
  className?: string;
}

/**
 * Original key-art for a project, composed from the project's own imagery
 * (logo, app visuals, storefront art) on top of its brand gradient.
 * Fills its positioned parent.
 */
export function ProjectArt({ project, variant = "card", sizes, priority, className }: ProjectArtProps) {
  const { art, theme } = project;
  const isHero = variant === "hero";

  return (
    <div
      className={cn("absolute inset-0 overflow-hidden", className)}
      style={{
        background: `radial-gradient(120% 90% at 85% 15%, ${theme.accent}40 0%, transparent 55%), linear-gradient(135deg, ${theme.from} 0%, ${theme.to} 85%)`,
      }}
    >
      {/* fine grid texture */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)",
          backgroundSize: isHero ? "56px 56px" : "28px 28px",
          maskImage: "radial-gradient(ellipse at 75% 40%, black 10%, transparent 70%)",
          WebkitMaskImage: "radial-gradient(ellipse at 75% 40%, black 10%, transparent 70%)",
        }}
      />

      {art.kind === "cover" ? (
        <Image
          src={art.image}
          alt={art.alt}
          fill
          sizes={sizes ?? "(max-width: 768px) 80vw, 420px"}
          loading={priority ? "eager" : undefined}
          placeholder={blurOf(art.image)}
          className="object-cover transition-transform duration-[900ms] ease-[var(--ease-cinema)] group-hover:scale-[1.06]"
          style={art.position ? { objectPosition: art.position } : undefined}
        />
      ) : null}

      {art.kind === "device" ? (
        <>
          <div
            aria-hidden="true"
            className="absolute rounded-full blur-3xl"
            style={{
              background: theme.accent,
              opacity: 0.35,
              width: "55%",
              height: "90%",
              right: isHero ? "8%" : "0%",
              top: "10%",
            }}
          />
          <div
            className={cn(
              "absolute overflow-hidden bg-black shadow-[0_30px_60px_-15px_rgba(0,0,0,0.8)] ring-1 ring-white/15 transition-transform duration-[900ms] ease-[var(--ease-cinema)]",
              isHero
                ? "top-[8%] right-[10%] h-[92%] rounded-[2rem] rotate-[-5deg]"
                : "top-[10%] right-[8%] h-[118%] rounded-[1.1rem] rotate-[-7deg] group-hover:-translate-y-[4%] group-hover:rotate-[-4deg]",
            )}
            style={{ aspectRatio: `${art.image.width} / ${art.image.height}` }}
          >
            <Image
              src={art.image}
              alt={art.alt}
              fill
              sizes={sizes ?? (isHero ? "(max-width: 768px) 50vw, 320px" : "(max-width: 768px) 40vw, 180px")}
              loading={priority ? "eager" : undefined}
              placeholder={blurOf(art.image)}
              className="scale-[1.04] object-cover object-top"
            />
          </div>
          {art.logo && !isHero ? (
            <div className="absolute top-[9%] left-[6%] aspect-square w-[22%] overflow-hidden rounded-full shadow-lg ring-2 ring-white/20">
              <Image src={art.logo} alt="" fill sizes="96px" className="scale-[1.12] object-cover" />
            </div>
          ) : null}
        </>
      ) : null}

      {art.kind === "emblem" ? <Emblem project={project} isHero={isHero} sizes={sizes} priority={priority} /> : null}

      {/* readability vignette for titles placed over the art */}
      {!isHero ? (
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-card/70 via-transparent to-transparent" />
      ) : null}
    </div>
  );
}

function Emblem({
  project,
  isHero,
  sizes,
  priority,
}: {
  project: Project;
  isHero: boolean;
  sizes?: string;
  priority?: boolean;
}) {
  const { art, theme } = project;
  if (art.kind !== "emblem") return null;
  const Icon = art.icon ? emblemIcons[art.icon] : null;

  return (
    <div
      className={cn(
        "absolute flex items-center justify-center transition-transform duration-[900ms] ease-[var(--ease-cinema)]",
        isHero ? "inset-0" : "inset-y-0 right-[6%] w-[52%] group-hover:scale-[1.06]",
      )}
    >
      {/* concentric rings */}
      <div aria-hidden="true" className="absolute aspect-square w-[92%] max-w-full rounded-full border border-white/10" />
      <div aria-hidden="true" className="absolute aspect-square w-[68%] rounded-full border border-white/10" />
      <div
        aria-hidden="true"
        className="absolute aspect-square w-[60%] rounded-full blur-2xl"
        style={{ background: theme.accent, opacity: 0.35 }}
      />
      {art.logo ? (
        <div
          className={cn(
            "relative aspect-square overflow-hidden shadow-[0_25px_50px_-12px_rgba(0,0,0,0.75)] ring-1 ring-white/20",
            isHero ? "w-[52%] rounded-[22%]" : "w-[62%] rounded-[22%]",
          )}
        >
          <Image
            src={art.logo}
            alt={`${project.title} app icon`}
            fill
            sizes={sizes ?? (isHero ? "320px" : "160px")}
            loading={priority ? "eager" : undefined}
            placeholder={blurOf(art.logo)}
            className="object-cover"
          />
        </div>
      ) : Icon ? (
        <div
          className={cn(
            "relative flex aspect-square items-center justify-center rounded-[28%] ring-1 ring-white/25",
            isHero ? "w-[42%]" : "w-[52%]",
          )}
          style={{
            background: `linear-gradient(145deg, ${theme.accent}, ${theme.from})`,
            boxShadow: `0 25px 60px -15px ${theme.accent}99`,
          }}
        >
          <Icon className="size-[52%] text-white drop-shadow-lg" strokeWidth={1.6} aria-hidden="true" />
        </div>
      ) : null}
    </div>
  );
}
