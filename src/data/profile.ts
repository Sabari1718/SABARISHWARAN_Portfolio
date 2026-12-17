// Every value here is taken from Sabarishwaran's resume (public/resume).

/**
 * Legacy hero-photo paths (used only by the previous hero, src/components/home/hero/CinematicHero.tsx,
 * which is no longer rendered). The current portrait is src/data/portrait.ts.
 */
export const HERO_PHOTO = "/sabari-hero.png";
export const HERO_PHOTO_PLACEHOLDER = "/sabari-hero-placeholder.svg";

export const profile = {
  name: "Sabarishwaran S",
  shortName: "Sabarishwaran",
  /** Brand name used in page titles and meta tags. The <Logo /> renders it as a lowercase wordmark. */
  brand: "SABARI",
  title: "Flutter Developer | Full-Stack Developer",
  location: "Coimbatore, India",
  /** Shows the "OPEN TO WORK" badge in the hero and on the About card. */
  openToWork: true,
  /** Hero headline and description (also the meta description). */
  headline: "Building Digital Experiences.",
  description:
    "I build modern mobile applications and scalable digital experiences through clean engineering, thoughtful design and modern technologies.",
  /** Professional summary, verbatim from the resume. Used in the recruiter view (The Professional Story). */
  summary:
    "Flutter Developer with 1+ year of hands-on experience building and delivering production mobile applications using Flutter and Dart. Experienced in REST API integration, JWT authentication, secure token management, Riverpod, GetX, BLoC, and backend-connected mobile workflows. Hands-on experience with Google Maps, Firebase, real-time location, notifications, and production debugging, with practical exposure to Node.js backend integration. Also experienced in full-stack web development using Next.js, React, TypeScript, and MongoDB, with a focus on building scalable and user-friendly applications.",
  /** Short synopsis, one entry per line (used in the About section). */
  synopsis: [
    "Flutter developer who ships.",
    "From REST APIs and JWT auth to Play Store releases, I build fast, production-ready mobile apps and the full-stack backends behind them.",
  ],
  /** Rotating role line in the hero (2.5s each). */
  roles: ["Flutter Developer", "Full-Stack Developer", "REST API Builder", "Play Store Publisher"],
  genres: ["Flutter", "Full-Stack", "Mobile Apps", "REST APIs"],
  /** "Stack:" line in the hero — each item links to the Skills section. */
  heroStack: ["Riverpod", "GetX", "BLoC", "Node.js", "React"],
  experience: "1+ year",
  email: "sabarishwaran1718@gmail.com",
  github: "https://github.com/Sabari1718",
  githubHandle: "Sabari1718",
  linkedin: "https://www.linkedin.com/in/sabarishwaran-s-812438291",
  linkedinHandle: "sabarishwaran-s-812438291",
  resume: "/resume/Sabarishwaran-S-Resume.pdf",
  resumeFileName: "Sabarishwaran-S-Resume.pdf",
  /**
   * Personal photo (opening poster, hero and About). The components import it statically through
   * src/data/portrait.ts for sizing and blur placeholders; set this to null to show the abstract
   * monogram in the About frame instead.
   */
  photo: "/images/sabari-portrait.jpg" as string | null,
} as const;

export const hireMeHref = `mailto:${profile.email}?subject=${encodeURIComponent(
  "Opportunity for Sabarishwaran — Flutter / Full-Stack Developer",
)}`;

export function projectEnquiryHref(projectTitle: string) {
  return `mailto:${profile.email}?subject=${encodeURIComponent(`About your project: ${projectTitle}`)}`;
}

/** Meta / Open Graph description: the hero description, prefixed with the name and role. */
export const metaDescription = `${profile.name}, ${profile.title}. ${profile.description}`;
