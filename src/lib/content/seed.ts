import { specialDefaults, episodeDefaults } from "@/lib/content/special";
import type { StaticImageData } from "next/image";
import { campusPhotoFor, campusPhotos } from "@/data/campus";
import { capabilities, education, roles } from "@/data/experience";
import { profile } from "@/data/profile";
import { viewerProfiles } from "@/data/profiles";
import { projects } from "@/data/projects";
import { resumeSkillGroups, skillUniverse } from "@/data/skills";
import { navItems, tabBarIds } from "@/components/layout/nav-items";
import { skillEvidence } from "@/lib/skill-evidence";
import { strengthVisual } from "./assemble";
import { parsePeriod } from "./text";
import type { DraftRecords, MediaFile } from "./types";

import portraitImage from "../../../public/images/sabari-portrait.jpg";
import portraitCutoutImage from "../../../public/images/sabari-portrait-cutout.png";
import roadbuddyPoster from "../../../public/images/projects/roadbuddy-poster.jpg";
import roadbuddyApp from "../../../public/images/projects/roadbuddy-app.jpg";
import roadbuddyLogo from "../../../public/images/projects/roadbuddy-logo.png";
import partnerApp from "../../../public/images/projects/roadbuddy-partner-app.jpg";
import partnerLogo from "../../../public/images/projects/roadbuddy-partner-logo.png";
import kaashtaCard from "../../../public/images/projects/kaashta-card.jpg";
import kaashtaBanner from "../../../public/images/projects/kaashta-banner.jpg";
import kaashtaWorkshop from "../../../public/images/projects/kaashta-workshop.jpg";
import easygoIcon from "../../../public/images/projects/easygo-icon.jpg";

/*
 * THE ORIGINAL PORTFOLIO, AS CMS RECORDS.
 *
 * Built from the existing data files (src/data/*) — nothing is retyped or invented — and used twice:
 *   1. the one-time import into the database (admin → Dashboard → "Import current portfolio"), and
 *   2. as the site's content until the first publish (so the public site looks exactly as before).
 * Images are referenced as "seed:<path under public/>"; the import uploads those very files into the media library.
 */

const seedImages: Record<string, StaticImageData> = {
  "images/sabari-portrait.jpg": portraitImage,
  "images/sabari-portrait-cutout.png": portraitCutoutImage,
  "images/projects/roadbuddy-poster.jpg": roadbuddyPoster,
  "images/projects/roadbuddy-app.jpg": roadbuddyApp,
  "images/projects/roadbuddy-logo.png": roadbuddyLogo,
  "images/projects/roadbuddy-partner-app.jpg": partnerApp,
  "images/projects/roadbuddy-partner-logo.png": partnerLogo,
  "images/projects/kaashta-card.jpg": kaashtaCard,
  "images/projects/kaashta-banner.jpg": kaashtaBanner,
  "images/projects/kaashta-workshop.jpg": kaashtaWorkshop,
  "images/projects/easygo-icon.jpg": easygoIcon,
  ...Object.fromEntries(campusPhotos.map((c) => [c.path, c.image])),
};
const RESUME_PATH = "resume/Sabarishwaran-S-Resume.pdf";

/** The public/ file behind a statically imported image (by identity, as src/data/projects.ts imports the same files). */
function seedRef(image: StaticImageData | undefined): string | null {
  if (!image) return null;
  const hit = Object.entries(seedImages).find(([, data]) => data === image || data.src === image.src);
  return hit ? `seed:${hit[0]}` : null;
}

export const SEED_PREFIX = "seed:";

/** Files the seed refers to: public path → how to read it (used by the import). */
export function seedFiles(): { path: string; mimeType: string; image?: StaticImageData }[] {
  return [
    ...Object.entries(seedImages).map(([path, image]) => ({ path, mimeType: path.endsWith(".png") ? "image/png" : "image/jpeg", image })),
    { path: RESUME_PATH, mimeType: "application/pdf" },
  ];
}

