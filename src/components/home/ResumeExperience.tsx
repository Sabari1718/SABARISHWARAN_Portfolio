import type { ReactNode } from "react";
import { Download, FileText, Mail, MapPin } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/BrandIcons";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeader } from "@/components/ui/CineTitle";
import { CareerTimeline } from "@/components/home/story/CareerTimeline";
import { EducationShowcase } from "@/components/home/story/EducationShowcase";
import { SkillEcosystem } from "@/components/home/story/SkillEcosystem";
import { StoryHeading } from "@/components/home/story/StoryHeading";
import { StrengthShowcase } from "@/components/home/story/StrengthShowcase";
import { StoryCertifications } from "@/components/home/story/StoryCertifications";
import { getSiteContent } from "@/lib/content/server";
import { parseHeadingSegments, serializeHeadingSegments } from "@/lib/content/text";
import { accentWords } from "@/lib/content/text";
import type { SectionCopy, SiteContent } from "@/lib/content/types";
import { cn } from "@/lib/utils";

/*
 * The resume content of the home page, one section per navigation item (admin → Experience, Education,
 * Technical Skills, What I Bring, Certifications, Resume; headings: admin → Section headings):
 *
 *   #skills      — inside the Skills section, after My Skill Universe: Technical Skills, then What I Bring
 *                  (#strengths: the capabilities, the summary and the resume download; no nav item of its own)
 *   #experience  — the work history only (Circuit Point, Rabbit QR, Glacier Technology…)
 *   #education   — the degrees with their college photos (and certifications, once some are added)
 *
 * The page order is the navigation order (see the home page). Projects are shown once, in Sabari Originals
 * (#projects). Anything without content is left out.
 */

type Tone = "career" | "edu" | "skills" | "strengths" | "projects" | "certs";

/** A block with its own atmosphere (`tone`), as the chapters of the former single story section had. */
function Chapter({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <div className={cn("st-block gutter", `st-${tone}`, className)}>
      <span aria-hidden="true" className="st-atmos" />
      {children}
    </div>
  );
}

/** The dark stage every one of these sections stands on (`nested`: a block inside another section, not a section). */
function Stage({ id, label, testId, children, nested = false }: { id: string; label: string; testId: string; children: ReactNode; nested?: boolean }) {
  const Tag = nested ? "div" : "section";
  return (
    <Tag id={id} aria-labelledby={label} data-testid={testId} className="relative isolate overflow-hidden">
      {/* nested: fades in over the backdrop of the section it sits in, instead of cutting it off with an edge */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 -z-10",
          nested ? "bg-[linear-gradient(180deg,transparent_0%,#0b0b0d_14%,#0b0b0d_86%,#050505_100%)]" : "bg-[linear-gradient(180deg,#050505_0%,#0b0b0d_14%,#0b0b0d_86%,#050505_100%)]",
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          "absolute top-0 right-0 -z-10 h-[70%] w-[60%] bg-[radial-gradient(60%_60%_at_80%_20%,rgba(var(--brand-rgb),0.171),transparent_70%)]",
          nested && "[mask-image:linear-gradient(180deg,transparent,black_30%)]",
        )}
      />
      {children}
    </Tag>
  );
}

/** "1+ year" → { value: "1+", label: "Year of hands-on experience" } */
function experienceStat(experience: string) {
  const m = /^\s*([\d.,]+\+?)\s*(.*)$/.exec(experience);
  if (!m) return experience ? { value: experience, label: "Hands-on experience" } : null;
  const unit = (m[2] || "year").trim();
  return { value: m[1], label: `${unit.charAt(0).toUpperCase()}${unit.slice(1)} of hands-on experience` };
}

function statsOf({ profile, experience, projects }: SiteContent) {
  const allFlutter = experience.length > 0 && experience.every((r) => /flutter/i.test(r.title));
  const years = experienceStat(profile.experience);
  return [
    ...(years ? [years] : []),
    { value: String(experience.length), label: allFlutter ? "Flutter roles" : "Roles" },
    { value: String(projects.length), label: "Projects in the portfolio" },
    { value: String(projects.filter((p) => p.status === "Live on Google Play").length), label: "Apps live on Google Play" },
  ];
}

const emptyCopy: SectionCopy = { eyebrow: "", title: "", accent: "", subtitle: "", description: "" };
const copyOf = (content: SiteContent) => (key: string) => content.sections[key] ?? emptyCopy;

function Panel({ n, title, children, className, id }: { n: string; title: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <Reveal className={cn("rounded-xl bg-card/75 p-5 ring-1 ring-white/[0.07] backdrop-blur-sm ring-inset sm:p-7", className)}>
      <h3 id={id} className="flex items-baseline gap-3">
        <span className="text-[0.7rem] font-extrabold tracking-[0.2em] text-accent-2 tabular-nums">{n}</span>
        <span className="font-display text-[1.9rem] leading-none tracking-[0.03em] text-white uppercase">{title}</span>
      </h3>
      {children}
    </Reveal>
  );
}

