import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CircleCheck, Code2, Lightbulb, MessageSquareText, Mountain, Target, Trophy, UserRound } from "lucide-react";
import { ProjectHero } from "@/components/project/ProjectHero";
import { ProjectTabs, type TabItem } from "@/components/project/ProjectTabs";
import { Gallery } from "@/components/project/Gallery";
import { ProjectRow } from "@/components/home/ProjectRow";
import { StatusBadge } from "@/components/home/ProjectCard";
import { ProjectArt } from "@/components/ui/ProjectArt";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink, buttonClasses } from "@/components/ui/ButtonLink";
import { BackToProjects } from "@/components/transitions/ProjectTransition";
import { getPublishedSiteContent, getSiteContent } from "@/lib/content/server";
import { projectEnquiryHref } from "@/lib/content/text";
import { colorStyle, SegmentedText } from "@/components/ui/SegmentedText";

type Params = { slug: string };

/* Published projects are prerendered; a project published later renders on its first visit (dynamicParams stays on). */
export async function generateStaticParams(): Promise<Params[]> {
  const { projects } = await getPublishedSiteContent();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const { projects, profile } = await getSiteContent();
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  const ogImage =
    project.heroImage?.src ??
    (project.art.kind === "cover" || project.art.kind === "device" ? project.art.image : undefined) ??
    project.thumbnail ??
    project.gallery[0]?.src;
  return {
    title: `${project.title} — ${project.category}`,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: "article",
      title: `${project.title} — ${project.category} | ${profile.brand}`,
      description: project.summary,
      url: `/projects/${project.slug}`,
      ...(ogImage ? { images: [{ url: ogImage.src, width: ogImage.width, height: ogImage.height, alt: project.title }] } : {}),
    },
  };
}

const eyebrowClass = "inline-flex items-center gap-3 text-[0.72rem] font-extrabold tracking-[0.26em] text-accent-2 uppercase";
const titleClass = "font-display mt-2 text-[clamp(2.2rem,5vw,3.2rem)] leading-[0.92] tracking-[0.015em] text-white uppercase";

function SectionTitle({ id, eyebrow, title }: { id?: string; eyebrow: string; title: string }) {
  return (
    <Reveal>
      <p className={eyebrowClass}>
        <span aria-hidden="true" className="h-px w-7 bg-accent" />
        {eyebrow}
      </p>
      <h2 id={id} className={titleClass}>
        {title}
      </h2>
    </Reveal>
  );
}