/** Resolves "seed:<path>" while nothing is published (static imports keep Next.js image sizing + blur). */
export function resolveSeedMedia(id: string | null | undefined): MediaFile | null {
  if (!id?.startsWith(SEED_PREFIX)) return null;
  const path = id.slice(SEED_PREFIX.length);
  const image = seedImages[path];
  if (image) {
    return {
      id,
      src: image.src,
      width: image.width,
      height: image.height,
      blurDataURL: image.blurDataURL,
      mimeType: path.endsWith(".png") ? "image/png" : "image/jpeg",
      fileName: path.split("/").pop() ?? path,
      kind: "image",
    };
  }
  if (path === RESUME_PATH) return { id, src: `/${RESUME_PATH}`, mimeType: "application/pdf", fileName: profile.resumeFileName, kind: "document" };
  return null;
}

/* ---------- derived lines, computed exactly as the components computed them before the CMS ---------- */

const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const uniq = (xs: string[]) => [...new Set(xs)];
const titlesUsing = (skill: string) => skillEvidence(skill).projects.map((p) => p.title);
const sentence = (parts: string[]) => {
  const s = parts.filter(Boolean).join("; ");
  return s ? `${s}.` : "";
};

function strengthDetail(visual: string): string {
  const stateRoles = uniq([...skillEvidence("GetX").companies, ...skillEvidence("BLoC").companies]);
  const debugAt = roles.filter((r) => r.highlights.some((h) => /debugging|production issue/i.test(h))).map((r) => r.company);
  const bugFixAt = roles.filter((r) => !debugAt.includes(r.company) && r.highlights.some((h) => /\bbugs?\b/i.test(h))).map((r) => r.company);
  switch (visual) {
    case "app":
      // kept live with tokens: the counts follow the projects
      return "{FlutterProjects} Flutter projects, {flutterplay_word} of them live on Google Play.";
    case "api":
      return "Complete GET, POST, PUT and DELETE flows, with structured error handling and loading states.";
    case "jwt":
      return "Secure token storage, session management and automatic token refresh.";
    case "state":
      return sentence([stateRoles.length ? `GetX and BLoC at ${list(stateRoles)}` : "", titlesUsing("Riverpod").length ? `Riverpod in ${list(titlesUsing("Riverpod"))}` : ""]);
    case "db":
      return sentence([titlesUsing("MongoDB").length ? `MongoDB in ${list(titlesUsing("MongoDB"))}` : "", titlesUsing("Firebase").length ? `Firebase in ${list(titlesUsing("Firebase"))}` : ""]);
    case "debug":
      return sentence([debugAt.length ? `Production issue resolution in a live app at ${list(debugAt)}` : "", bugFixAt.length ? `bug fixes at ${list(bugFixAt)}` : ""]);
    case "play":
      return "{play_titles} — all live on Google Play.";
    default:
      return "";
  }
}

/** How the resume groups were presented in The Professional Story (tone, icon, blurb). */
const tagline = (id: string) => skillUniverse.find((c) => c.id === id)?.tagline ?? "";
const storyLooks: Record<string, { key: string; title?: string; icon: string; color: string; blurb: string }> = {
  "Mobile Development": { key: "mobile", icon: "Smartphone", color: "#ff2d46", blurb: tagline("mobile") },
  "Backend & APIs": { key: "backend", icon: "ServerCog", color: "#ff7a45", blurb: tagline("backend") },
  "State Management": { key: "state", icon: "Workflow", color: "#ff4f9a", blurb: tagline("state") },
  "Database & Services": { key: "data", icon: "Database", color: "#f5b14c", blurb: "Document data and Firebase services, plus maps and device location." },
  Tools: { key: "tools", title: "Tools & Development", icon: "Wrench", color: "#c7ccd6", blurb: tagline("tools") },
  "Web Development": { key: "web", icon: "Globe", color: "#a78bfa", blurb: tagline("frontend") },
};

const navIcon: Record<string, string> = { home: "Home", projects: "Clapperboard", skills: "Cpu", experience: "Briefcase", about: "User", contact: "Mail" };

/* ---------- the records ---------- */

