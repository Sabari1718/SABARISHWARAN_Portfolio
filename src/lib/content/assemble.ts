import { specialContent } from "./special";
import { withSpecial } from "./special-nav";
import { skillMatcher } from "./skill-match";
import type { Collection, ProjectStatus } from "@/lib/types";
import { fillTokens, formatMonth, formatPeriod, mailto } from "./text";
import { BUILT_IN_LINKS, isPlayListingUrl, isProjectIcon, PROJECT_STATUS_LIST, readAppearance, readCustomLinks, readLinkSettings, readSegments, segmentsText } from "./project-config";
import { readLayout, readMotion, readTheme } from "./site-config";
import { readSiteText } from "./site-text";
import { readStrengthDetails, strengthVisual } from "./strengths";
import { publicSummary } from "./summary";
import type {
  DraftRecords,
  ImageSlotContent,
  MediaImage,
  MediaResolver,
  ProjectArtContent,
  ProjectContent,
  ProjectImageContent,
  ProjectLinkKind,
  RoleContent,
  SectionCopy,
  SiteContent,
  SkillCategoryContent,
} from "./types";

/*
 * RECORDS → SITE CONTENT
 *
 * One pure function turns the CMS rows into exactly what the public components render. It runs when publishing
 * (the result is stored as the published snapshot), for the draft preview, and for the built-in seed.
 * Empty optional fields inherit from the profile (e.g. an empty hero name shows the profile's full name), and
 * {tokens} in copy are filled with live values, so counts like "three roles" stay true as content changes.
 */

export { skillMatcher };

const byOrder = <T extends { sortOrder: number }>(rows: T[]) => [...rows].sort((a, b) => a.sortOrder - b.sortOrder);
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** A CSS object-position the admin may type: "50% 30%", "left", "center top"… (anything else falls back to centred). */
const OBJECT_POSITION = /^(\d{1,3}(\.\d+)?%|left|center|right)( (\d{1,3}(\.\d+)?%|top|center|bottom))?$/;

/** Which small animated picture goes with a "What I Bring" item, matched on its words (used when none is chosen). */
export { strengthVisual };

export const PROJECT_LINK_LABELS: Record<ProjectLinkKind, string> = {
  live: "Visit live site",
  playstore: "Get it on Google Play",
  appstore: "Download on the App Store",
  github: "View source",
  video: "Watch the demo",
  docs: "Read the documentation",
  custom: "Open link",
};

export const PROJECT_STATUSES: ProjectStatus[] = [...PROJECT_STATUS_LIST];

type ProjectRecord = DraftRecords["projects"][number];
type ProjectMediaRecord = DraftRecords["projectMedia"][number];

/** "50% 30%" from a focal point, or "" when it is the centre. */
const sameWords = (a: string, b: string) => a.replace(/\s+/g, " ").trim().toLowerCase() === b.replace(/\s+/g, " ").trim().toLowerCase();

const focusPosition = (m: { focusX?: number; focusY?: number }) => {
  const fx = typeof m.focusX === "number" ? m.focusX : 50;
  const fy = typeof m.focusY === "number" ? m.focusY : 50;
  return fx === 50 && fy === 50 ? "" : `${Math.round(fx)}% ${Math.round(fy)}%`;
};

/**
 * One project row (+ its technologies and images) → what the public components render. Exported so the admin's
 * live preview shows exactly what the site will.
 */
