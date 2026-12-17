import type { SectionId } from "@/components/layout/nav-items";

/*
 * "Who's exploring?" viewer profiles.
 * Every profile opens the SAME verified portfolio — a profile changes where the visitor starts, which
 * navigation item is emphasised and the colour identity of its card. No profile has its own facts, roles or achievements.
 */

export type ViewerId = "sabari" | "recruiter" | "projects" | "creative";

export interface ViewerProfile {
  id: ViewerId;
  name: string;
  subtitle: string;
  description: string;
  /** Section the portfolio opens at after this profile is chosen. */
  start: SectionId;
  /** Navigation item highlighted for this profile. */
  focus: SectionId;
  /** Short label for the navbar switcher, e.g. "Viewing as Recruiter". */
  short: string;
  /** Colour identity of the profile card: accent, highlight, deep background tint, glow. */
  theme: { accent: string; accent2: string; tint: string; glow: string };
}

export const viewerProfiles: ViewerProfile[] = [
  {
    id: "sabari",
    name: "SABARI",
    subtitle: "The Developer",
    description: "Explore my complete developer journey.",
    start: "home",
    focus: "home",
    short: "Sabari",
    theme: { accent: "#E50924", accent2: "#FF3348", tint: "#3A0710", glow: "rgba(229, 9, 36, 0.55)" },
  },
  {
    id: "recruiter",
    name: "RECRUITER",
    subtitle: "Professional Overview",
    description: "Experience, skills, resume and achievements.",
    start: "experience",
    focus: "experience",
    short: "Recruiter",
    theme: { accent: "#D3D7DE", accent2: "#F4F6F9", tint: "#1E2125", glow: "rgba(214, 220, 230, 0.32)" },
  },
  {
    id: "projects",
    name: "PROJECTS",
    subtitle: "Built with Code",
    description: "Discover my mobile and full-stack applications.",
    start: "projects",
    focus: "projects",
    short: "Projects",
    theme: { accent: "#2E7CFF", accent2: "#5CC8FF", tint: "#0A1733", glow: "rgba(46, 124, 255, 0.5)" },
  },
  {
    id: "creative",
    name: "CREATIVE",
    subtitle: "Beyond Development",
    description: "My interests, creativity and technical journey.",
    start: "about",
    focus: "about",
    short: "Creative",
    theme: { accent: "#8B5CF6", accent2: "#C084FC", tint: "#1E0B3D", glow: "rgba(139, 92, 246, 0.5)" },
  },
];

export function getViewerProfile(id: string | null | undefined): ViewerProfile | undefined {
  return viewerProfiles.find((p) => p.id === id);
}
