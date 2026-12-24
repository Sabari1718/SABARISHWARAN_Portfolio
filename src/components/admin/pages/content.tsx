"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { AtSign, Award, BookUser, Briefcase, Clapperboard, Gem, GraduationCap, Heading, Info, Menu, Search, Settings, Sparkles, UserRound, Users } from "lucide-react";
import { MODULES, SECTION_OPTIONS, SOCIAL_PLATFORMS } from "@/lib/admin/modules";
import { FOOTER_ENDING_KEY } from "@/lib/content/footer";
import { CollectionManager, formatMonth, SingletonEditor } from "../editors";
import { EducationSectionSettings } from "../EducationSectionSettings";
import { AboutProfileCardSettings } from "../AboutProfileCardSettings";
import { ExperienceSectionSettings } from "../ExperienceSectionSettings";
import { StorySoFarSettings } from "../StorySoFarSettings";
import { SummaryHeadingCard } from "../SummaryHeadingCard";
import type { ModuleFormState } from "../form";
import { Badge, Card, PageHeader, SectionTitle } from "../ui";

/* The admin pages built straight from the module definitions (one singleton and/or collection each). */

export function Hint({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-white/[0.03] px-4 py-3 text-[0.83rem] leading-relaxed text-white/60 ring-1 ring-white/[0.06] ring-inset">
      <Info className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="font-semibold text-accent-2 underline-offset-4 hover:underline">
    {children}
  </Link>
);

const icon = (I: typeof UserRound) => <I className="size-5" aria-hidden="true" />;
const sectionLabel = (v: unknown) => SECTION_OPTIONS.find((o) => o.value === v)?.label.split(" (")[0].split(" — ")[0] ?? String(v ?? "");
const Swatch = ({ color }: { color: unknown }) =>
  typeof color === "string" && color ? <span aria-hidden="true" className="size-4 shrink-0 rounded-full ring-1 ring-white/20" style={{ background: color }} /> : null;

export function ProfilePage() {
  return (
    <>
      <PageHeader icon={icon(UserRound)} title="Personal Profile" description={MODULES.profile.description} />
      <Hint>
        Your photos are managed per place in <A href="/admin/images">Profile Images</A> — the hero, About, opening and profile-card photos are separate slots.
      </Hint>
      <SingletonEditor moduleKey="profile" />
      <SummaryHeadingCard />
    </>
  );
}

export function IntroPage() {
  return (
    <>
      <PageHeader
        icon={icon(Clapperboard)}
        title="Intro / Opening"
        description="The series-style opening: name reveal, portrait and PLAY. The animation and the hand-off to Profile Selection stay exactly as designed — these settings change texts, colours, background and speed."
      />
      <Hint>
        The opening portrait is its own slot: <A href="/admin/images#slot-intro">Profile Images → Opening screen portrait</A>. Changing it never changes the hero or About photo.
      </Hint>
      <SingletonEditor moduleKey="intro" />
    </>
  );
}

export function ViewersPage() {
  return (
    <>
      <PageHeader icon={icon(Users)} title="Profile Selection" description="The “Who’s exploring?” cards: add, edit, reorder, show or hide them. At least one card always stays shown." />
      <Hint>
        Each card’s photo is its own slot (“Profile card — …”) in <A href="/admin/images">Profile Images</A>. Adding a card creates its slot automatically; deleting a card removes that slot only.
      </Hint>
      <CollectionManager
        moduleKey="viewers"
        renderMeta={(r) => (
          <>
            <Swatch color={r.accent} />
            <Badge className="hidden md:inline-flex">Opens: {sectionLabel(r.startSection)}</Badge>
          </>
        )}
      />
    </>
  );
}

export function HeroPage() {
  return (
    <>
      <PageHeader icon={icon(Sparkles)} title="Hero" description={MODULES.hero.description} />
      <Hint>
        The hero photo is its own slot: <A href="/admin/images#slot-hero">Profile Images → Hero portrait</A>. Replacing it never touches the About or profile-card photos.
      </Hint>
      <SingletonEditor moduleKey="hero" />
    </>
  );
}

export function NavigationPage() {
  return (
    <>
      <PageHeader icon={icon(Menu)} title="Navigation" description="Menu links and the navigation bar. Section links keep their smooth scrolling on the home page and also work from project pages." />
      <CollectionManager moduleKey="navItems" renderMeta={(r) => (r.showInTabBar ? <Badge>Phone tab bar</Badge> : null)} />
      <div className="mt-8">
        <SingletonEditor moduleKey="navSettings" title="Navigation bar" description={MODULES.navSettings.description} />
      </div>
    </>
  );
}

export function SpecialEpisodePage() {
  return (
    <>
      <PageHeader icon={icon(Clapperboard)} title="Special Episode" description="The section heading and every episode: title colours, category, story, posters and order. Save each draft, then publish to make it public." />
      <Hint>
        Episode titles take coloured parts (e.g. CRICKET in white, LIFE in red) — the poster and the opened episode show the same colours. Check your draft in preview before you{" "}
        <A href="/admin/publish">publish changes</A>.
      </Hint>
      <SingletonEditor moduleKey="special" title="Section header" />
      <div className="mt-8"><CollectionManager moduleKey="episodes" thumbField="posterId" /></div>
    </>
  );
}

export function AboutPage() {
  return (
    <>
      <PageHeader icon={icon(BookUser)} title="About" description="The About section: texts, the “What’s next” card and the numbered chapters." />
      <Hint>
        The About photo is its own slot: <A href="/admin/images#slot-about">Profile Images → About Me portrait</A> — independent of the hero photo.
      </Hint>
      <SingletonEditor moduleKey="about" title="About section" />
      <AboutProfileCardSettings />
      <div className="mt-8">
        <CollectionManager moduleKey="aboutBlocks" />
      </div>
      <StorySoFarSettings />
    </>
  );
}

const CONFIG_SECTIONS = ["core_stack", FOOTER_ENDING_KEY];

export function SectionsPage() {
  return (
    <>
      <PageHeader icon={icon(Heading)} title="Section headings" description={MODULES.sections.description} />
      <Hint>
        Tokens keep numbers true automatically — for example <code className="text-white/80">{"{projects}"}</code>, <code className="text-white/80">{"{play}"}</code> or <code className="text-white/80">{"{Roles}"}</code> are replaced by the current
        counts. Show or hide whole sections in <A href="/admin/settings">Website Settings</A>.
      </Hint>
      {/* rows that hold a whole configuration have their own editors (Core Stack, Footer) — never shown as raw JSON here */}
      <CollectionManager moduleKey="sections" filterRows={(r) => !CONFIG_SECTIONS.includes(String(r.key))} />
    </>
  );
}

export function ExperiencePage() {
  return (
    <>
      <PageHeader icon={icon(Briefcase)} title="Work Experience" description="Every role in the Experience section, in the order shown. Only real roles — nothing is added automatically." />
      <ExperienceSectionSettings />
      <CollectionManager
        moduleKey="experience"
        thumbField="logoMediaId"
        renderMeta={(r) => (r.current ? <Badge tone="success">Current</Badge> : r.endDate ? <Badge className="hidden md:inline-flex">until {formatMonth(String(r.endDate))}</Badge> : null)}
      />
    </>
  );
}

export function EducationPage() {
  return (
    <>
      <PageHeader icon={icon(GraduationCap)} title="Education" description={MODULES.education.description} />
      <EducationSectionSettings />
      <CollectionManager moduleKey="education" thumbField="imageMediaId" renderMeta={(r) => (r.score ? <Badge className="hidden md:inline-flex">{String(r.score)}</Badge> : null)} />
    </>
  );
}

export function StrengthsPage() {
  return (
    <>
      <PageHeader icon={icon(Gem)} title="What I Bring" description="Manage the capability cards, order, and visibility of the “What I Bring” section." />
      <Hint>
        Each card: its title in coloured parts, the small label, the main text, the supporting line, the app names and the words in its animated picture. The section heading and description are in{" "}
        <A href="/admin/sections">Section headings → What I Bring</A>.
      </Hint>
      <CollectionManager moduleKey="strengths" />
    </>
  );
}

export function CertificationsPage() {
  return (
    <>
      <PageHeader icon={icon(Award)} title="Certifications & Achievements" description={MODULES.certifications.description} />
      <CollectionManager moduleKey="certifications" thumbField="imageMediaId" renderMeta={(r) => <Badge className="hidden capitalize md:inline-flex">{String(r.kind ?? "")}</Badge>} />
    </>
  );
}

export function ContactPage() {
  const platform = (v: unknown) => SOCIAL_PLATFORMS.find((p) => p.value === v)?.label ?? String(v ?? "");
  return (
    <>
      <PageHeader icon={icon(AtSign)} title="Social & Contact" description="Social links and the closing contact section." />
      <Hint>
        The email address and phone number come from <A href="/admin/profile">Personal Profile</A>, so they stay the same everywhere.
      </Hint>
      <CollectionManager
        moduleKey="social"
        thumbField="iconMediaId"
        renderMeta={(r) => (
          <span className="hidden items-center gap-1 md:flex">
            <Badge>{platform(r.platform)}</Badge>
            {r.showInHero ? <Badge tone="accent">Hero</Badge> : null}
            {r.showInFooter ? <Badge>Footer</Badge> : null}
            {r.showInContact ? <Badge>Contact</Badge> : null}
          </span>
        )}
      />
      <div className="mt-8">
        <SingletonEditor moduleKey="contact" title="Contact section" description={MODULES.contact.description} />
      </div>
    </>
  );
}

export function SettingsPage() {
  return (
    <>
      <PageHeader icon={icon(Settings)} title="Website Settings" description={MODULES.settings.description} />
      <Hint>
        Colours left empty keep the original design (including each project’s and profile card’s own colours). Settings never change an image slot — photos are managed only in <A href="/admin/images">Profile Images</A>.
      </Hint>
      <SingletonEditor moduleKey="settings" />
    </>
  );
}

/* ---------------------------------------------------------------- SEO with a live preview */

const subscribeNothing = () => () => {};

function SharePreview({ form }: { form: ModuleFormState }) {
  const host = useSyncExternalStore(
    subscribeNothing,
    () => window.location.host,
    () => "",
  );
  const v = form.values;
  const title = String(v.title ?? "");
  const description = String(v.description ?? "");
  const ogTitle = String(v.ogTitle || title);
  const ogDescription = String(v.ogDescription || description);
  const image = form.previews.ogImageId;
  return (
    <Card className="p-5 sm:p-6">
      <SectionTitle>Search result preview</SectionTitle>
      <div className="max-w-xl rounded-xl bg-white p-4 text-left">
        <p className="truncate text-[0.8rem] text-[#202124]">{host}</p>
        <p className="mt-0.5 line-clamp-1 text-[1.15rem] leading-snug text-[#1a0dab]">{title || "—"}</p>
        <p className="mt-1 line-clamp-2 text-[0.85rem] leading-relaxed text-[#4d5156]">{description || "—"}</p>
      </div>
      <div className="mt-6">
        <SectionTitle>Share card preview</SectionTitle>
      </div>
      <div className="max-w-md overflow-hidden rounded-xl ring-1 ring-white/10">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- preview of the uploaded share image as stored
          <img src={image.url} alt="" className="aspect-[1200/630] w-full object-cover" />
        ) : (
          <div className="flex aspect-[1200/630] w-full items-center justify-center bg-[radial-gradient(70%_80%_at_20%_20%,#3a0710,#0b0b0d)] p-6 text-center text-[0.85rem] text-white/60">
            Automatic share image (made from your name, title and portrait)
          </div>
        )}
        <div className="bg-[#18171a] p-3.5">
          <p className="truncate text-[0.7rem] tracking-wide text-white/45 uppercase">{host}</p>
          <p className="mt-0.5 line-clamp-1 font-semibold text-white">{ogTitle || "—"}</p>
          <p className="mt-0.5 line-clamp-2 text-[0.82rem] text-white/60">{ogDescription || "—"}</p>
        </div>
      </div>
      <p className="mt-3 text-[0.75rem] text-white/40">
        Tokens such as <code>{"{name}"}</code> are filled in on the live site. Search engines {v.robotsIndex ? "may" : "will not"} index the site.
      </p>
    </Card>
  );
}

export function SeoPage() {
  return (
    <>
      <PageHeader icon={icon(Search)} title="SEO" description={MODULES.seo.description} />
      <SingletonEditor moduleKey="seo" extra={(form) => <SharePreview form={form} />} />
    </>
  );
}