export function assembleProject(
  x: ProjectRecord,
  ctx: {
    stack: string[];
    media: ProjectMediaRecord[];
    image: (id: string | null | undefined, alt?: string) => MediaImage | null;
    resolve: MediaResolver;
    t: (text: string | null | undefined) => string;
    flutter: boolean;
  },
): ProjectContent {
  const { image, resolve, t } = ctx;
  const media = byOrder(ctx.media);
  const ofRole = (role: string): ProjectImageContent[] =>
    media
      .filter((m) => m.role === role)
      .map((m) => {
        const src = image(m.mediaId, t(m.alt) || x.title);
        const position = focusPosition(m);
        return src ? { src, alt: t(m.alt) || x.title, caption: t(m.caption), ...(position ? { position } : {}) } : null;
      })
      .filter((m): m is ProjectImageContent => m !== null);
  const artImage = ofRole("art")[0];
  const logo = ofRole("logo")[0]?.src;
  const thumbnail = ofRole("thumbnail")[0];
  const banner = ofRole("banner")[0];
  const gallery = ofRole("gallery");

  let art: ProjectArtContent;
  const coverSource = artImage ?? thumbnail ?? gallery[0];
  const legacyPosition = OBJECT_POSITION.test((x.artPosition ?? "").trim()) ? x.artPosition.trim() : "";
  const coverPosition = (coverSource === artImage && artImage?.position) || legacyPosition || coverSource?.position || "";
  if (x.artKind === "cover" && coverSource) art = { kind: "cover", image: coverSource.src, alt: coverSource.alt, ...(coverPosition ? { position: coverPosition } : {}) };
  else if (x.artKind === "device" && coverSource) art = { kind: "device", image: coverSource.src, alt: coverSource.alt, ...(logo ? { logo } : {}) };
  // "emblem" is the default style: an uploaded poster (Images & Media → Project poster) always wins over the emblem;
  // only the explicit "emblemOnly" style keeps the emblem when a poster exists.
  else if (x.artKind !== "emblemOnly" && artImage) art = { kind: "cover", image: artImage.src, alt: artImage.alt, ...(coverPosition ? { position: coverPosition } : {}) };
  else art = { kind: "emblem", ...(logo ? { logo } : {}), ...(isProjectIcon(x.artIcon) ? { icon: x.artIcon } : {}) };

  const settings = readLinkSettings(x.linkSettings);
  // Google Play: only an official listing of an app marked as published there (older projects: published = has a listing)
  const playHref = String(x.playStoreUrl ?? "").trim();
  const onPlay = settings.playstore.published ?? Boolean(playHref);
  const play = onPlay && isPlayListingUrl(playHref) ? { href: playHref, label: t(settings.playstore.label) || PROJECT_LINK_LABELS.playstore, button: settings.playstore.visible } : null;
  const builtIn = BUILT_IN_LINKS.map((l) => {
    const style = settings[l.kind];
    const href = (l.column ? String(x[l.column] ?? "") : settings[l.kind as "video" | "docs"].href).trim();
    const usable = l.kind === "playstore" ? Boolean(play) : Boolean(href);
    return { key: l.kind as string, kind: l.kind as ProjectLinkKind, label: t(style.label) || PROJECT_LINK_LABELS[l.kind], href, visible: style.visible && usable, color: style.color };
  });
  const custom = readCustomLinks(x.customLinks).map((c, i) => ({ key: `custom:${c.id ?? i}`, kind: "custom" as const, label: t(c.label), href: c.href, visible: c.visible, color: c.color }));
  // the owner's order first; links it does not list keep their usual place after them
  const rank = (key: string, natural: number) => (settings.order.includes(key) ? settings.order.indexOf(key) : 1000 + natural);
  const links = [...builtIn, ...custom]
    .map((l, natural) => ({ l, r: rank(l.key, natural) }))
    .sort((a, b) => a.r - b.r)
    .map(({ l }) => l)
    .filter((l) => l.visible && l.href)
    .map(({ kind, label, href, color }) => ({ kind, label, href, ...(color ? { color } : {}) }));

  const collections: Collection["id"][] = [];
  if (x.featured) collections.push("featured");
  if (ctx.flutter) collections.push("flutter");
  if (x.platform === "Web") collections.push("fullstack");
  if (x.status.startsWith("Live")) collections.push("published");

  const segments = readSegments(x.titleSegments);
  const videoRow = media.find((m) => m.role === "video");
  const videoFile = videoRow ? resolve(videoRow.mediaId) : null;
  const videoPoster = ofRole("videoThumb")[0]?.src ?? null;
  const list = (xs: string[] | null | undefined) => (xs ?? []).map(t).filter(Boolean);
  const challenges = list(x.challenges);
  const outcomes = list(x.outcomes);
  const contribution = t(x.contribution);

  return {
    id: x.id,
    slug: x.slug,
    title: x.title,
    tagline: t(x.tagline),
    category: x.category,
    platform: x.platform,
    status: (PROJECT_STATUSES.includes(x.status as ProjectStatus) ? x.status : "Portfolio project") as ProjectStatus,
    summary: t(x.summary),
    overview: t(x.overview) || t(x.summary),
    ...(x.problem.trim() ? { problem: t(x.problem) } : {}),
    ...(x.solution.trim() ? { solution: t(x.solution) } : {}),
    ...(x.features.length ? { features: x.features.map(t).filter(Boolean) } : {}),
    stack: ctx.stack,
    ...(x.development.length ? { development: x.development.map(t).filter(Boolean) } : {}),
    ...(contribution ? { contribution } : {}),
    ...(challenges.length ? { challenges } : {}),
    ...(outcomes.length ? { outcomes } : {}),
    links,
    play,
    gallery,
    screenshots: { mobile: ofRole("mobile"), desktop: ofRole("desktop") },
    thumbnail: thumbnail?.src ?? artImage?.src ?? null,
    collections,
    theme: { accent: x.accent || "#E50924", from: x.themeFrom || "#31070D", to: x.themeTo || "#0B0B0D" },
    art,
    ...(banner ? { heroImage: { src: banner.src, alt: banner.alt, ...(banner.position ? { position: banner.position } : {}) } } : {}),
    // coloured parts only while they spell the title: parts left over from an old name never replace a renamed title
    titleSegments: segments.length && sameWords(segmentsText(segments), x.title) ? segments : [{ text: x.title, color: "", weight: "" }],
    appearance: readAppearance(x.appearance),
    video: videoFile && videoFile.kind === "video" ? { file: videoFile, poster: videoPoster } : null,
    featured: x.featured,
    startDate: x.startDate,
    completionDate: x.completionDate,
  };
}

