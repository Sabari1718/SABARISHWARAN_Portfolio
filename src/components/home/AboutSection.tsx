import { Briefcase, GraduationCap, MapPin } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { CineTitle } from "@/components/ui/CineTitle";
import { Parallax } from "@/components/ui/Parallax";
import { SlotImage } from "@/components/ui/SlotImage";
import { SmileCurve } from "@/components/ui/SmileCurve";
import { getSiteContent } from "@/lib/content/server";
import { parseAboutProfileCard } from "@/lib/content/about-card";
import { parseHeadingSegments, serializeHeadingSegments } from "@/lib/content/text";
import type { SiteContent } from "@/lib/content/types";
import { cn } from "@/lib/utils";

/* Everything below comes from the published content (admin → About, Work Experience, Education, Profile Images → About). */

type Episode = { key: string; start: number; period: string; title: string; place: string; note: string; kind: "education" | "work"; current?: boolean };

// CMS dates are YYYY-MM or YYYY. Keep undated entries at the end.
function startMonth(value: string) {
  const match = /^(\d{4})(?:-(0?[1-9]|1[0-2]))?$/.exec(value.trim());
  return match ? Number(match[1]) * 12 + Number(match[2] ?? 1) : Number.MAX_SAFE_INTEGER;
}

function episodesOf({ education, experience }: Pick<SiteContent, "education" | "experience">): Episode[] {
  return [
    ...education.map<Episode>((e) => ({ key: e.id, start: startMonth(e.startDate), period: e.period, title: e.degree, place: e.institution, note: e.score, kind: "education" })),
    ...experience.map<Episode>((r) => ({
      key: r.id,
      start: startMonth(r.startDate),
      period: r.period,
      title: r.title,
      place: [r.company, r.type].filter(Boolean).join(" · "),
      note: r.highlights[0] ?? r.description,
      kind: "work",
      current: r.current,
    })),
  ].sort((a, b) => a.start - b.start);
}

/** Film-frame corner marks around the portrait. */
function Corners() {
  const c = "absolute size-5 border-accent-2/80";
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-3 z-10">
      <span className={cn(c, "top-0 left-0 border-t-2 border-l-2")} />
      <span className={cn(c, "top-0 right-0 border-t-2 border-r-2")} />
      <span className={cn(c, "bottom-0 left-0 border-b-2 border-l-2")} />
      <span className={cn(c, "right-0 bottom-0 border-r-2 border-b-2")} />
    </span>
  );
}

/**
 * ABOUT — "THE PILOT / ABOUT ME": the About portrait (its own image slot, independent of the hero and the
 * opening), the intro, the chapters and the journey told as an episode list.
 */
