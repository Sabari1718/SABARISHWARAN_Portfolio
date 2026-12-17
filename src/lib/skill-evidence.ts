import { projects } from "@/data/projects";
import { roles } from "@/data/experience";
import type { Project } from "@/lib/types";

/** Technical skills exactly as listed on the resume (public/resume). */
const resumeSkills = new Set([
  "Flutter", "Dart", "Android Studio", "Node.js", "REST APIs", "JWT", "Dio", "JSON", "SQL", "GetX", "BLoC", "Riverpod",
  "Provider", "MongoDB", "Firebase", "Google Maps", "Geolocator", "Git", "GitHub", "Postman", "Next.js", "React",
  "TypeScript", "HTML", "CSS", "Tailwind CSS",
]);

/** Extra spellings used in project/role text. */
const aliases: Record<string, string[]> = {
  "REST APIs": ["REST API", "REST APIs"],
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Case-sensitive whole-word matcher ("Provider" must not match "service providers"). */
function matcher(skill: string) {
  const names = aliases[skill] ?? [skill];
  return new RegExp(`(^|[^A-Za-z0-9])(${names.map(escape).join("|")})(?![A-Za-z0-9])`);
}

export interface SkillEvidence {
  projects: Project[];
  companies: string[];
  onResume: boolean;
}

/** Where a technology is actually used: projects (stack + build notes) and roles (title + highlights). */
export function skillEvidence(skill: string): SkillEvidence {
  const re = matcher(skill);
  const usedIn = projects.filter((p) => [...p.stack, ...(p.development ?? [])].some((t) => re.test(t)));
  const companies = roles
    .filter((r) => [r.title, ...r.highlights].some((t) => re.test(t)))
    .map((r) => r.company);
  return { projects: usedIn, companies: [...new Set(companies)], onResume: resumeSkills.has(skill) };
}
