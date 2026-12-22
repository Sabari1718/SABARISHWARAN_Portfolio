import type { ReactNode } from "react";
import { SpecialEpisode } from "@/components/home/SpecialEpisode";
import { HeroSection } from "@/components/home/HeroSection";
import { ProjectShowcase } from "@/components/home/ProjectShowcase";
import { SkillUniverse } from "@/components/home/SkillUniverse";
import { EducationSection, ResumeExperience, StrengthsSection, TechnicalSkills } from "@/components/home/ResumeExperience";
import { AboutSection } from "@/components/home/AboutSection";
import { ContactSection } from "@/components/home/ContactSection";
import { getSiteContent } from "@/lib/content/server";
import { sectionOrder, type HomeSectionId } from "@/lib/content/site-config";

/**
 * The hero, then one section per navigation item in the Section Manager's order (admin → Section Manager; by
 * default HOME · PROJECTS · SKILLS · EXPERIENCE · EDUCATION · ABOUT · SPECIAL EPISODE · CONTACT).
 * Admin → Website Settings: "Show Skills" controls the Skills section; "Show Experience, Education and What I
 * Bring" controls those three (What I Bring stands alone where Skills would be when Skills is hidden). The Section
 * Manager can also hide single sections.
 */
export default async function HomePage() {
  const { settings, skills, special } = await getSiteContent();
  const show = settings.sections;
  const hidden = new Set<HomeSectionId>(settings.layout?.hidden ?? []);
  const technical = skills.story.length ? <TechnicalSkills /> : null;
  const sections: Record<HomeSectionId, ReactNode> = {
    projects: show.projects ? <ProjectShowcase /> : null,
    skills: show.skills ? (
      <SkillUniverse>
        {technical}
        {show.story ? <StrengthsSection inSkills /> : null}
      </SkillUniverse>
    ) : show.story ? (
      <StrengthsSection />
    ) : null,
    experience: show.story ? <ResumeExperience /> : null,
    education: show.story ? <EducationSection /> : null,
    about: show.about ? <AboutSection /> : null,
    special: special.enabled ? <SpecialEpisode section={special} /> : null,
    contact: show.contact ? <ContactSection /> : null,
  };
  return (
    <>
      <HeroSection />
      {sectionOrder(settings.layout ?? { order: [], hidden: [], gap: 0 })
        .filter((id) => !hidden.has(id) && sections[id])
        .map((id) => (
          // display: contents — the wrapper adds no box, so the design's own layout is unchanged
          <div key={id} data-home-section={id} className="contents">
            {sections[id]}
          </div>
        ))}
    </>
  );
}
