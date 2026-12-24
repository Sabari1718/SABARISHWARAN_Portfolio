import { specialDefaults, episodeDefaults } from "@/lib/content/special";
import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { assemble } from "@/lib/content/assemble";
import { resolveSeedMedia, SEED_PREFIX } from "@/lib/content/seed";
import type { DraftRecords, MediaFile, MediaResolver, SiteContent } from "@/lib/content/types";
import { db } from "./db";

/*
 * Reading and replacing the whole draft (all content tables) — used by the preview, publishing, "Discard changes",
 * "Restore version" and the one-time import.
 */

type Tx = Prisma.TransactionClient;
type Row = Record<string, unknown>;

const strip = <T extends Row>(row: T) => {
  const copy: Row = { ...row };
  delete copy.createdAt;
  delete copy.updatedAt;
  return copy as never;
};
const stripAll = <T extends Row>(rows: T[]) => rows.map(strip) as never[];

const SINGLETONS = ["profile", "intro", "hero", "navSettings", "special", "about", "resumeSettings", "contact", "settings", "seo"] as const;

export async function loadDraftRecords(client: Tx | ReturnType<typeof db> = db()): Promise<DraftRecords | null> {
  const where = { where: { id: "main" } };
  const [
    profile,
    images,
    intro,
    viewers,
    hero,
    navItems,
    navSettings,
    sections,
    about,
    aboutBlocks,
    special,
    episodes,
    experience,
    education,
    skillCategories,
    skills,
    strengths,
    projects,
    projectTechnologies,
    projectMedia,
    certifications,
    resumes,
    resumeSettings,
    social,
    contact,
    settings,
    seo,
  ] = await Promise.all([
    client.profile.findUnique(where),
    client.profileImage.findMany({ orderBy: { sortOrder: "asc" } }),
    client.introSettings.findUnique(where),
    client.profileSelection.findMany({ orderBy: { sortOrder: "asc" } }),
    client.heroSettings.findUnique(where),
    client.navigationItem.findMany({ orderBy: { sortOrder: "asc" } }),
    client.navigationSettings.findUnique(where),
    client.sectionContent.findMany({ orderBy: { key: "asc" } }),
    client.aboutContent.findUnique(where),
    client.aboutBlock.findMany({ orderBy: { sortOrder: "asc" } }),
    client.specialSection.findUnique(where),
    client.specialEpisode.findMany({ orderBy: { sortOrder: "asc" } }),
    client.experience.findMany({ orderBy: { sortOrder: "asc" } }),
    client.education.findMany({ orderBy: { sortOrder: "asc" } }),
    client.skillCategory.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }] }),
    client.skill.findMany({ orderBy: { sortOrder: "asc" } }),
    client.strength.findMany({ orderBy: { sortOrder: "asc" } }),
    client.project.findMany({ orderBy: { sortOrder: "asc" } }),
    client.projectTechnology.findMany({ orderBy: { sortOrder: "asc" } }),
    client.projectMedia.findMany({ orderBy: { sortOrder: "asc" } }),
    client.certification.findMany({ orderBy: { sortOrder: "asc" } }),
    client.resume.findMany({ orderBy: { createdAt: "asc" } }),
    client.resumeSettings.findUnique(where),
    client.socialLink.findMany({ orderBy: { sortOrder: "asc" } }),
    client.contactSettings.findUnique(where),
    client.websiteSettings.findUnique(where),
    client.sEOSettings.findUnique(where),
  ]);
  if (!profile || !intro || !hero || !navSettings || !about || !resumeSettings || !contact || !settings || !seo) return null;
  return {
    profile: strip(profile),
    images: stripAll(images),
    intro: strip(intro),
    viewers: stripAll(viewers),
    hero: strip(hero),
    navItems: stripAll(navItems),
    navSettings: strip(navSettings),
    sections: stripAll(sections),
    special: special ? strip(special) : specialDefaults,
    episodes: stripAll(episodes),
    about: strip(about),
    aboutBlocks: stripAll(aboutBlocks),
    experience: stripAll(experience),
    education: stripAll(education),
    skillCategories: stripAll(skillCategories),
    skills: stripAll(skills),
    strengths: stripAll(strengths),
    projects: stripAll(projects),
    projectTechnologies: stripAll(projectTechnologies),
    projectMedia: stripAll(projectMedia),
    certifications: stripAll(certifications),
    resumes: stripAll(resumes),
    resumeSettings: strip(resumeSettings),
    social: stripAll(social),
    contact: strip(contact),
    settings: strip(settings),
    seo: strip(seo),
  };
}

