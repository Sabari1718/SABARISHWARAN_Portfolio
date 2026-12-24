import type * as M from "@/generated/prisma/client";
import type { Collection, ProjectStatus } from "@/lib/types";
import type { ProjectAppearance, ProjectIcon, TextSegment } from "./project-config";
import type { LayoutSettings, MotionSettings, ThemeSettings } from "./site-config";
import type { SiteText } from "./site-text";
import type { SummarySettings } from "./summary";
import type { StrengthDetails } from "./strengths";

/*
 * THE CONTENT CONTRACT
 *
 * `DraftRecords`  — the CMS rows exactly as stored (the admin's working draft).
 * `SiteContent`   — what the public site renders, assembled from the records (src/lib/content/assemble.ts).
 *
 * The same assembly runs for: the published snapshot (stored as JSON at publish time), the draft preview, and the
 * built-in seed (src/lib/content/seed.ts, the original portfolio data, used before anything is published).
 */

// ───────────── records (database rows, minus bookkeeping columns) ─────────────

type Rec<T> = Omit<T, "updatedAt" | "createdAt">;

export interface DraftRecords {
  profile: Rec<M.Profile>;
  images: Rec<M.ProfileImage>[];
  intro: Rec<M.IntroSettings>;
  viewers: Rec<M.ProfileSelection>[];
  hero: Rec<M.HeroSettings>;
  navItems: Rec<M.NavigationItem>[];
  navSettings: Rec<M.NavigationSettings>;
  sections: Rec<M.SectionContent>[];
  special: Rec<M.SpecialSection>;
  episodes: Rec<M.SpecialEpisode>[];
  about: Rec<M.AboutContent>;
  aboutBlocks: Rec<M.AboutBlock>[];
  experience: Rec<M.Experience>[];
  education: Rec<M.Education>[];
  skillCategories: Rec<M.SkillCategory>[];
  skills: Rec<M.Skill>[];
  strengths: Rec<M.Strength>[];
  projects: Rec<M.Project>[];
  projectTechnologies: Rec<M.ProjectTechnology>[];
  projectMedia: Rec<M.ProjectMedia>[];
  certifications: Rec<M.Certification>[];
  resumes: Rec<M.Resume>[];
  resumeSettings: Rec<M.ResumeSettings>;
  social: Rec<M.SocialLink>[];
  contact: Rec<M.ContactSettings>;
  settings: Rec<M.WebsiteSettings>;
  seo: Rec<M.SEOSettings>;
}

// ───────────── media ─────────────

/** Shaped like Next.js `StaticImageData`, so it can be passed straight to <Image src={...} />. */
export interface MediaImage {
  id?: string;
  src: string;
  width: number;
  height: number;
  blurDataURL?: string;
  alt?: string;
}

export interface MediaFile {
  id?: string;
  src: string;
  mimeType: string;
  fileName: string;
  kind: "image" | "video" | "document";
  width?: number;
  height?: number;
  blurDataURL?: string;
}

export interface ImageSlotContent {
  key: string;
  label: string;
  /** the image for this location (null = nothing uploaded: the location shows its built-in fallback) */
  image: MediaImage | null;
  /** optional separate image for phones */
  mobile: MediaImage | null;
  alt: string;
  /** focal point in percent (object-position) */
  focusX: number;
  focusY: number;
}

// ───────────── site content ─────────────

export interface SectionCopy {
  eyebrow: string;
  title: string;
  accent: string;
  subtitle: string;
  description: string;
}

export interface ProfileContent {
  name: string;
  shortName: string;
  firstName: string;
  lastName: string;
  brand: string;
  /** "Flutter Developer | Full-Stack Developer" */
  title: string;
  primaryTitle: string;
  secondaryTitle: string;
  description: string;
  bio: string;
  summary: string;
  experience: string;
  location: string;
  email: string;
  phone: string;
  openToWork: boolean;
  availability: string;
  tagline: string;
  /* convenience copies of the matching social links ("" when not set) */
  github: string;
  githubHandle: string;
  linkedin: string;
  linkedinHandle: string;
}

export interface ResumeContent {
  url: string | null;
  fileName: string;
  label: string;
  visible: boolean;
}

export interface IntroContent {
  displayName: string;
  seriesMark: string;
  seriesLabel: string;
  title: string;
  designations: string[];
  playLabel: string;
  background: MediaFile | null;
  backgroundOpacity: number;
  textColor: string;
  accentColor: string;
  speed: number;
  scrollText: string;
  showScrollIndicator: boolean;
}

