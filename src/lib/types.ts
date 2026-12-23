import type { StaticImageData } from "next/image";

export type CollectionId = "featured" | "flutter" | "fullstack" | "published";

export interface Collection {
  id: CollectionId;
  title: string;
  description: string;
}

export type ProjectLinkKind = "github" | "live" | "playstore";

export interface ProjectLink {
  kind: ProjectLinkKind;
  label: string;
  href: string;
}

export interface ProjectImage {
  src: StaticImageData;
  alt: string;
  caption: string;
}

/**
 * How the poster artwork for a project is composed.
 * - cover:  a real image fills the whole frame.
 * - device: brand gradient + a real app visual shown inside a device frame.
 * - emblem: brand gradient + a logo image or an icon, no app visuals.
 */
export type ProjectArt =
  | { kind: "cover"; image: StaticImageData; alt: string; position?: string }
  | { kind: "device"; image: StaticImageData; alt: string; logo?: StaticImageData }
  | { kind: "emblem"; logo?: StaticImageData; icon?: "briefcase" | "land" | "bus" };

export interface ProjectTheme {
  /** Accent used for glows and highlights in the project artwork (art direction, not a brand claim). */
  accent: string;
  /** Two-stop gradient used behind poster artwork. */
  from: string;
  to: string;
}

export type ProjectStatus = "Live on Google Play" | "Live on the web" | "Web Live — Mobile App Release Pending" | "Developed — Play Store Release Pending" | "In development" | "Portfolio project";

export interface Project {
  slug: string;
  title: string;
  tagline: string;
  category: string;
  platform: "Android" | "Mobile" | "Web";
  status: ProjectStatus;
  /** One or two sentences shown on cards. */
  summary: string;
  overview: string;
  problem?: string;
  solution?: string;
  features?: string[];
  stack: string[];
  development?: string[];
  links: ProjectLink[];
  gallery: ProjectImage[];
  collections: CollectionId[];
  theme: ProjectTheme;
  art: ProjectArt;
  /** Optional detailed hero background (falls back to the poster art). */
  heroImage?: { src: StaticImageData; alt: string };
}

export interface SkillGroup {
  id: string;
  title: string;
  description: string;
  skills: string[];
}

export interface Role {
  title: string;
  company: string;
  location: string;
  period: string;
  current?: boolean;
  type: "Full-time" | "Internship";
  highlights: string[];
}

export interface Education {
  degree: string;
  institution: string;
  period: string;
  location: string;
  score: string;
}