function ResumeButtons({ content }: { content: SiteContent }) {
  const { resume } = content;
  if (!resume.visible || !resume.url) return null;
  return (
    <div className="flex flex-wrap gap-2.5">
      <ButtonLink href={resume.url} download={resume.fileName}>
        <Download className="size-[18px]" aria-hidden="true" />
        {resume.label}
      </ButtonLink>
      <ButtonLink href={resume.url} external variant="secondary">
        <FileText className="size-[18px]" aria-hidden="true" />
        View PDF
      </ButtonLink>
    </div>
  );
}

/* ================================================================== #experience */

/**
 * EXPERIENCE — the work history and nothing else: the scroll-lit career timeline of every published role
 * (admin → Work Experience), headed by "Work Experience" (admin → Section headings → story-experience) with
 * the resume buttons beside it.
 */
export async function ResumeExperience() {
  const content = await getSiteContent();
  if (!content.experience.length) return null;
  const c = copyOf(content)("story-experience");
  return (
    <Stage id="experience" label="experience-heading" testId="experience">
      <div className="st-career relative py-10 sm:py-14">
        <span aria-hidden="true" className="st-atmos" />
        <div className="gutter">
          <SectionHeader
            id="experience-heading"
            eyebrow={c.eyebrow}
            title={c.title || "WORK EXPERIENCE"}
            accent={accentWords(c.accent || "EXPERIENCE")}
            segments={parseHeadingSegments(c.title || "WORK EXPERIENCE", c.accent || "EXPERIENCE")}
            className="[&_h2]:uppercase"
            description={
              !c.description || /Flutter roles, newest first/i.test(c.description)
                ? "My professional journey in mobile and full-stack development, delivering real-world applications, solving technical challenges, and continuously evolving as a software engineer."
                : c.description
            }
            aside={<ResumeButtons content={content} />}
          />
          <CareerTimeline />
        </div>
      </div>
    </Stage>
  );
}

/* ================================================================== #education */

/**
 * EDUCATION — the degrees (admin → Education) with their campus photographs, and the certifications chapter
 * once any are published (admin → Certifications).
 */
export async function EducationSection() {
  const content = await getSiteContent();
  const { education, certifications } = content;
  if (!education.length && !certifications.length) return null;
  const copy = copyOf(content);
  const c = copy("story-education");
  const certs = copy("story-certifications");
  return (
    <Stage id="education" label="education-heading" testId="education">
      <div className="st-edu relative py-10 sm:py-14">
        <span aria-hidden="true" className="st-atmos" />
        <div className="gutter">
          <SectionHeader
            id="education-heading"
            eyebrow={c.eyebrow || "ACADEMICS"}
            title={c.title || "EDUCATION"}
            accent={accentWords(c.accent)}
            segments={parseHeadingSegments(c.title || "EDUCATION", c.accent)}
            className="[&_h2]:uppercase"
            description={
              !c.description || /Two degrees, both in computing/i.test(c.description)
                ? "A strong academic foundation in computer science, backed by practical software development experience."
                : c.description
            }
          />
          {education.length ? <EducationShowcase /> : null}
        </div>
      </div>
      {certifications.length ? (
        <Chapter tone="certs">
          <StoryHeading
            kicker={certs.eyebrow}
            title={certs.title || "Certifications & Achievements"}
            accent={accentWords(certs.accent)}
            id="education-certifications"
            description={certs.description || undefined}
          />
          <StoryCertifications items={certifications} />
        </Chapter>
      ) : null}
    </Stage>
  );
}

/* ================================================================== inside #skills */

/**
 * TECHNICAL SKILLS — every technology on the resume in the resume's groups (admin → Technical Skills, "story"
 * set), rendered inside the Skills section right after My Skill Universe.
 */
export async function TechnicalSkills() {
  const content = await getSiteContent();
  if (!content.skills.story.length) return null;
  const c = copyOf(content)("story-skills");
  return (
    <Chapter tone="skills">
      <StoryHeading
        kicker={c.eyebrow}
        title={c.title || "Technical Skills"}
        accent={accentWords(c.accent)}
        id="skills-technical"
        description={c.description || undefined}
      />
      <SkillEcosystem />
    </Chapter>
  );
}

/* ================================================================== inside #skills: #strengths */

/**
 * WHAT I BRING — the capability bento (admin → What I Bring), then the resume summary with the numbers at a
 * glance, then the resume download. It closes the Skills section (`inSkills`); only when Skills is switched off
 * does it stand as a section of its own. It has no navigation item.
 */