export async function AboutSection() {
  const content = await getSiteContent();
  const { about, profile } = content;
  const photo = content.images.about;
  const episodes = about.showStory ? episodesOf(content) : [];
  const initial = (profile.shortName || profile.name).charAt(0).toUpperCase();
  const card = parseAboutProfileCard(content.sections.about_profile_card?.description);
  return (
    <section id="about" aria-labelledby="about-heading" data-testid="about" className="relative isolate overflow-hidden py-10 sm:py-14">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(45%_50%_at_18%_35%,rgba(var(--brand-rgb),0.209),transparent_70%)]" />

      <div className="gutter grid items-start gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        {/* ---------- portrait ---------- */}
        <Reveal className="mx-auto w-full max-w-sm lg:sticky lg:top-24 lg:max-w-[24rem]">
          <figure data-testid="about-photo" className="group relative overflow-hidden rounded-xl bg-card shadow-[0_40px_80px_-40px_rgba(var(--brand-rgb),0.55)] ring-1 ring-white/10">
            <div className="relative aspect-[4/5] overflow-hidden">
              {photo?.image ? (
                <>
                  {/* drifts gently with the scroll (parallax) */}
                  <Parallax>
                    <SlotImage
                      slot={photo}
                      fill
                      quality={90}
                      placeholder="blur"
                      sizes="(min-width: 1024px) 54vw, 640px"
                      className="object-cover grayscale-[15%] transition-[transform,filter] duration-[900ms] ease-[var(--ease-cinema)] group-hover:scale-[1.04] group-hover:grayscale-0"
                    />
                  </Parallax>
                  {/* light red edge grade (keeps true skin tones on touch screens, where hover never lifts it) */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[radial-gradient(120%_85%_at_50%_30%,transparent_45%,rgba(var(--brand-rgb),0.209)_100%)] transition-opacity duration-700 group-hover:opacity-40"
                  />
                  <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(170deg,rgba(var(--brand-rgb),0.16),transparent_55%)] mix-blend-soft-light" />
                  {/* red rim light on the right edge */}
                  <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(270deg,rgba(var(--brand-rgb),0.38)_0%,transparent_30%)] mix-blend-screen" />
                </>
              ) : (
                <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(70%_60%_at_50%_40%,var(--color-wine),#151316_70%)]">
                  <span className="font-display text-[8rem] leading-none text-white">{initial}</span>
                  <SmileCurve variant="mark" draw={{ mode: "static" }} className="h-5 w-28" />
                </div>
              )}
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
              <Corners />
              {card.showEpisode && card.episodeLabel ? (
                <span className="absolute top-6 left-6 z-10 text-[0.62rem] font-extrabold tracking-[0.24em] uppercase" style={{ color: card.episodeColor }}>
                  {card.episodeLabel}
                </span>
              ) : null}
            </div>
            <figcaption className="absolute inset-x-0 bottom-0 z-10 p-6">
              {profile.openToWork ? (
                <span className="inline-flex h-6 items-center gap-2 rounded-[3px] bg-accent px-2 text-[0.62rem] font-extrabold tracking-[0.16em] text-white uppercase">
                  <span aria-hidden="true" className="pulse-dot relative size-1.5 rounded-full bg-white" />
                  {profile.availability || "Open to work"}
                </span>
              ) : null}
              <p className="font-display mt-3 text-[2.4rem] leading-none tracking-[0.02em] uppercase">
                <span style={{ color: card.primaryNameColor }}>{card.primaryName}</span>
                {card.highlightName ? (
                  <>
                    {" "}
                    <span style={{ color: card.highlightNameColor }}>{card.highlightName}</span>
                  </>
                ) : null}
              </p>
              <p className="mt-1 text-sm font-semibold">
                <span style={{ color: card.primaryTitleColor }}>{card.primaryTitle}</span>
                {card.secondaryTitle ? (
                  <>
                    <span style={{ color: card.separatorColor }}> {card.separator} </span>
                    <span style={{ color: card.secondaryTitleColor }}>{card.secondaryTitle}</span>
                  </>
                ) : null}
              </p>
              {profile.location ? (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                  <MapPin className="size-4" aria-hidden="true" />
                  {profile.location}
                </p>
              ) : null}
            </figcaption>
          </figure>
        </Reveal>

        {/* ---------- story ---------- */}
        <div>
          {about.eyebrow ? (
            <Reveal>
              <p className="mb-3 inline-flex items-center gap-3 text-[0.72rem] font-extrabold tracking-[0.3em] text-accent-2 uppercase">
                <span aria-hidden="true" className="h-[2px] w-8 bg-accent shadow-[0_0_10px_rgba(var(--brand-rgb),0.9)]" />
                {about.eyebrow}
              </p>
            </Reveal>
          ) : null}
          <CineTitle id="about-heading" text={about.heading} segments={parseHeadingSegments(about.heading, about.headingAccent)} split="chars" className="text-[clamp(3.2rem,10vw,7rem)] uppercase" />

          {about.intro ? (
            <Reveal delay={0.1}>
              <p className="mt-6 text-lg leading-relaxed text-pretty whitespace-pre-line text-white/90 sm:text-xl" data-testid="about-intro">
                {about.intro}
              </p>
            </Reveal>
          ) : null}
          {about.shortBio ? (
            <Reveal delay={0.12}>
              <p className="mt-4 text-[1.02rem] leading-relaxed text-pretty whitespace-pre-line text-white/80">{about.shortBio}</p>
            </Reveal>
          ) : null}
          {about.detailedBio ? (
            <Reveal delay={0.14}>
              <p className="mt-4 text-[0.98rem] leading-relaxed text-pretty whitespace-pre-line text-muted">{about.detailedBio}</p>
            </Reveal>
          ) : null}

          <div className={cn("mt-10 grid gap-4 sm:grid-cols-2", !about.blocks.length && "hidden")}>
            {about.blocks.map((c, i) => (
              <Reveal key={c.id} delay={0.05 * i} className="h-full">
                <div className="h-full rounded-xl bg-card/70 p-5 ring-1 ring-white/[0.07] ring-inset sm:p-6">
                  <p className="text-[0.66rem] font-extrabold tracking-[0.22em] text-accent-2 uppercase">Chapter {String(i + 1).padStart(2, "0")}</p>
                  <h3 className="font-display mt-2 text-[1.75rem] leading-none tracking-[0.03em] text-white uppercase">{c.title}</h3>
                  <p className="mt-2.5 text-[0.94rem] leading-relaxed text-muted">{c.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          {about.showContactCard && about.availabilityText ? (
            <Reveal className="mt-4">
              <div className="flex flex-col gap-1 rounded-xl bg-[linear-gradient(100deg,rgba(var(--brand-rgb),0.266),rgba(21,19,22,0.9)_70%)] p-5 ring-1 ring-accent/25 ring-inset sm:p-6">
                <p className="text-[0.66rem] font-extrabold tracking-[0.22em] text-accent-2 uppercase">{content.text["about.next"]}</p>
                <p className="text-[1.02rem] leading-relaxed text-white/90">{about.availabilityText}</p>
              </div>
            </Reveal>
          ) : null}
        </div>
      </div>

      {/* ---------- the story so far (centered full-width subsection) ---------- */}
      <div className={cn("gutter mt-16 sm:mt-20", !episodes.length && "hidden")}>
        <div className="mx-auto max-w-4xl text-center">
          <Reveal>
            <p className="inline-flex items-center gap-3 text-[0.72rem] font-extrabold tracking-[0.3em] text-accent-2 uppercase">
              <span aria-hidden="true" className="h-[2px] w-8 bg-accent" />
              {content.sections["story-so-far"]?.eyebrow || "MY JOURNEY"}
              <span aria-hidden="true" className="h-[2px] w-8 bg-accent" />
            </p>
            <CineTitle
              text={content.sections["story-so-far"]?.title || "THE STORY SO FAR"}
              segments={parseHeadingSegments(
                content.sections["story-so-far"]?.title || "THE STORY SO FAR",
                content.sections["story-so-far"]?.accent ||
                  serializeHeadingSegments([
                    { text: "THE STORY", color: "white" },
                    { text: "SO FAR", color: "red" },
                  ]).accent,
              )}
              split="chars"
              className="mt-4 text-[clamp(2.4rem,7vw,4.8rem)] uppercase"
            />
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {content.sections["story-so-far"]?.subtitle || "My journey from academic foundations to professional software development."}
            </p>
          </Reveal>
        </div>
        <ol className="mx-auto mt-8 max-w-4xl divide-y divide-white/[0.06] border-y border-white/[0.06] text-left" data-testid="about-episodes">
          {episodes.map((ep, i) => {
            const Icon = ep.kind === "education" ? GraduationCap : Briefcase;
            return (
              <li key={ep.key}>
                <Reveal delay={Math.min(i * 0.05, 0.25)} className="group flex gap-4 py-5 sm:gap-6">
                  <span className="font-display w-8 shrink-0 text-[2rem] leading-none text-white/25 transition-colors group-hover:text-accent-2 sm:w-10 sm:text-[2.4rem]">{i + 1}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "hidden h-16 w-24 shrink-0 items-center justify-center rounded-md ring-1 ring-inset sm:flex",
                      ep.current ? "bg-[linear-gradient(140deg,var(--brand-red),var(--color-burgundy))] ring-accent/40" : "bg-[linear-gradient(140deg,color-mix(in_srgb,_var(--brand-red)_18%,_black),#151316)] ring-white/10",
                    )}
                  >
                    <Icon className="size-6 text-white/85" />
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-[0.12em] text-subtle uppercase">
                      {ep.period}
                      {ep.current ? <span className="rounded-[3px] bg-accent px-1.5 py-px text-[0.6rem] text-white">{content.text["about.now"]}</span> : null}
                    </p>
                    <p className="mt-1 font-extrabold text-white sm:text-lg">{ep.title}</p>
                    <p className="text-sm text-white/70">{ep.place}</p>
                    {ep.note ? <p className="mt-1.5 text-[0.9rem] leading-relaxed text-muted">{ep.note}</p> : null}
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