export interface ViewerProfileContent {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  short: string;
  start: string;
  focus: string;
  theme: { accent: string; accent2: string; tint: string; glow: string };
  /** built-in artwork key (sabari | recruiter | projects | creative) used when no image is uploaded */
  artwork: string;
  image: ImageSlotContent | null;
  background: MediaImage | null;
}

export interface HeroContent {
  name: string;
  primaryDesignation: string;
  secondaryDesignation: string;
  heading: string;
  headingAccent: string;
  description: string;
  experienceText: string;
  location: string;
  showAvailability: boolean;
  availabilityText: string;
  background: MediaImage | null;
  ctaText: string;
  ctaLink: string;
  showResume: boolean;
  resumeText: string;
  showSocial: boolean;
}

export interface NavItemContent {
  /** section id ("home", "projects", …) or "link" for a custom link */
  id: string;
  key: string;
  label: string;
  href: string;
  hint: string;
  icon: string;
  showInTabBar: boolean;
}

export interface NavContent {
  items: NavItemContent[];
  logoText: string;
  logo: MediaImage | null;
  showResumeButton: boolean;
  resumeButtonLabel: string;
  showProfileSwitcher: boolean;
  showSearch: boolean;
}

export interface AboutBlockContent {
  id: string;
  kind: string;
  title: string;
  body: string;
  icon: string;
}

export interface AboutContentData {
  eyebrow: string;
  heading: string;
  headingAccent: string;
  intro: string;
  shortBio: string;
  detailedBio: string;
  availabilityText: string;
  showContactCard: boolean;
  showStory: boolean;
  blocks: AboutBlockContent[];
}

export interface RoleContent {
  id: string;
  title: string;
  company: string;
  location: string;
  /** "Apr 2026 – Present" */
  period: string;
  current?: boolean;
  type: string;
  startDate: string;
  endDate: string;
  description: string;
  highlights: string[];
  technologies: string[];
  achievements: string[];
  logo: MediaImage | null;
  website: string;
  accentColor: string;
}

export interface EducationContent {
  id: string;
  degree: string;
  institution: string;
  period: string;
  location: string;
  score: string;
  startDate: string;
  endDate: string;
  description: string;
  details: string[];
  specialization: string;
  website: string;
  logo: MediaImage | null;
  /** the college photograph (admin → Education → College photo); alt is always set */
  photo: MediaImage | null;
  /** CSS object-position for the photo ("" = centred) */
  photoPosition: string;
  /** attribution for a photo that is not the owner’s own */
  photoCredit: { text: string; href: string } | null;
}

export interface SkillItemContent {
  name: string;
  label: string;
  icon: string;
}

export interface SkillCategoryContent {
  id: string;
  title: string;
  tagline: string;
  color: string;
  icon: string;
  /** canonical technology names, in order */
  skills: string[];
  items: SkillItemContent[];
}

export interface StrengthContent {
  id: string;
  title: string;
  description: string;
  visual: string;
  icon: string;
  category: string;
  /** coloured title parts (JSON), "" = none */
  accent: string;
  details: StrengthDetails;
}

export type ProjectLinkKind = "github" | "live" | "playstore" | "appstore" | "video" | "docs" | "custom";

/** The project's Google Play listing — only when it is published there and the address is an official listing. */
export interface ProjectPlayContent {
  href: string;
  /** accessible name of the official badge (the badge artwork itself is Google's) */
  label: string;
  /** show the badge beside the project's buttons (the status badge links to the listing either way) */
  button: boolean;
}

export interface ProjectLinkContent {
  kind: ProjectLinkKind;
  label: string;
  href: string;
  /** button colour chosen in the admin ("" = the design's) */
  color?: string;
}

export interface ProjectImageContent {
  src: MediaImage;
  alt: string;
  caption: string;
  /** CSS object-position from the image's focal point ("" = centred) */
  position?: string;
}

export type ProjectArtContent =
  | { kind: "cover"; image: MediaImage; alt: string; position?: string }
  | { kind: "device"; image: MediaImage; alt: string; logo?: MediaImage }
  | { kind: "emblem"; logo?: MediaImage; icon?: ProjectIcon };