export function assemble(r: DraftRecords, resolve: MediaResolver, meta: SiteContent["meta"]): SiteContent {
  /* ---------- media ---------- */
  const image = (id: string | null | undefined, alt?: string): MediaImage | null => {
    const file = resolve(id);
    if (!file || file.kind !== "image" || !file.width || !file.height) return null;
    return { id: file.id, src: file.src, width: file.width, height: file.height, blurDataURL: file.blurDataURL, ...(alt ? { alt } : {}) };
  };

  /* ---------- profile ---------- */
  const p = r.profile;
  const name = p.fullName.trim() || [p.firstName, p.lastName].filter((s) => s.trim()).join(" ") || p.displayName.trim();
  const firstName = p.firstName.trim() || name.split(" ")[0] || "";
  const shortName = p.displayName.trim() || firstName || name;
  const brand = p.brand.trim() || firstName.toUpperCase();
  const primaryTitle = p.title.trim();
  const secondaryTitle = p.secondaryTitle.trim();
  const title = [primaryTitle, secondaryTitle].filter(Boolean).join(" | ");

  const social = byOrder(r.social.filter((s) => s.enabled && s.url.trim()));
  const firstSocial = (platform: string) => social.find((s) => s.platform === platform);
  const github = firstSocial("github");
  const linkedin = firstSocial("linkedin");
  const lastSegment = (url: string) => url.replace(/\/+$/, "").split("/").pop() ?? "";

  /* ---------- collections the counts are taken from ---------- */
  const roles = byOrder(r.experience.filter((e) => e.published));
  const projectsRows = byOrder(r.projects.filter((x) => x.published));
  const techOf = (projectId: string) => byOrder(r.projectTechnologies.filter((t) => t.projectId === projectId)).map((t) => t.name);
  const usesSkill = (row: (typeof projectsRows)[number], skill: string) => {
    const re = skillMatcher(skill);
    return [...techOf(row.id), ...row.development].some((t) => re.test(t));
  };
  const playRows = projectsRows.filter((x) => x.status === "Live on Google Play");
  const flutterRows = projectsRows.filter((x) => usesSkill(x, "Flutter"));
  const universeRows = byOrder(r.skillCategories.filter((c) => c.enabled && c.placement === "universe"));

  const vars: Record<string, string | number> = {
    name,
    shortName,
    shortname: shortName,
    firstName,
    lastName: p.lastName.trim(),
    brand,
    title,
    primaryTitle,
    secondaryTitle,
    location: p.location,
    experience: p.experience,
    email: p.email,
    description: p.shortIntro,
    year: new Date().getFullYear(),
    roles: roles.length,
    projects: projectsRows.length,
    play: playRows.length,
    web: projectsRows.filter((x) => x.status === "Live on the web").length,
    categories: universeRows.length,
    flutterprojects: flutterRows.length,
    flutterplay: flutterRows.filter((x) => x.status === "Live on Google Play").length,
    play_titles: list(playRows.map((x) => x.title)),
  };
  const t = (text: string | null | undefined) => fillTokens(text ?? "", vars).trim();

  /* ---------- image slots (each location is its own record; nothing is shared unless the admin picks the same file) ---------- */
  const images: Record<string, ImageSlotContent> = {};
  for (const s of byOrder(r.images)) {
    images[s.key] = {
      key: s.key,
      label: s.label,
      image: image(s.mediaId),
      mobile: image(s.mobileMediaId),
      alt: t(s.alt) || `Portrait of ${name}`,
      focusX: s.focusX,
      focusY: s.focusY,
    };
  }

  /* ---------- resume ---------- */
  const currentResume = r.resumes.find((x) => x.id === r.resumeSettings.currentId) ?? null;
  const resumeFile = currentResume ? resolve(currentResume.mediaId) : null;
  const resume = {
    url: resumeFile?.src ?? null,
    fileName: currentResume?.fileName || resumeFile?.fileName || "",
    label: t(r.resumeSettings.buttonLabel) || "Download Resume",
    visible: r.resumeSettings.visible && Boolean(resumeFile),
  };

  /* ---------- section copy ---------- */
  const sections: Record<string, SectionCopy> = {};
  for (const s of r.sections) {
    sections[s.key] = { eyebrow: t(s.eyebrow), title: t(s.title), accent: t(s.accent), subtitle: t(s.subtitle), description: t(s.description) };
  }

  /* ---------- skills ---------- */
  const categories = (placement: string): SkillCategoryContent[] =>
    byOrder(r.skillCategories.filter((c) => c.enabled && c.placement === placement)).map((c) => {
      const items = byOrder(r.skills.filter((s) => s.categoryId === c.id && s.enabled && s.name.trim())).map((s) => ({
        name: s.name.trim(),
        label: s.label.trim() || s.name.trim(),
        icon: s.icon.trim(),
      }));
      return { id: c.key || c.id, title: t(c.title), tagline: t(c.description), color: c.color, icon: c.icon, skills: items.map((i) => i.name), items };
    });

  /* ---------- projects ---------- */
  const projects: ProjectContent[] = projectsRows.map((x) =>
    assembleProject(x, {
      stack: techOf(x.id),
      media: r.projectMedia.filter((m) => m.projectId === x.id),
      image,
      resolve,
      t,
      flutter: usesSkill(x, "Flutter"),
    }),
  );

  /* ---------- experience & education ---------- */
  const experience: RoleContent[] = roles.map((e) => ({
    id: e.id,
    title: e.title,
    company: e.company,
    location: e.location,
    period: formatPeriod(e.startDate, e.endDate, e.current),
    ...(e.current ? { current: true } : {}),
    type: e.employmentType,
    startDate: e.startDate,
    endDate: e.endDate,
    description: t(e.description),
    highlights: e.responsibilities.map(t).filter(Boolean),
    technologies: e.technologies.filter((s) => s.trim()),
    achievements: e.achievements.map(t).filter(Boolean),
    logo: image(e.logoMediaId, e.company),
    website: (e.website ?? "").trim(),
    accentColor: (e.accentColor ?? "").trim(),
  }));

  // records restored from before the college-photo fields existed simply have none
  const education = byOrder(r.education.filter((e) => e.published)).map((e) => {
    const alt = (e.imageAlt ?? "").trim();
    const position = (e.imagePosition ?? "").trim();
    const credit = (e.imageCredit ?? "").trim();
    const creditUrl = (e.imageCreditUrl ?? "").trim();
    return {
      id: e.id,
      degree: e.degree,
      institution: e.institution,
      period: formatPeriod(e.startDate, e.endDate),
      location: e.location,
      score: e.score,
      startDate: e.startDate,
      endDate: e.endDate,
      description: t(e.description),
      details: e.details.map(t).filter(Boolean),
      specialization: t(e.specialization),
      website: (e.website ?? "").trim(),
      logo: image(e.logoMediaId, e.institution),
      photo: image(e.imageMediaId, alt || `${e.institution} campus`),
      photoPosition: OBJECT_POSITION.test(position) ? position : "",
      photoCredit: credit ? { text: credit, href: /^https?:\/\//i.test(creditUrl) ? creditUrl : "" } : null,
    };
  });

  /* ---------- the rest ---------- */
  const i = r.intro;
  const h = r.hero;
  const n = r.navSettings;
  const c = r.contact;
  const s = r.settings;
  const seo = r.seo;
  const description = t(seo.description) || `${name}, ${title}. ${p.shortIntro}`;
  const hiddenSections = new Set<string>(readLayout(s.layout).hidden);
  const sectionShown = (id: string) =>
    !hiddenSections.has(id) &&
    (({ projects: s.showProjects, skills: s.showSkills, experience: s.showStory, education: s.showStory, about: s.showAbout, contact: s.showContact } as Record<string, boolean>)[id] ?? true);

  return withSpecial({
    special: specialContent(r.special, r.episodes, image),
    meta,
    profile: {
      name,
      shortName,
      firstName,
      lastName: p.lastName.trim(),
      brand,
      title,
      primaryTitle,
      secondaryTitle,
      description: t(p.shortIntro),
      bio: t(p.bio),
      summary: t(p.summary),
      experience: p.experience,
      location: p.location,
      email: p.email,
      phone: p.phone,
      openToWork: p.openToWork,
      availability: t(p.availability),
      tagline: t(p.tagline),
      github: github?.url ?? "",
      githubHandle: github ? github.handle.replace(/^@/, "") || lastSegment(github.url) : "",
      linkedin: linkedin?.url ?? "",
      linkedinHandle: linkedin ? lastSegment(linkedin.url) : "",
    },
    images,
    intro: {
      displayName: t(i.displayName) || name.toUpperCase(),
      seriesMark: i.seriesMark.trim(),
      seriesLabel: t(i.seriesLabel),
      title: t(i.title) || `${name} — ${[primaryTitle, secondaryTitle].filter(Boolean).join(" and ")}`,
      designations: (i.designations.filter((d) => d.trim()).length ? i.designations : [primaryTitle, secondaryTitle]).map(t).filter(Boolean),
      playLabel: t(i.playLabel) || "Play",
      background: resolve(i.backgroundMediaId),
      backgroundOpacity: i.backgroundOpacity,
      textColor: i.textColor,
      accentColor: i.accentColor,
      speed: i.speed > 0 ? i.speed : 1,
      scrollText: t(i.scrollText),
      showScrollIndicator: i.showScrollIndicator,
    },
    gate: {
      heading: sections.profiles?.title || "Who’s exploring?",
      subtitle: sections.profiles?.description ?? "",
      profiles: byOrder(r.viewers.filter((v) => v.enabled)).map((v) => {
        const slot = images[`profile:${v.key}`];
        return {
          id: v.key,
          name: t(v.name),
          subtitle: t(v.subtitle),
          description: t(v.description),
          short: t(v.shortLabel) || t(v.name),
          start: v.startSection || "home",
          focus: v.focusSection || v.startSection || "home",
          theme: { accent: v.accent, accent2: v.accent2 || v.accent, tint: v.tint, glow: v.glow },
          artwork: v.artwork || v.key,
          image: slot?.image ? slot : null,
          background: image(v.backgroundMediaId),
        };
      }),
    },
    hero: {
      name: t(h.name) || name,
      primaryDesignation: t(h.primaryDesignation) || primaryTitle,
      secondaryDesignation: t(h.secondaryDesignation) || secondaryTitle,
      heading: t(h.heading),
      headingAccent: t(h.headingAccent),
      description: t(h.description) || t(p.shortIntro),
      experienceText: t(h.experienceText),
      location: t(h.location),
      showAvailability: h.showAvailability,
      availabilityText: t(h.availabilityText) || t(p.availability),
      background: image(h.backgroundMediaId),
      ctaText: t(h.ctaText),
      ctaLink: h.ctaLink.trim() || "/#projects",
      showResume: h.showResume,
      resumeText: t(h.resumeText) || resume.label,
      showSocial: h.showSocial,
    },
    nav: {
      // an item that points at a hidden section (admin → Website Settings → sections) is left out as well
      items: byOrder(r.navItems.filter((x) => x.enabled && x.label.trim() && sectionShown(x.sectionId))).map((x) => ({
        id: x.sectionId || "link",
        key: x.id,
        label: t(x.label),
        href: x.href.trim() || (x.sectionId ? (x.sectionId === "home" ? "/" : `/#${x.sectionId}`) : "/"),
        hint: t(x.hint),
        icon: x.icon,
        showInTabBar: x.showInTabBar,
      })),
      logoText: t(n.logoText) || brand,
      logo: image(n.logoMediaId),
      showResumeButton: n.showResumeButton,
      resumeButtonLabel: t(n.resumeButtonLabel) || "Resume",
      showProfileSwitcher: n.showProfileSwitcher,
      showSearch: n.showSearch,
    },
    sections,
    about: {
      eyebrow: t(r.about.eyebrow),
      heading: t(r.about.heading),
      headingAccent: t(r.about.headingAccent),
      intro: t(r.about.intro),
      shortBio: t(r.about.shortBio),
      detailedBio: t(r.about.detailedBio),
      availabilityText: t(r.about.availabilityText),
      showContactCard: r.about.showContactCard,
      showStory: r.about.showStory,
      blocks: byOrder(r.aboutBlocks.filter((b) => b.enabled && (b.title.trim() || b.body.trim()))).map((b) => ({
        id: b.id,
        kind: b.kind,
        title: t(b.title),
        body: t(b.body),
        icon: b.icon,
      })),
    },
    experience,
    education,
    skills: { universe: categories("universe"), story: categories("story"), core: categories("core") },
    strengths: byOrder(r.strengths.filter((x) => x.visible && x.title.trim())).map((x) => ({
      id: x.id,
      title: t(x.title),
      description: t(x.description),
      visual: x.visual || strengthVisual(x.title),
      icon: x.icon,
      category: x.category,
      accent: x.accent ?? "",
      details: strengthDetailsOf(x.details, t),
    })),
    projects,
    certifications: byOrder(r.certifications.filter((x) => x.published && x.title.trim())).map((x) => ({
      id: x.id,
      kind: x.kind,
      title: t(x.title),
      issuer: t(x.issuer),
      issueDate: x.issueDate,
      date: formatMonth(x.issueDate),
      description: t(x.description),
      image: image(x.imageMediaId, x.title),
      verificationUrl: x.verificationUrl.trim(),
    })),
    resume,
    social: social.map((x) => ({
      id: x.id,
      platform: x.platform,
      label: t(x.label) || x.platform,
      url: x.url.trim(),
      handle: t(x.handle),
      icon: image(x.iconMediaId),
      showInHero: x.showInHero,
      showInFooter: x.showInFooter,
      showInContact: x.showInContact,
    })),
    contact: {
      eyebrow: t(c.eyebrow),
      heading: t(c.heading),
      headingAccent: t(c.headingAccent),
      description: t(c.description),
      buttonText: t(c.buttonText) || "Hire Me",
      emailSubject: t(c.emailSubject),
      showPhone: c.showPhone,
      showLocation: c.showLocation,
      portfolioUrl: c.portfolioUrl.trim(),
      hireHref: mailto(p.email, t(c.emailSubject)),
    },
    settings: {
      siteTitle: t(s.siteTitle) || `${brand} — ${name}`,
      siteDescription: t(s.siteDescription) || description,
      favicon: image(s.faviconMediaId),
      logo: image(s.logoMediaId),
      defaultImage: image(s.defaultImageMediaId),
      colors: { primary: s.primaryColor, secondary: s.secondaryColor, accent: s.accentColor, background: s.backgroundColor },
      footerText: t(s.footerText),
      copyrightText: t(s.copyrightText),
      footerCredit: t(s.footerCredit),
      showScrollCue: s.showScrollCue,
      scrollCueText: t(s.scrollCueText) || "Scroll",
      cursorEnabled: s.cursorEnabled,
      reduceMotion: s.reduceMotion,
      sections: { projects: s.showProjects, skills: s.showSkills, story: s.showStory, about: s.showAbout, contact: s.showContact },
      maintenanceMode: s.maintenanceMode,
      maintenanceMessage: t(s.maintenanceMessage),
      theme: readTheme(s.theme),
      motion: readMotion(s.motion),
      layout: readLayout(s.layout),
      summary: publicSummary(s.summary),
    },
    seo: {
      title: t(seo.title) || `${name} | ${brand}`,
      titleTemplate: t(seo.titleTemplate).includes("%s") ? t(seo.titleTemplate) : `%s | ${brand}`,
      description,
      keywords: seo.keywords.map((k) => k.trim()).filter(Boolean),
      ogTitle: t(seo.ogTitle) || t(seo.title) || name,
      ogDescription: t(seo.ogDescription) || description,
      ogImage: image(seo.ogImageId),
      twitterCard: seo.twitterCard === "summary" ? "summary" : "summary_large_image",
      robotsIndex: seo.robotsIndex,
    },
    text: readSiteText(s.siteText),
  });
}

/** Card details with {tokens} filled in (label, main text, app names and picture words). */
function strengthDetailsOf(raw: unknown, t: (v: string) => string) {
  const d = readStrengthDetails(raw);
  if (d.label !== undefined) d.label = t(d.label);
  if (d.main !== undefined) d.main = t(d.main);
  if (d.apps) d.apps = d.apps.map((a) => ({ ...a, title: t(a.title) }));
  return d;
}
