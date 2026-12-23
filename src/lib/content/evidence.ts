import { skillMatcher } from "./skill-match";
import type { ProjectContent, SiteContent } from "./types";

export interface SkillEvidence {
  projects: ProjectContent[];
  companies: string[];
  onResume: boolean;
}

/**
 * Where a technology is actually used, read from the content itself: projects (stack + build notes) and roles
 * (title + responsibilities). "On the resume" = listed in the Technical Skills groups.
 */
export function createEvidence(content: Pick<SiteContent, "projects" | "experience" | "skills">) {
  const resume = new Set(content.skills.story.flatMap((c) => c.skills));
  const memo = new Map<string, SkillEvidence>();
  return (skill: string): SkillEvidence => {
    const hit = memo.get(skill);
    if (hit) return hit;
    const re = skillMatcher(skill);
    const projects = content.projects.filter((p) => [...p.stack, ...(p.development ?? [])].some((t) => re.test(t)));
    const companies = [
      ...new Set(content.experience.filter((r) => [r.title, ...r.highlights, ...r.technologies].some((t) => re.test(t))).map((r) => r.company)),
    ];
    const evidence = { projects, companies, onResume: resume.has(skill) };
    memo.set(skill, evidence);
    return evidence;
  };
}

export type EvidenceLookup = ReturnType<typeof createEvidence>;