export interface ProjectContent {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  category: string;
  platform: string;
  status: ProjectStatus;
  summary: string;
  overview: string;
  problem?: string;
  solution?: string;
  features?: string[];
  stack: string[];
  development?: string[];
  links: ProjectLinkContent[];
  play?: ProjectPlayContent | null;
  gallery: ProjectImageContent[];
  /** the title in coloured parts (always at least one part) */
  titleSegments: TextSegment[];
  appearance: ProjectAppearance;
  /** an uploaded demo video, played on the project page */
  video: { file: MediaFile; poster: MediaImage | null } | null;
  contribution?: string;
  challenges?: string[];
  outcomes?: string[];
  screenshots: { mobile: ProjectImageContent[]; desktop: ProjectImageContent[] };
  thumbnail: MediaImage | null;
  collections: Collection["id"][];
  theme: { accent: string; from: string; to: string };
  art: ProjectArtContent;
  heroImage?: { src: MediaImage; alt: string; position?: string };
  featured: boolean;
  startDate: string;
  completionDate: string;
}

export interface CertificationContent {
  id: string;
  kind: string;
  title: string;
  issuer: string;
  issueDate: string;
  /** "Mar 2026" */
  date: string;
  description: string;
  image: MediaImage | null;
  verificationUrl: string;
}

export interface SocialLinkContent {
  id: string;
  platform: string;
  label: string;
  url: string;
  handle: string;
  icon: MediaImage | null;
  showInHero: boolean;
  showInFooter: boolean;
  showInContact: boolean;
}

export interface ContactContent {
  eyebrow: string;
  heading: string;
  headingAccent: string;
  description: string;
  buttonText: string;
  emailSubject: string;
  showPhone: boolean;
  showLocation: boolean;
  portfolioUrl: string;
  /** mailto: link of the main contact button */
  hireHref: string;
}

export interface SettingsContent {
  siteTitle: string;
  siteDescription: string;
  favicon: MediaImage | null;
  logo: MediaImage | null;
  defaultImage: MediaImage | null;
  colors: { primary: string; secondary: string; accent: string; background: string };
  footerText: string;
  copyrightText: string;
  footerCredit: string;
  showScrollCue: boolean;
  scrollCueText: string;
  cursorEnabled: boolean;
  reduceMotion: boolean;
  sections: { projects: boolean; skills: boolean; story: boolean; about: boolean; contact: boolean };
  maintenanceMode: boolean;
  maintenanceMessage: string;
  theme: ThemeSettings;
  motion: MotionSettings;
  layout: LayoutSettings;
  summary: SummarySettings;
}

export interface SeoContent {
  title: string;
  titleTemplate: string;
  description: string;
  keywords: string[];
  ogTitle: string;
  ogDescription: string;
  ogImage: MediaImage | null;
  twitterCard: "summary" | "summary_large_image";
  robotsIndex: boolean;
}

export interface SiteContent {
  meta: { source: "seed" | "published" | "draft"; version: number; publishedAt: string | null };
  profile: ProfileContent;
  images: Record<string, ImageSlotContent>;
  intro: IntroContent;
  gate: { heading: string; subtitle: string; profiles: ViewerProfileContent[] };
  hero: HeroContent;
  nav: NavContent;
  sections: Record<string, SectionCopy>;
  special: DraftRecords["special"] & { curated?: boolean; cards: (DraftRecords["episodes"][number] & { poster: MediaImage | null; detail: MediaImage | null })[] };
  about: AboutContentData;
  experience: RoleContent[];
  education: EducationContent[];
  /** universe = MY SKILL UNIVERSE; story = Technical Skills groups; core = the "core stack" spotlight (core, orbit-inner, orbit-outer) */
  skills: { universe: SkillCategoryContent[]; story: SkillCategoryContent[]; core: SkillCategoryContent[] };
  strengths: StrengthContent[];
  projects: ProjectContent[];
  certifications: CertificationContent[];
  resume: ResumeContent;
  social: SocialLinkContent[];
  contact: ContactContent;
  settings: SettingsContent;
  seo: SeoContent;
  /** the fixed interface words (button labels, small captions), the owner's where changed */
  text: SiteText;
}

/** Resolves a stored media id (or a "seed:<public path>" reference) to a file. */
export type MediaResolver = (id: string | null | undefined) => MediaFile | null;

/**
 * What the shared project components (posters, cards, art, hero, gallery) need. Both the CMS content
 * (ProjectContent) and the original data objects (src/data/projects.ts, still used by legacy components) fit it.
 */
type ProjectExtras = "id" | "screenshots" | "thumbnail" | "featured" | "startDate" | "completionDate" | "titleSegments" | "appearance" | "video" | "contribution" | "challenges" | "outcomes";
export type ProjectView = Omit<ProjectContent, ProjectExtras> & Partial<Pick<ProjectContent, ProjectExtras>>;