export async function StrengthsSection({ inSkills = false }: { inSkills?: boolean }) {
  const content = await getSiteContent();
  const { profile, strengths, resume, contact } = content;
  const copy = copyOf(content);
  const c = copy("story-strengths");
  const cta = copy("story-cta");
  const stats = statsOf(content);
  const hasResume = resume.visible && Boolean(resume.url);

  return (
    <Stage id="strengths" label="strengths-heading" testId="strengths" nested={inSkills}>
      <div className="st-strengths relative py-10 sm:py-14">
        <span aria-hidden="true" className="st-atmos" />
        <div className="gutter">
          <SectionHeader
            id="strengths-heading"
            eyebrow={c.eyebrow}
            title={c.title || "What I Bring"}
            accent={accentWords(c.accent)}
            className="[&_h2]:uppercase"
            description={
              !c.description || /Flutter roles, newest first/i.test(c.description)
                ? "My professional journey in mobile and full-stack development, delivering real-world applications, solving technical challenges, and continuously evolving as a software engineer."
                : c.description
            }
          />
          {strengths.length ? <StrengthShowcase /> : null}
        </div>
      </div>

      <div className="gutter pb-10 sm:pb-14">
        {/* ---------- summary + at a glance ---------- */}
        <div className="grid gap-4 lg:grid-cols-12">
          <Panel
            n="01"
            title={parseHeadingSegments(
              content.sections.summary?.title || "PROFESSIONAL SUMMARY",
              content.sections.summary?.accent || serializeHeadingSegments([{ text: "PROFESSIONAL", color: "white" }, { text: "SUMMARY", color: "red" }]).accent,
            ).map((seg, i) => (
              <span key={i} className={seg.color === "red" ? "text-accent-2" : "text-white"}>
                {i > 0 ? " " : null}
                {seg.text}
              </span>
            ))}
            className="lg:col-span-7"
          >
            <p className="mt-2 text-[0.95rem] font-semibold text-white/90">
              {profile.name} · {profile.title}
            </p>
            <p className="mt-4 leading-relaxed text-pretty text-muted" data-testid="resume-summary">
              {profile.summary}
            </p>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2.5 text-sm font-semibold text-white/85">
              {profile.location ? (
                <li className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4 text-accent-2" aria-hidden="true" />
                  {profile.location}
                </li>
              ) : null}
              {profile.email ? (
                <li>
                  <a href={`mailto:${profile.email}`} className="inline-flex items-center gap-1.5 [overflow-wrap:anywhere] hover:text-white hover:underline">
                    <Mail className="size-4 shrink-0 text-accent-2" aria-hidden="true" />
                    {profile.email}
                  </a>
                </li>
              ) : null}
              {profile.linkedin ? (
                <li>
                  <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-white hover:underline">
                    <LinkedInIcon size={15} />
                    LinkedIn
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ) : null}
              {profile.github ? (
                <li>
                  <a href={profile.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-white hover:underline">
                    <GitHubIcon size={15} />
                    GitHub
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ) : null}
            </ul>
          </Panel>

          <Reveal delay={0.08} className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-5">
            {stats.map((s) => (
              <div key={s.label} className="relative overflow-hidden rounded-xl bg-[linear-gradient(150deg,rgba(var(--brand-rgb),0.209),rgba(21,19,22,0.9)_60%)] p-5 ring-1 ring-white/[0.07] ring-inset">
                <p className="font-display text-[3.4rem] leading-none text-white">{s.value}</p>
                <p className="mt-2 text-[0.8rem] leading-snug font-semibold text-muted">{s.label}</p>
                <span aria-hidden="true" className="absolute top-4 right-4 size-1.5 rounded-full bg-accent-2 shadow-[0_0_10px_rgba(var(--brand-rgb),0.9)]" />
              </div>
            ))}
          </Reveal>
        </div>

        {/* ---------- resume CTA ---------- */}
        <Reveal className="mt-4 flex flex-col gap-4 rounded-xl bg-[linear-gradient(100deg,var(--color-wine),var(--color-burgundy)_45%,#151316)] p-6 ring-1 ring-accent/25 ring-inset sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p className="font-display text-[2.2rem] leading-none tracking-[0.02em] text-white uppercase">{cta.title}</p>
            {cta.description ? <p className="mt-2 text-sm text-muted">{cta.description}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2.5">
            {hasResume ? (
              <ButtonLink href={resume.url as string} download={resume.fileName} className="bg-white! text-ink! shadow-none! hover:bg-white/85!">
                <Download className="size-[18px]" aria-hidden="true" />
                {resume.label}
              </ButtonLink>
            ) : null}
            {contact.hireHref ? (
              <ButtonLink href={contact.hireHref} variant="secondary">
                <Mail className="size-[18px]" aria-hidden="true" />
                Email me
              </ButtonLink>
            ) : null}
          </div>
        </Reveal>
      </div>
    </Stage>
  );
}
