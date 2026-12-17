import type { SkillGroup } from "@/lib/types";

export const skillGroups: SkillGroup[] = [
  {
    id: "mobile",
    title: "Flutter & Mobile",
    description: "Cross-platform apps with clean architecture and predictable state.",
    skills: ["Flutter", "Dart", "Riverpod", "GetX", "BLoC"],
  },
  {
    id: "frontend",
    title: "Frontend",
    description: "Responsive, component-driven interfaces for the web.",
    skills: ["HTML", "CSS", "JavaScript", "React", "Next.js", "TypeScript"],
  },
  {
    id: "backend",
    title: "Backend",
    description: "APIs and server logic that mobile and web clients rely on.",
    skills: ["Node.js", "Express.js", "REST APIs"],
  },
  {
    id: "database",
    title: "Database",
    description: "Relational and document data modelling.",
    skills: ["MySQL", "MongoDB", "PostgreSQL"],
  },
  {
    id: "tools",
    title: "Tools",
    description: "The everyday toolkit for building, testing and shipping.",
    skills: ["Git", "GitHub", "Android Studio", "VS Code", "Postman"],
  },
];


/** Slim tech marquee under the hero. Every entry also appears in skillGroups above. */
export const marqueeSkills = ["Flutter", "Dart", "Riverpod", "GetX", "BLoC", "React", "Next.js", "Node.js", "MySQL", "MongoDB", "PostgreSQL", "Git"];

/* ============================================================
   Skill Universe (home page, "MY SKILL UNIVERSE")
   Categories and technologies come from the resume's Technical Skills plus the technologies
   listed in the portfolio brief. No proficiency levels or percentages — each card instead shows
   real evidence: the projects (src/data/projects.ts) and roles (src/data/experience.ts) that use it.
   ============================================================ */

export interface SkillCategory {
  id: string;
  title: string;
  tagline: string;
  skills: string[];
}

export const skillUniverse: SkillCategory[] = [
  {
    id: "mobile",
    title: "Mobile Development",
    tagline: "Cross-platform Flutter apps, from maps and real-time location to Google Play releases.",
    skills: ["Flutter", "Dart", "Android Studio", "Dio", "Google Maps", "Geolocator"],
  },
  {
    id: "languages",
    title: "Languages",
    tagline: "The languages I write across mobile, web and data.",
    skills: ["Dart", "JavaScript", "TypeScript", "SQL", "HTML", "CSS"],
  },
  {
    id: "frontend",
    title: "Frontend",
    tagline: "Responsive, component-driven interfaces for the web.",
    skills: ["React", "Next.js", "Tailwind CSS", "HTML", "CSS"],
  },
  {
    id: "backend",
    title: "Backend",
    tagline: "APIs, authentication and server logic that mobile and web clients rely on.",
    skills: ["Node.js", "Express.js", "REST APIs", "JWT", "JSON"],
  },
  {
    id: "state",
    title: "State Management",
    tagline: "Predictable, testable state for Flutter apps.",
    skills: ["Riverpod", "GetX", "BLoC", "Provider"],
  },
  {
    id: "databases",
    title: "Databases",
    tagline: "Relational and document data, plus realtime services.",
    skills: ["MongoDB", "MySQL", "PostgreSQL", "Firebase"],
  },
  {
    id: "tools",
    title: "Tools & Infrastructure",
    tagline: "The everyday toolkit for building, testing and shipping.",
    skills: ["Git", "GitHub", "Postman", "VS Code", "Vercel", "Cloudinary"],
  },
];

/** "Technical Skills" exactly as grouped on the resume (shown in The Professional Story). */
export const resumeSkillGroups: { title: string; skills: string[] }[] = [
  { title: "Mobile Development", skills: ["Flutter", "Dart", "Android Studio"] },
  { title: "Backend & APIs", skills: ["Node.js", "REST APIs", "JWT", "Dio", "JSON", "SQL"] },
  { title: "State Management", skills: ["GetX", "BLoC", "Riverpod", "Provider"] },
  { title: "Database & Services", skills: ["MongoDB", "Firebase", "Google Maps", "Geolocator"] },
  { title: "Tools", skills: ["Git", "GitHub", "Postman"] },
  { title: "Web Development", skills: ["Next.js", "React", "TypeScript", "HTML", "CSS", "Tailwind CSS"] },
];
