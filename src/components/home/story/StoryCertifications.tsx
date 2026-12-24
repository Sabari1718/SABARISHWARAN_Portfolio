import Image from "next/image";
import { Award, BadgeCheck, ExternalLink, Trophy } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import type { CertificationContent } from "@/lib/content/types";
import { blurOf } from "@/lib/utils";

const kindIcon = { certificate: BadgeCheck, award: Trophy, achievement: Award } as const;
const kindLabel = { certificate: "Certificate", award: "Award", achievement: "Achievement" } as const;

/**
 * "Certifications & Achievements" — the chapter appears in The Professional Story only once at least one entry
 * is published in the admin. Each card: image (if any), kind, title, issuer · date, description, verify link.
 */
export function StoryCertifications({ items, verifyLabel = "Verify credential" }: { items: CertificationContent[]; verifyLabel?: string }) {
  return (
    <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="story-certifications">
      {items.map((c, i) => {
        const kind = (c.kind in kindIcon ? c.kind : "certificate") as keyof typeof kindIcon;
        const Icon = kindIcon[kind];
        return (
          <li key={c.id}>
            <Reveal delay={Math.min(i * 0.05, 0.3)} className="h-full">
              <article className="group relative flex h-full flex-col overflow-hidden rounded-xl bg-card/75 ring-1 ring-white/[0.07] backdrop-blur-sm transition-[transform,box-shadow] duration-300 ring-inset hover:-translate-y-1 hover:shadow-[0_22px_44px_-24px_rgba(var(--brand-rgb),0.6)]">
                {c.image ? (
                  <div className="relative aspect-[16/9] overflow-hidden bg-black/40">
                    <Image
                      src={c.image}
                      alt={c.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      placeholder={blurOf(c.image)}
                      className="object-cover transition-transform duration-700 ease-[var(--ease-cinema)] group-hover:scale-105"
                    />
                  </div>
                ) : null}
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <p className="inline-flex items-center gap-2 text-[0.68rem] font-extrabold tracking-[0.22em] text-accent-2 uppercase">
                    <Icon className="size-4" aria-hidden="true" />
                    {kindLabel[kind]}
                  </p>
                  <h4 className="font-display mt-2 text-[1.7rem] leading-[0.95] tracking-[0.02em] text-white uppercase">{c.title}</h4>
                  {c.issuer || c.date ? (
                    <p className="mt-1.5 text-sm font-semibold text-white/75">{[c.issuer, c.date].filter(Boolean).join(" · ")}</p>
                  ) : null}
                  {c.description ? <p className="mt-3 text-sm leading-relaxed text-muted">{c.description}</p> : null}
                  {c.verificationUrl ? (
                    <a
                      href={c.verificationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-bold text-white hover:underline"
                    >
                      {verifyLabel}
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  ) : null}
                </div>
              </article>
            </Reveal>
          </li>
        );
      })}
    </ul>
  );
}
