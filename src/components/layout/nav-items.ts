import {
  Award,
  Briefcase,
  Clapperboard,
  Cpu,
  FileText,
  Globe,
  GraduationCap,
  Home,
  Link2,
  Mail,
  Sparkles,
  Star,
  User,
  type LucideIcon,
} from "lucide-react";

export type SectionId = "home" | "projects" | "skills" | "experience" | "education" | "about" | "special-episode" | "contact";

export interface NavItem {
  id: SectionId;
  label: string;
  icon: LucideIcon;
  /** Short line shown in the command palette. */
  hint: string;
  /** Icon micro-animation on hover (classes keyed to the link's `group/nav`). */
  iconHover: string;
}

/**
 * The home-page sections, in page order (the page renders them in this same order). Since the CMS, the live navigation comes from the database (admin → Navigation);
 * this list seeds it (src/lib/content/seed.ts) and is still read by the legacy components.
 */
export const navItems: NavItem[] = [
  { id: "home", label: "Home", icon: Home, hint: "Back to the top", iconHover: "group-hover/nav:-translate-y-0.5 group-hover/nav:scale-110" },
  { id: "projects", label: "Projects", icon: Clapperboard, hint: "Sabari Originals — the numbered project posters", iconHover: "group-hover/nav:-rotate-12 group-hover/nav:scale-110" },
  { id: "skills", label: "Skills", icon: Cpu, hint: "My Skill Universe, Technical Skills and What I Bring", iconHover: "group-hover/nav:rotate-90" },
  { id: "experience", label: "Experience", icon: Briefcase, hint: "Work history — roles, dates and responsibilities", iconHover: "group-hover/nav:-translate-y-0.5 group-hover/nav:rotate-6" },
  { id: "education", label: "Education", icon: GraduationCap, hint: "Degrees — B.Sc. Computer Science and MCA", iconHover: "group-hover/nav:-translate-y-0.5" },
  { id: "about", label: "About", icon: User, hint: "The pilot — who I am and how I work", iconHover: "group-hover/nav:scale-125" },
  { id: "contact", label: "Contact", icon: Mail, hint: "Email, LinkedIn and resume", iconHover: "group-hover/nav:-rotate-12 group-hover/nav:scale-110" },
];

/** The five destinations in the mobile bottom tab bar (seed for the CMS "show in tab bar" switches). */
export const tabBarIds: SectionId[] = ["home", "projects", "skills", "about", "contact"];

/** Home-page sections a navigation item can scroll to (anything else is a plain link). */
export const SECTION_IDS: SectionId[] = ["home", "projects", "skills", "experience", "education", "about", "special-episode", "contact"];

/** Icons a navigation item can use (admin → Navigation), with each one's hover micro-animation. */
export const NAV_ICONS: Record<string, { icon: LucideIcon; hover: string }> = {
  Home: { icon: Home, hover: "group-hover/nav:-translate-y-0.5 group-hover/nav:scale-110" },
  Clapperboard: { icon: Clapperboard, hover: "group-hover/nav:-rotate-12 group-hover/nav:scale-110" },
  Cpu: { icon: Cpu, hover: "group-hover/nav:rotate-90" },
  Briefcase: { icon: Briefcase, hover: "group-hover/nav:-translate-y-0.5 group-hover/nav:rotate-6" },
  User: { icon: User, hover: "group-hover/nav:scale-125" },
  Mail: { icon: Mail, hover: "group-hover/nav:-rotate-12 group-hover/nav:scale-110" },
  GraduationCap: { icon: GraduationCap, hover: "group-hover/nav:-translate-y-0.5" },
  Award: { icon: Award, hover: "group-hover/nav:scale-110" },
  FileText: { icon: FileText, hover: "group-hover/nav:-translate-y-0.5" },
  Star: { icon: Star, hover: "group-hover/nav:rotate-12 group-hover/nav:scale-110" },
  Sparkles: { icon: Sparkles, hover: "group-hover/nav:scale-110" },
  Globe: { icon: Globe, hover: "group-hover/nav:rotate-12" },
  Link: { icon: Link2, hover: "group-hover/nav:-rotate-12" },
};

export function navIcon(name: string) {
  return NAV_ICONS[name] ?? NAV_ICONS.Link;
}

/** True when the item scrolls to a section of the home page (rather than linking somewhere else). */
export function isSectionLink(item: { id: string; href: string }): boolean {
  return (SECTION_IDS as string[]).includes(item.id) && (item.href === "/" || item.href === `/#${item.id}`);
}
