import { SpecialEpisode } from "@/components/home/SpecialEpisode";
import { HeroSection } from "@/components/home/HeroSection";
import { ProjectShowcase } from "@/components/home/ProjectShowcase";
import { SkillUniverse } from "@/components/home/SkillUniverse";
import { EducationSection, ResumeExperience, StrengthsSection, TechnicalSkills } from "@/components/home/ResumeExperience";
import { AboutSection } from "@/components/home/AboutSection";
import { ContactSection } from "@/components/home/ContactSection";
import { getSiteContent } from "@/lib/content/server";

/**
 * One section per navigation item, in exactly the navigation's order:
 * HOME · PROJECTS (Sabari Originals) · SKILLS (My Skill Universe, Technical Skills, What I Bring) ·
 * EXPERIENCE (work history only) · EDUCATION · ABOUT · SPECIAL EPISODE · CONTACT.
 * Admin → Website Settings: "Show Skills" controls the Skills section; "Show Experience, Education and What I
 * Bring" controls those three (What I Bring stands alone where Skills would be when Skills is hidden).
 */
export default async function HomePage() {
  const { settings, skills, special } = await getSiteContent();
  const show = settings.sections;
  const technical = skills.story.length ? <TechnicalSkills /> : null;
  return (
    <>
      <HeroSection />
      {show.projects ? <ProjectShowcase /> : null}
      {show.skills ? (
        <SkillUniverse>
          {technical}
          {show.story ? <StrengthsSection inSkills /> : null}
        </SkillUniverse>
      ) : show.story ? (
        <StrengthsSection />
      ) : null}
      {show.story ? <ResumeExperience /> : null}
      {show.story ? <EducationSection /> : null}
      {show.about ? <AboutSection /> : null}
      {special.enabled ? <SpecialEpisode section={special} /> : null}
      {show.contact ? <ContactSection /> : null}
    </>
  );
}