export default async function ProjectPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const { projects, profile } = await getSiteContent();
  const project = projects.find((p) => p.slug === slug);
  if (!project) notFound();
  const enquiry = profile.email ? projectEnquiryHref(profile.email, project.title) : null;
  const { mobile: phoneScreens, desktop: desktopScreens } = project.screenshots;

  const index = projects.findIndex((p) => p.slug === project.slug);
  const next = projects[(index + 1) % projects.length];
  const others = projects.filter((p) => p.slug !== project.slug);

  const tabs: TabItem[] = [
    { id: "overview", label: "Overview" },
    ...(project.contribution || project.challenges?.length || project.outcomes?.length ? [{ id: "journey", label: "Build Story" }] : []),
    ...(project.video ? [{ id: "video", label: "Demo" }] : []),
    ...(project.features?.length ? [{ id: "features", label: "Features" }] : []),
    ...(project.stack.length ? [{ id: "tech", label: "Tech & Build" }] : []),
    ...(project.gallery.length ? [{ id: "gallery", label: "Gallery" }] : []),
    ...(phoneScreens.length || desktopScreens.length ? [{ id: "screens", label: "Screens" }] : []),
    ...(others.length ? [{ id: "more", label: "More Titles" }] : []),
  ];

  const facts = [
    { label: "Category", value: project.category },
    { label: "Platform", value: project.platform },
    { label: "Status", value: <StatusBadge status={project.status} /> },
    ...(project.stack.length ? [{ label: "Core stack", value: project.stack.slice(0, 3).join(" · ") }] : []),
  ];

  return (
    <article>
      <ProjectHero project={project} />
      <ProjectTabs items={tabs} />

      <div className="gutter">
        {/* ---------- Overview ---------- */}
        <section id="overview" aria-labelledby="overview-title" className="scroll-mt-32 py-16 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
            <div>
              <SectionTitle id="overview-title" eyebrow="The story" title="Overview" />
              <Reveal delay={0.05}>
                <p className="mt-5 text-lg leading-relaxed text-pretty text-white/85 sm:text-xl">{project.overview}</p>
              </Reveal>

              {project.problem || project.solution ? (
                <div className="mt-10 grid gap-4 md:grid-cols-2">
                  {project.problem ? (
                    <Reveal delay={0.05}>
                      <div className="h-full rounded-2xl bg-card/60 p-6 ring-1 ring-white/[0.07] ring-inset">
                        <span className="flex size-10 items-center justify-center rounded-lg bg-accent/15 text-accent-2 ring-1 ring-accent/25 ring-inset">
                          <Target className="size-5" aria-hidden="true" />
                        </span>
                        <h3 className="font-display mt-4 text-[1.6rem] leading-none tracking-[0.02em] text-white uppercase">The problem</h3>
                        <p className="mt-2 leading-relaxed text-muted">{project.problem}</p>
                      </div>
                    </Reveal>
                  ) : null}
                  {project.solution ? (
                    <Reveal delay={0.1}>
                      <div className="h-full rounded-2xl bg-card/60 p-6 ring-1 ring-white/[0.07] ring-inset">
                        <span className="flex size-10 items-center justify-center rounded-lg bg-white/[0.08] text-white ring-1 ring-white/15 ring-inset">
                          <Lightbulb className="size-5" aria-hidden="true" />
                        </span>
                        <h3 className="font-display mt-4 text-[1.6rem] leading-none tracking-[0.02em] text-white uppercase">The solution</h3>
                        <p className="mt-2 leading-relaxed text-muted">{project.solution}</p>
                      </div>
                    </Reveal>
                  ) : null}
                </div>
              ) : enquiry ? (
                <Reveal delay={0.1}>
                  <div className="mt-8 flex flex-col gap-4 rounded-2xl bg-card/60 p-6 ring-1 ring-white/[0.07] ring-inset sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-muted">Want the full story behind {project.title}? I’ll walk you through it.</p>
                    <ButtonLink href={enquiry} variant="secondary" className="shrink-0">
                      <MessageSquareText className="size-[18px]" aria-hidden="true" />
                      Request the case study
                    </ButtonLink>
                  </div>
                </Reveal>
              ) : null}
            </div>

            <Reveal delay={0.1} className="lg:pt-10">
              <aside aria-label="Project facts" className="overflow-hidden rounded-2xl bg-card/70 ring-1 ring-white/[0.08] ring-inset">
                <div className="relative aspect-video">
                  <ProjectArt project={project} sizes="340px" />
                </div>
                <dl className="divide-y divide-white/[0.06] px-5">
                  {facts.map((f) => (
                    <div key={f.label} className="flex items-center justify-between gap-4 py-3.5">
                      <dt className="text-sm text-muted">{f.label}</dt>
                      <dd className="text-right text-sm font-semibold text-white">{f.value}</dd>
                    </div>
                  ))}
                </dl>
                {project.links.length ? (
                  <div className="flex flex-col gap-2 border-t border-white/[0.06] p-5">
                    {project.links.map((l) => (
                      <a
                        key={l.kind + l.href}
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between rounded-lg bg-white/[0.05] px-4 py-3 text-sm font-semibold text-white ring-1 ring-white/10 transition ring-inset hover:bg-white/10"
                        style={colorStyle(l.color, "backgroundColor")}
                      >
                        <span>
                          {l.label}
                          <span className="block text-xs font-normal break-all text-muted">{l.href.replace(/^https?:\/\//, "")}</span>
                        </span>
                        <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                ) : null}
              </aside>
            </Reveal>
          </div>
        </section>

        {/* ---------- Build story: contribution, challenges, outcomes ---------- */}
        {project.contribution || project.challenges?.length || project.outcomes?.length ? (
          <section id="journey" aria-labelledby="journey-title" className="scroll-mt-32 border-t border-white/[0.06] py-16 sm:py-20">
            <SectionTitle id="journey-title" eyebrow="Behind the build" title="Build story" />
            {project.contribution ? (
              <Reveal delay={0.05}>
                <div className="mt-8 flex gap-4 rounded-2xl bg-card/60 p-6 ring-1 ring-white/[0.07] ring-inset">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent-2 ring-1 ring-accent/25 ring-inset">
                    <UserRound className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-[1.6rem] leading-none tracking-[0.02em] text-white uppercase">My contribution</h3>
                    <p className="mt-2 leading-relaxed whitespace-pre-line text-muted">{project.contribution}</p>
                  </div>
                </div>
              </Reveal>
            ) : null}
            {project.challenges?.length || project.outcomes?.length ? (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {[
                  { key: "challenges", title: "Challenges", items: project.challenges ?? [], Icon: Mountain },
                  { key: "outcomes", title: "Outcomes", items: project.outcomes ?? [], Icon: Trophy },
                ]
                  .filter((b) => b.items.length)
                  .map((b, i) => (
                    <Reveal key={b.key} delay={0.05 + i * 0.05} className="h-full">
                      <div className="h-full rounded-2xl bg-card/60 p-6 ring-1 ring-white/[0.07] ring-inset">
                        <span className="flex size-10 items-center justify-center rounded-lg bg-white/[0.08] text-white ring-1 ring-white/15 ring-inset">
                          <b.Icon className="size-5" aria-hidden="true" />
                        </span>
                        <h3 className="font-display mt-4 text-[1.6rem] leading-none tracking-[0.02em] text-white uppercase">{b.title}</h3>
                        <ul className="mt-3 space-y-2">
                          {b.items.map((item) => (
                            <li key={item} className="flex gap-2.5 leading-relaxed text-muted">
                              <CircleCheck className="mt-1 size-4 shrink-0" style={{ color: project.theme.accent }} aria-hidden="true" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </Reveal>
                  ))}
              </div>
            ) : null}
          </section>
        ) : null}

        {/* ---------- Demo video (uploaded in admin → Projects → Images & Media) ---------- */}
        {project.video ? (
          <section id="video" aria-labelledby="video-title" className="scroll-mt-32 border-t border-white/[0.06] py-16 sm:py-20">
            <SectionTitle id="video-title" eyebrow="See it in action" title="Demo" />
            <Reveal delay={0.05} className="mt-8">
              <video
                controls
                preload="metadata"
                playsInline
                poster={project.video.poster?.src}
                className="aspect-video w-full rounded-2xl bg-black ring-1 ring-white/10"
              >
                <source src={project.video.file.src} type={project.video.file.mimeType} />
              </video>
            </Reveal>
          </section>
        ) : null}

        {/* ---------- Features ---------- */}
        {project.features?.length ? (
          <section id="features" aria-labelledby="features-title" className="scroll-mt-32 border-t border-white/[0.06] py-16 sm:py-20">
            <SectionTitle id="features-title" eyebrow="What it does" title="Main features" />
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {project.features.map((f, i) => (
                <li key={f}>
                  <Reveal delay={Math.min(i * 0.03, 0.3)} className="h-full">
                    <div className="flex h-full items-start gap-3 rounded-xl bg-card/50 p-4 ring-1 ring-white/[0.06] transition-colors ring-inset hover:bg-card">
                      <CircleCheck className="mt-0.5 size-5 shrink-0" style={{ color: project.theme.accent }} aria-hidden="true" />
                      <span className="text-[0.95rem] leading-relaxed text-white/85">{f}</span>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* ---------- Tech & build ---------- */}
        {project.stack.length ? (
          <section id="tech" aria-labelledby="tech-title" className="scroll-mt-32 border-t border-white/[0.06] py-16 sm:py-20">
            <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
              <div>
                <SectionTitle id="tech-title" eyebrow="Built with" title="Technology stack" />
                <Reveal delay={0.05}>
                  <ul className="mt-8 flex flex-wrap gap-2.5">
                    {project.stack.map((t) => (
                      <li
                        key={t}
                        className="rounded-xl bg-white/[0.05] px-4 py-2.5 text-[0.95rem] font-bold text-white ring-1 ring-white/10 transition ring-inset hover:-translate-y-0.5 hover:ring-white/25"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </div>
              {project.development?.length ? (
                <div>
                  <SectionTitle eyebrow="Under the hood" title="Development details" />
                  <ol className="mt-8 space-y-3">
                    {project.development.map((d, i) => (
                      <li key={d}>
                        <Reveal delay={i * 0.04}>
                          <div className="flex gap-4 rounded-xl bg-card/50 p-4 ring-1 ring-white/[0.06] ring-inset">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-white/80">
                              <Code2 className="size-4" aria-hidden="true" />
                            </span>
                            <p className="text-[0.95rem] leading-relaxed text-white/85">{d}</p>
                          </div>
                        </Reveal>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* ---------- Gallery ---------- */}
        {project.gallery.length ? (
          <section id="gallery" aria-labelledby="gallery-title" className="scroll-mt-32 border-t border-white/[0.06] py-16 sm:py-20">
            <SectionTitle id="gallery-title" eyebrow="Visuals" title="Gallery" />
            <Reveal delay={0.05} className="mt-8">
              <Gallery images={project.gallery} title={project.title} />
            </Reveal>
          </section>
        ) : null}

        {/* ---------- Screens (phone and desktop screenshots, admin → Projects → media) ---------- */}
        {phoneScreens.length || desktopScreens.length ? (
          <section id="screens" aria-labelledby="screens-title" className="scroll-mt-32 border-t border-white/[0.06] py-16 sm:py-20">
            <SectionTitle id="screens-title" eyebrow="Screens" title="Screenshots" />
            {phoneScreens.length ? (
              <Reveal delay={0.05} className="mt-8">
                {desktopScreens.length ? <h3 className="mb-4 text-sm font-bold tracking-[0.16em] text-muted uppercase">Mobile</h3> : null}
                <Gallery images={phoneScreens} title={`${project.title} mobile`} layout="phone" />
              </Reveal>
            ) : null}
            {desktopScreens.length ? (
              <Reveal delay={0.05} className="mt-10">
                {phoneScreens.length ? <h3 className="mb-4 text-sm font-bold tracking-[0.16em] text-muted uppercase">Desktop</h3> : null}
                <Gallery images={desktopScreens} title={`${project.title} desktop`} layout="desktop" />
              </Reveal>
            ) : null}
          </section>
        ) : null}

        {/* ---------- Up next ---------- */}
        <section aria-label="Up next" className="border-t border-white/[0.06] py-16 sm:py-20">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center">
            <Reveal>
              <h2 className={titleClass}>
                Interested in <span className="text-accent-2">{project.title}</span>?
              </h2>
              <p className="mt-3 max-w-md leading-relaxed text-muted">
                I’m happy to talk through the architecture, the decisions behind it, or how I’d build something similar for you.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {enquiry ? (
                  <ButtonLink href={enquiry}>
                    <MessageSquareText className="size-[18px]" aria-hidden="true" />
                    Discuss this project
                  </ButtonLink>
                ) : null}
                <BackToProjects slug={project.slug} className={buttonClasses("secondary")}>
                  <ArrowLeft className="size-[18px]" aria-hidden="true" />
                  Back to Projects
                </BackToProjects>
              </div>
            </Reveal>
            {next && next.slug !== project.slug ? (
            <Reveal delay={0.1}>
              <Link
                href={`/projects/${next.slug}`}
                className="group relative block overflow-hidden rounded-2xl ring-1 ring-white/10 transition hover:ring-white/30"
                aria-label={`Up next: ${next.title}`}
              >
                <div className="relative aspect-video sm:aspect-[16/7]">
                  <ProjectArt project={next} sizes="(max-width: 1024px) 100vw, 640px" />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/30 to-transparent" />
                </div>
                <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7">
                  <p className="text-xs font-bold tracking-[0.22em] text-white/70 uppercase">
                    Up next · Original {String(projects.indexOf(next) + 1).padStart(2, "0")}
                  </p>
                  <p className="font-display mt-1 text-[2.2rem] leading-none tracking-[0.015em] text-white uppercase sm:text-[2.8rem]">
                    <SegmentedText segments={next.titleSegments} fallback={next.title} />
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-white/85">
                    {next.category}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </p>
                </div>
              </Link>
            </Reveal>
            ) : null}
          </div>
        </section>
      </div>

      {/* ---------- More titles ---------- */}
      {others.length ? (
        <section id="more" aria-label="More titles" className="scroll-mt-32 border-t border-white/[0.06] pt-14 pb-20">
          <ProjectRow id="more-titles" title="More projects" description="Keep browsing the collection." projects={others} />
        </section>
      ) : null}
    </article>
  );
}