/** Every media id the records point at. */
export function collectMediaIds(r: DraftRecords): string[] {
  const ids = [
    ...(r.episodes ?? []).flatMap(x => [x.posterId, x.detailId]),
    ...r.images.flatMap((x) => [x.mediaId, x.mobileMediaId]),
    r.intro.backgroundMediaId,
    ...r.viewers.map((x) => x.backgroundMediaId),
    r.hero.backgroundMediaId,
    r.navSettings.logoMediaId,
    ...r.experience.map((x) => x.logoMediaId),
    ...r.education.flatMap((x) => [x.logoMediaId, x.imageMediaId]),
    ...r.projectMedia.map((x) => x.mediaId),
    ...r.certifications.map((x) => x.imageMediaId),
    ...r.resumes.map((x) => x.mediaId),
    ...r.social.map((x) => x.iconMediaId),
    r.settings.faviconMediaId,
    r.settings.logoMediaId,
    r.settings.defaultImageMediaId,
    r.seo.ogImageId,
  ];
  return [...new Set(ids.filter((x): x is string => typeof x === "string" && x.length > 0))];
}

export const mediaUrl = (m: { id: string; fileName: string }) => `/media/${m.id}/${encodeURIComponent(m.fileName)}`;

const mediaSelect = { id: true, kind: true, fileName: true, mimeType: true, width: true, height: true, blurDataUrl: true, status: true } as const;

export async function mediaResolverFor(ids: string[], client: Tx | ReturnType<typeof db> = db()): Promise<MediaResolver> {
  const dbIds = ids.filter((id) => !id.startsWith(SEED_PREFIX));
  const rows = dbIds.length ? await client.media.findMany({ where: { id: { in: dbIds }, status: "ready" }, select: mediaSelect }) : [];
  const byId = new Map(rows.map((m) => [m.id, m]));
  return (id) => {
    if (!id) return null;
    if (id.startsWith(SEED_PREFIX)) return resolveSeedMedia(id);
    const m = byId.get(id);
    if (!m) return null;
    const file: MediaFile = {
      id: m.id,
      src: mediaUrl(m),
      mimeType: m.mimeType,
      fileName: m.fileName,
      kind: m.kind === "video" ? "video" : m.kind === "document" ? "document" : "image",
      ...(m.width ? { width: m.width } : {}),
      ...(m.height ? { height: m.height } : {}),
      ...(m.blurDataUrl ? { blurDataURL: m.blurDataUrl } : {}),
    };
    return file;
  };
}

export async function assembleRecords(records: DraftRecords, meta: SiteContent["meta"], client: Tx | ReturnType<typeof db> = db()): Promise<SiteContent> {
  const resolve = await mediaResolverFor(collectMediaIds(records), client);
  return assemble(records, resolve, meta);
}

/**
 * Replaces every content table with the given records (one transaction; used by Discard, Restore and the import).
 * References to files that no longer exist are cleared rather than failing the whole restore.
 */
