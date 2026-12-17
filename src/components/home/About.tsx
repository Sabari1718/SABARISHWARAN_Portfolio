import Image from "next/image";
import { MapPin } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { SmileCurve } from "@/components/ui/SmileCurve";
import { profile } from "@/data/profile";
import { resolveHeroPhoto } from "@/lib/hero-photo";
import { AboutTabs } from "./AboutTabs";

/** About, styled like a streaming title's "Details" page: profile card + tabbed panel. */
export function About() {
  const photo = resolveHeroPhoto();
  return (
    <section id="about" aria-labelledby="about-heading" className="relative py-24 sm:py-28">
      <div className="gutter">
        <SectionHeading id="about-heading" eyebrow="About" title="Hi, I’m Sabarishwaran." />

        <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          {/* Profile card */}
          <Reveal className="mx-auto w-full max-w-sm lg:sticky lg:top-24 lg:max-w-none">
            <figure data-testid="about-card" className="group relative overflow-hidden rounded-3xl bg-card ring-1 ring-white/[0.08]">
              <div className="relative aspect-[4/5] overflow-hidden bg-[radial-gradient(80%_60%_at_60%_30%,#123a6b_0%,#0b1322_55%,#070b14_100%)]">
                {!photo.isPlaceholder ? (
                  <Image
                    src={photo.src}
                    alt={`Portrait of ${profile.name}`}
                    fill
                    loading="lazy"
                    sizes="(max-width: 1024px) 384px, 40vw"
                    className="object-contain object-bottom transition-transform duration-[1200ms] ease-[var(--ease-cinema)] group-hover:scale-[1.03]"
                  />
                ) : (
                  /* No portrait supplied: an abstract monogram card instead of a generic silhouette. */
                  <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
                    <div className="absolute aspect-square w-[78%] rounded-full border border-white/[0.07]" />
                    <div className="absolute aspect-square w-[54%] rounded-full border border-white/[0.06]" />
                    <div className="absolute aspect-square w-[46%] rounded-full bg-accent/20 blur-3xl" />
                    <div className="relative -mt-[18%] flex flex-col items-center">
                      <span className="font-heading text-[clamp(4.5rem,11vw,7rem)] leading-none font-extrabold tracking-[-0.05em] text-white">S</span>
                      <SmileCurve variant="mark" draw={{ mode: "static" }} className="mt-1 h-5 w-24" />
                    </div>
                  </div>
                )}
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent" />
              </div>
              <figcaption className="absolute inset-x-0 bottom-0 p-6">
                {profile.openToWork ? (
                  <span className="inline-flex h-7 items-center gap-2 rounded-full bg-white px-3 text-[0.68rem] font-extrabold tracking-[0.12em] text-ink uppercase">
                    <span aria-hidden="true" className="pulse-dot relative size-1.5 rounded-full bg-emerald-500" />
                    Open to work
                  </span>
                ) : null}
                <p className="font-heading mt-3 text-2xl font-extrabold tracking-tight text-white">{profile.name}</p>
                <p className="text-sm font-semibold text-white/80">{profile.title}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                  <MapPin className="size-4" aria-hidden="true" />
                  {profile.location}
                </p>
              </figcaption>
            </figure>
          </Reveal>

          <Reveal delay={0.05}>
            <AboutTabs />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