export function seedRecords(): DraftRecords {
  const resumeSkills = resumeSkillGroups.flatMap((g) => g.skills);
  const name = profile.name; // "Sabarishwaran S"
  const [firstName, ...rest] = name.split(" ");
  const [primaryTitle, secondaryTitle] = profile.title.split(/\s*\|\s*/);

  const skillCategories: DraftRecords["skillCategories"] = [];
  const skills: DraftRecords["skills"] = [];
  skillUniverse.forEach((c, i) => {
    const id = `seed-universe-${c.id}`;
    skillCategories.push({ id, placement: "universe", key: c.id, title: c.title, description: c.tagline, color: "", icon: "", enabled: true, sortOrder: i });
    c.skills.forEach((s, j) => skills.push({ id: `${id}-${j}`, categoryId: id, name: s, label: "", icon: "", enabled: true, sortOrder: j }));
  });
  // the "core stack" spotlight of Technical Skills: the core pair and the Flutter toolset orbiting it
  [
    { key: "core", title: "Core stack", skills: ["Flutter", "Dart"] },
    { key: "orbit-inner", title: "Inner orbit", skills: ["Riverpod", "GetX", "BLoC", "Provider"] },
    { key: "orbit-outer", title: "Outer orbit", skills: ["Dio", "Firebase", "Google Maps", "Android Studio"] },
  ].forEach((c, i) => {
    const id = `seed-core-${c.key}`;
    skillCategories.push({ id, placement: "core", key: c.key, title: c.title, description: "", color: "", icon: "", enabled: true, sortOrder: i });
    c.skills.forEach((s, j) => skills.push({ id: `${id}-${j}`, categoryId: id, name: s, label: "", icon: "", enabled: true, sortOrder: j }));
  });
  resumeSkillGroups.forEach((g, i) => {
    const look = storyLooks[g.title] ?? { key: `group-${i}`, icon: "", color: "", blurb: "" };
    const id = `seed-story-${look.key}`;
    skillCategories.push({ id, placement: "story", key: look.key, title: look.title ?? g.title, description: look.blurb, color: look.color, icon: look.icon, enabled: true, sortOrder: i });
    g.skills.forEach((s, j) => skills.push({ id: `${id}-${j}`, categoryId: id, name: s, label: "", icon: "", enabled: true, sortOrder: j }));
  });

  const projectTechnologies: DraftRecords["projectTechnologies"] = [];
  const projectMedia: DraftRecords["projectMedia"] = [];
  const projectRows: DraftRecords["projects"] = projects.map((p, i) => {
    const id = `seed-project-${p.slug}`;
    p.stack.forEach((t, j) => projectTechnologies.push({ id: `${id}-tech-${j}`, projectId: id, name: t, sortOrder: j }));
    let order = 0;
    const addMedia = (image: StaticImageData | undefined, role: string, alt = "", caption = "") => {
      const ref = seedRef(image);
      if (ref) projectMedia.push({ id: `${id}-${role}-${order}`, projectId: id, mediaId: ref, role, alt, caption, focusX: 50, focusY: 50, sortOrder: order++ });
    };
    if (p.art.kind === "cover") addMedia(p.art.image, "art", p.art.alt);
    if (p.art.kind === "device") {
      addMedia(p.art.image, "art", p.art.alt);
      addMedia(p.art.logo, "logo");
    }
    if (p.art.kind === "emblem") addMedia(p.art.logo, "logo");
    if (p.heroImage) addMedia(p.heroImage.src, "banner", p.heroImage.alt);
    p.gallery.forEach((g) => addMedia(g.src, "gallery", g.alt, g.caption));
    const link = (kind: string) => p.links.find((l) => l.kind === kind)?.href ?? "";
    return {
      id,
      slug: p.slug,
      title: p.title,
      tagline: p.tagline,
      category: p.category,
      platform: p.platform,
      status: p.status,
      summary: p.summary,
      overview: p.overview,
      problem: p.problem ?? "",
      solution: p.solution ?? "",
      features: p.features ?? [],
      development: p.development ?? [],
      demoUrl: link("live"),
      githubUrl: link("github"),
      playStoreUrl: link("playstore"),
      appStoreUrl: "",
      accent: p.theme.accent,
      themeFrom: p.theme.from,
      themeTo: p.theme.to,
      artKind: p.art.kind,
      artIcon: p.art.kind === "emblem" ? (p.art.icon ?? "") : "",
      artPosition: p.art.kind === "cover" ? (p.art.position ?? "") : "",
      startDate: "",
      completionDate: "",
      titleSegments: [],
      appearance: {},
      linkSettings: {},
      customLinks: [],
      contribution: "",
      challenges: [],
      outcomes: [],
      featured: p.collections.includes("featured"),
      published: true,
      sortOrder: i,
    };
  });

  return {
    profile: {
      id: "main",
      fullName: name,
      displayName: profile.shortName,
      firstName,
      lastName: rest.join(" "),
      brand: profile.brand,
      title: primaryTitle ?? profile.title,
      secondaryTitle: secondaryTitle ?? "",
      shortIntro: profile.description,
      bio: "",
      summary: profile.summary,
      experience: profile.experience,
      location: profile.location,
      email: profile.email,
      phone: "",
      openToWork: profile.openToWork,
      availability: "Open to work",
      tagline: "",
    },
    images: [
      { key: "intro", label: "Opening screen portrait", description: "The photograph in the series opening, under the name. A cut-out PNG with a transparent background works best.", ref: "images/sabari-portrait-cutout.png", fx: 50, fy: 50 },
      { key: "hero", label: "Hero portrait", description: "The large photograph on the home page.", ref: "images/sabari-portrait.jpg", fx: 48, fy: 22 },
      { key: "about", label: "About Me portrait", description: "The framed photograph in the About section.", ref: "images/sabari-portrait.jpg", fx: 47, fy: 22 },
      { key: "profile:sabari", label: "Profile card — Sabari", description: "The picture on the SABARI card of the profile screen (and the small navbar avatar).", ref: "images/sabari-portrait.jpg", fx: 47, fy: 26 },
      { key: "profile:recruiter", label: "Profile card — Recruiter", description: "Empty = the built-in recruiter artwork.", ref: null, fx: 50, fy: 30 },
      { key: "profile:projects", label: "Profile card — Projects", description: "Empty = the built-in projects artwork.", ref: null, fx: 50, fy: 30 },
      { key: "profile:creative", label: "Profile card — Creative", description: "Empty = the built-in creative artwork.", ref: null, fx: 50, fy: 30 },
    ].map((s, i) => ({
      id: `seed-image-${s.key.replace(":", "-")}`,
      key: s.key,
      label: s.label,
      description: s.description,
      mediaId: s.ref ? `${SEED_PREFIX}${s.ref}` : null,
      mobileMediaId: null,
      alt: s.ref ? `Portrait of ${name}` : "",
      focusX: s.fx,
      focusY: s.fy,
      builtIn: true,
      sortOrder: i,
    })),
    intro: {
      id: "main",
      displayName: "",
      seriesMark: "S",
      seriesLabel: "Original Series",
      title: "{name} — Flutter Developer and Full-Stack Developer",
      designations: [],
      playLabel: "Play",
      backgroundMediaId: null,
      backgroundOpacity: 35,
      textColor: "",
      accentColor: "",
      speed: 1,
      scrollText: "Scroll",
      showScrollIndicator: false,
    },
    viewers: viewerProfiles.map((v, i) => ({
      id: `seed-viewer-${v.id}`,
      key: v.id,
      name: v.name,
      subtitle: v.subtitle,
      description: v.description,
      shortLabel: v.short,
      startSection: v.start,
      focusSection: v.focus,
      accent: v.theme.accent,
      accent2: v.theme.accent2,
      tint: v.theme.tint,
      glow: v.theme.glow,
      artwork: v.id,
      backgroundMediaId: null,
      enabled: true,
      sortOrder: i,
    })),
    hero: {
      id: "main",
      name: "",
      primaryDesignation: "",
      secondaryDesignation: "",
      heading: "Building Digital Experiences.",
      headingAccent: "Experiences.",
      description: "",
      experienceText: "",
      location: "",
      showAvailability: false,
      availabilityText: "Open to work",
      backgroundMediaId: null,
      ctaText: "Play",
      ctaLink: "/#projects",
      showResume: true,
      resumeText: "",
      showSocial: true,
    },
    navItems: navItems.map((n, i) => ({
      id: `seed-nav-${n.id}`,
      sectionId: n.id,
      label: n.label,
      href: "",
      hint: n.hint,
      icon: navIcon[n.id] ?? "",
      enabled: true,
      showInTabBar: tabBarIds.includes(n.id),
      sortOrder: i,
    })),
    navSettings: { id: "main", logoText: "", logoMediaId: null, showResumeButton: true, resumeButtonLabel: "Resume", showProfileSwitcher: true, showSearch: true },
    sections: [
      { key: "projects", eyebrow: "Now showing", title: "Sabari Originals", accent: "Originals", subtitle: "Selected Projects", description: "{play} Flutter apps live on Google Play, a full-stack store on the web and more. Open a poster for the full story." },
      { key: "skills", eyebrow: "The toolkit", title: "My Skill Universe", accent: "Universe", subtitle: "", description: "{Categories} categories and no invented percentages. Every card shows where the technology is actually used." },
      { key: "story", eyebrow: "Recruiter view", title: "The Professional Story", accent: "Story", subtitle: "", description: "Everything a hiring team needs on one screen, taken straight from my resume." },
      { key: "story-experience", eyebrow: "CAREER", title: "WORK EXPERIENCE", accent: "EXPERIENCE", subtitle: "", description: "My professional journey in mobile and full-stack development, delivering real-world applications, solving technical challenges, and continuously evolving as a software engineer." },
      { key: "story-education", eyebrow: "ACADEMICS", title: "EDUCATION", accent: "", subtitle: "", description: "A strong academic foundation in computer science, backed by practical software development experience." },
      { key: "story-skills", eyebrow: "Toolkit", title: "Technical Skills", accent: "Skills", subtitle: "", description: "Every technology on my resume, in the groups the resume uses." },
      { key: "story-strengths", eyebrow: "Strengths", title: "What I Bring", accent: "Bring", subtitle: "", description: "From concept to deployment, I bring technical expertise, problem-solving skills, and end-to-end ownership to build reliable, scalable, and impactful digital products." },
      { key: "story-projects", eyebrow: "Selected work", title: "Projects", accent: "", subtitle: "", description: "{Projects} projects: {play_word} live on Google Play, {web_word} live on the web." },
      { key: "story-certifications", eyebrow: "Recognition", title: "Certifications & Achievements", accent: "Achievements", subtitle: "", description: "Certificates, awards and milestones." },
      { key: "story-cta", eyebrow: "", title: "Take the full resume with you", accent: "", subtitle: "", description: "Two pages, PDF — experience, projects and education." },
      { key: "profiles", eyebrow: "", title: "Who’s exploring?", accent: "", subtitle: "", description: "Pick a profile. Each one opens a different experience." },
    ],
    special: { ...specialDefaults },
    episodes: episodeDefaults.map(card => ({ ...card })),
    about: {
      id: "main",
      eyebrow: "The Pilot",
      heading: "About Me",
      headingAccent: "Me",
      intro:
        "I’m {shortName}, a Flutter and full-stack developer from {location}. I build mobile apps and web platforms people use every day: {play} of my Flutter apps are live on Google Play, and Kaashta Crafts runs on the web.",
      shortBio: "",
      detailedBio: "",
      availabilityText: "Open to Flutter Developer and Full-Stack Developer roles where I can keep shipping production apps end to end.",
      showContactCard: true,
      showStory: true,
    },
    aboutBlocks: [
      ["Flutter development", "Production Flutter apps with Riverpod, GetX and BLoC: Google Maps and real-time location, push notifications, OTP flows and JWT authentication, through to release on Google Play."],
      ["Full-stack work", "On the web I build with Next.js, React, TypeScript, Node.js and MongoDB. Kaashta Crafts, a live e-commerce platform with Google sign-in, an admin dashboard and PDF invoices, runs on Vercel."],
      ["My approach", "Clean architecture, predictable state and the details users notice: loading states, error handling and smooth flows. I own features end to end, from API integration and UI to debugging and release."],
      ["Problems I build for", "Everyday, real-world ones: roadside assistance (RoadBuddy), live bus tracking (EasyGo), running a business from a phone (SVA Business User) and selling handcrafted products online (Kaashta Crafts)."],
    ].map(([title, body], i) => ({ id: `seed-about-${i + 1}`, kind: "chapter", title, body, icon: "", enabled: true, sortOrder: i })),
    experience: roles.map((r, i) => {
      const { start, end, current } = parsePeriod(r.period);
      return {
        id: `seed-role-${i + 1}`,
        company: r.company,
        title: r.title,
        employmentType: r.type,
        startDate: start,
        endDate: end,
        current: Boolean(r.current ?? current),
        location: r.location,
        logoMediaId: null,
        description: "",
        responsibilities: r.highlights,
        technologies: resumeSkills.filter((s) => skillEvidence(s).companies.includes(r.company)),
        achievements: [],
        website: "",
        accentColor: "",
        published: true,
        sortOrder: i,
      };
    }),
    education: education.map((e, i) => {
      const { start, end } = parsePeriod(e.period);
      const campus = campusPhotoFor(e.institution);
      return {
        id: `seed-education-${i + 1}`,
        degree: e.degree,
        institution: e.institution,
        location: e.location,
        startDate: start,
        endDate: end,
        score: e.score,
        description: "",
        logoMediaId: null,
        imageMediaId: campus ? `${SEED_PREFIX}${campus.path}` : null,
        imageAlt: campus?.alt ?? "",
        imagePosition: campus?.position ?? "",
        imageCredit: campus?.credit ?? "",
        imageCreditUrl: campus?.creditUrl ?? "",
        details: [],
        specialization: "",
        website: "",
        published: true,
        sortOrder: i,
      };
    }),
    skillCategories,
    skills,
    strengths: capabilities.map((c, i) => {
      const visual = strengthVisual(c);
      return { id: `seed-strength-${i + 1}`, title: c, description: strengthDetail(visual), visual, icon: "", category: "", accent: "", details: {}, visible: true, sortOrder: i };
    }),
    projects: projectRows,
    projectTechnologies,
    projectMedia,
    certifications: [],
    resumes: [{ id: "seed-resume", mediaId: `${SEED_PREFIX}${RESUME_PATH}`, fileName: profile.resumeFileName }],
    resumeSettings: { id: "main", currentId: "seed-resume", buttonLabel: "Download Resume", visible: true },
    social: [
      { id: "seed-social-github", platform: "github", label: "GitHub", url: profile.github, handle: `@${profile.githubHandle}`, iconMediaId: null, showInHero: true, showInFooter: true, showInContact: true, enabled: true, sortOrder: 0 },
      { id: "seed-social-linkedin", platform: "linkedin", label: "LinkedIn", url: profile.linkedin, handle: profile.name, iconMediaId: null, showInHero: true, showInFooter: true, showInContact: true, enabled: true, sortOrder: 1 },
    ],
    contact: {
      id: "main",
      eyebrow: "Contact",
      heading: "Let’s Build Something Extraordinary.",
      headingAccent: "Extraordinary.",
      description: "Hiring for a Flutter or full-stack role, or have a product in mind? My inbox is open.",
      buttonText: "Hire Me",
      emailSubject: "Opportunity for {shortName} — Flutter / Full-Stack Developer",
      showPhone: false,
      showLocation: true,
      portfolioUrl: "",
    },
    settings: {
      id: "main",
      siteTitle: "{brand} — {name}",
      siteDescription: "{name}, {title}. {description}",
      faviconMediaId: null,
      logoMediaId: null,
      defaultImageMediaId: null,
      theme: {},
      motion: {},
      layout: {},
      summary: {},
      siteText: {},
      primaryColor: "",
      secondaryColor: "",
      accentColor: "",
      backgroundColor: "",
      footerText: "{name}, {title}. Building mobile apps and digital products from {location}.",
      copyrightText: "© {year} {name}. All rights reserved.",
      footerCredit: "Original design · Built with Next.js, TypeScript, Tailwind CSS, Framer Motion & Lenis.",
      showScrollCue: true,
      scrollCueText: "Scroll",
      cursorEnabled: true,
      reduceMotion: false,
      showProjects: true,
      showSkills: true,
      showStory: true,
      showAbout: true,
      showContact: true,
      maintenanceMode: false,
      maintenanceMessage: "The portfolio is being updated. Please check back soon.",
    },
    seo: {
      id: "main",
      title: "{name} — Flutter & Full-Stack Developer | {brand}",
      titleTemplate: "%s | {brand} · {name}",
      description: "{name}, {title}. {description}",
      keywords: ["Sabarishwaran", "Sabarishwaran S", "Flutter Developer", "Full-Stack Developer", "Dart", "Riverpod", "Next.js", "React", "Coimbatore", "Portfolio"],
      ogTitle: "{name} — Flutter & Full-Stack Developer",
      ogDescription: "",
      ogImageId: null,
      twitterCard: "summary_large_image",
      robotsIndex: true,
    },
  };
}