export async function replaceDraft(tx: Tx, input: DraftRecords): Promise<{ missingMedia: string[] }> {
  const wanted = collectMediaIds(input).filter((id) => !id.startsWith(SEED_PREFIX));
  const existing = new Set(
    (await tx.media.findMany({ where: { id: { in: wanted }, status: "ready" }, select: { id: true } })).map((m) => m.id),
  );
  const missingMedia = wanted.filter((id) => !existing.has(id));
  const ok = (id: string | null | undefined) => (id && existing.has(id) ? id : null);
  const r: DraftRecords = structuredClone(input);
  r.special ??= { ...specialDefaults };
  r.episodes ??= structuredClone(episodeDefaults);
  r.episodes.forEach(x => { x.posterId = ok(x.posterId); x.detailId = ok(x.detailId); });
  r.images.forEach((x) => ((x.mediaId = ok(x.mediaId)), (x.mobileMediaId = ok(x.mobileMediaId))));
  r.intro.backgroundMediaId = ok(r.intro.backgroundMediaId);
  r.viewers.forEach((x) => (x.backgroundMediaId = ok(x.backgroundMediaId)));
  r.hero.backgroundMediaId = ok(r.hero.backgroundMediaId);
  r.navSettings.logoMediaId = ok(r.navSettings.logoMediaId);
  r.experience.forEach((x) => (x.logoMediaId = ok(x.logoMediaId)));
  r.education.forEach((x) => ((x.logoMediaId = ok(x.logoMediaId)), (x.imageMediaId = ok(x.imageMediaId))));
  r.projectMedia = r.projectMedia.filter((x) => ok(x.mediaId));
  r.certifications.forEach((x) => (x.imageMediaId = ok(x.imageMediaId)));
  r.resumes = r.resumes.filter((x) => ok(x.mediaId));
  if (r.resumeSettings.currentId && !r.resumes.some((x) => x.id === r.resumeSettings.currentId)) r.resumeSettings.currentId = null;
  r.social.forEach((x) => (x.iconMediaId = ok(x.iconMediaId)));
  r.settings.faviconMediaId = ok(r.settings.faviconMediaId);
  r.settings.logoMediaId = ok(r.settings.logoMediaId);
  r.settings.defaultImageMediaId = ok(r.settings.defaultImageMediaId);
  r.seo.ogImageId = ok(r.seo.ogImageId);

  // children first (foreign keys), then parents
  await tx.projectMedia.deleteMany();
  await tx.projectTechnology.deleteMany();
  await tx.project.deleteMany();
  await tx.skill.deleteMany();
  await tx.skillCategory.deleteMany();
  await tx.resumeSettings.deleteMany();
  await tx.resume.deleteMany();
  await Promise.all([
    tx.profile.deleteMany(),
    tx.profileImage.deleteMany(),
    tx.introSettings.deleteMany(),
    tx.profileSelection.deleteMany(),
    tx.heroSettings.deleteMany(),
    tx.navigationItem.deleteMany(),
    tx.navigationSettings.deleteMany(),
    tx.sectionContent.deleteMany(),
    tx.specialSection.deleteMany(),
    tx.specialEpisode.deleteMany(),
    tx.aboutContent.deleteMany(),
    tx.aboutBlock.deleteMany(),
    tx.experience.deleteMany(),
    tx.education.deleteMany(),
    tx.strength.deleteMany(),
    tx.certification.deleteMany(),
    tx.socialLink.deleteMany(),
    tx.contactSettings.deleteMany(),
    tx.websiteSettings.deleteMany(),
    tx.sEOSettings.deleteMany(),
  ]);

  await tx.profile.create({ data: r.profile });
  await tx.introSettings.create({ data: r.intro });
  await tx.heroSettings.create({ data: r.hero });
  await tx.navigationSettings.create({ data: r.navSettings });
  await tx.specialSection.create({ data: r.special });
  if (r.episodes.length) await tx.specialEpisode.createMany({ data: r.episodes });
  await tx.aboutContent.create({ data: r.about });
  await tx.contactSettings.create({ data: r.contact });
  await tx.websiteSettings.create({
    data: {
      ...r.settings,
      theme: json(r.settings.theme, {}),
      motion: json(r.settings.motion, {}),
      layout: json(r.settings.layout, {}),
      // versions published before these columns existed have no value: the original section and words
      summary: json(r.settings.summary, {}),
      siteText: json(r.settings.siteText, {}),
    },
  });
  await tx.sEOSettings.create({ data: r.seo });
  if (r.images.length) await tx.profileImage.createMany({ data: r.images });
  if (r.viewers.length) await tx.profileSelection.createMany({ data: r.viewers });
  if (r.navItems.length) await tx.navigationItem.createMany({ data: r.navItems });
  if (r.sections.length) await tx.sectionContent.createMany({ data: r.sections });
  if (r.aboutBlocks.length) await tx.aboutBlock.createMany({ data: r.aboutBlocks });
  if (r.experience.length) await tx.experience.createMany({ data: r.experience });
  if (r.education.length) await tx.education.createMany({ data: r.education });
  if (r.skillCategories.length) await tx.skillCategory.createMany({ data: r.skillCategories });
  if (r.skills.length) await tx.skill.createMany({ data: r.skills });
  if (r.strengths.length) await tx.strength.createMany({ data: r.strengths.map((x) => ({ ...x, accent: x.accent ?? "", details: json(x.details, {}) })) });
  if (r.projects.length) {
    await tx.project.createMany({
      data: r.projects.map((x) => ({
        ...x,
        titleSegments: json(x.titleSegments, []),
        appearance: json(x.appearance, {}),
        linkSettings: json(x.linkSettings, {}),
        customLinks: json(x.customLinks, []),
      })),
    });
  }
  if (r.projectTechnologies.length) await tx.projectTechnology.createMany({ data: r.projectTechnologies });
  if (r.projectMedia.length) await tx.projectMedia.createMany({ data: r.projectMedia });
  if (r.certifications.length) await tx.certification.createMany({ data: r.certifications });
  if (r.resumes.length) await tx.resume.createMany({ data: r.resumes });
  await tx.resumeSettings.create({ data: r.resumeSettings });
  if (r.social.length) await tx.socialLink.createMany({ data: r.social });
  return { missingMedia };
}

/** A JSON column's value for a write (records saved before the column existed have none: use its default). */
function json(value: unknown, fallback: Prisma.InputJsonValue): Prisma.InputJsonValue {
  return value === null || value === undefined ? fallback : (value as Prisma.InputJsonValue);
}

export function isSingleton(key: string): key is (typeof SINGLETONS)[number] {
  return (SINGLETONS as readonly string[]).includes(key);
}
