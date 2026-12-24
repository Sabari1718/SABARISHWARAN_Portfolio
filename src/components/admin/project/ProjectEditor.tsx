"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowDown, ArrowUp, ExternalLink, Eye, FolderKanban, Plus, Rocket, Save, Trash2, Undo2 } from "lucide-react";
import { getModule, isSafeUrl, type FieldDef } from "@/lib/admin/modules";
import { assembleProject } from "@/lib/content/assemble";
import {
  appearanceSchema,
  BUILT_IN_LINKS,
  DEFAULT_APPEARANCE,
  DEFAULT_LINK_SETTINGS,
  isPlayListingUrl,
  linkSettingsSchema,
  PLAY_URL_MESSAGE,
  readSegments,
  segmentsText,
  type CustomLink,
  type ProjectAppearance,
  type ProjectLinkSettings,
  type TextSegment,
} from "@/lib/content/project-config";
import type { DraftRecords, MediaFile, MediaImage } from "@/lib/content/types";
import { ProjectPoster } from "@/components/home/projects/ProjectPoster";
import { ProjectCard } from "@/components/home/ProjectCard";
import { SegmentedText } from "@/components/ui/SegmentedText";
import { api, ApiError } from "../api";
import { useAdmin, useResource } from "../AdminProvider";
import { ColorInput, FieldControl, type Values } from "../fields";
import { serverFieldErrors, useUnsavedWarning, validateClient, valuesFrom } from "../form";
import type { MediaPreview } from "../media";
import { SegmentEditor } from "../SegmentEditor";
import { Badge, Button, Card, ErrorBlock, Field, inputClass, LoadingBlock, PageHeader, Switch } from "../ui";
import { ProjectMediaManager, stageKey, type StagedMedia } from "./ProjectMediaManager";
import { cn } from "@/lib/utils";

/*
 * ADD / EDIT PROJECT — everything about one project on one page, in tabs. Uploads (poster, cover, screenshots…)
 * work before a new project is saved; pressing "Save draft" stores the project and its images together. The live
 * site changes only when you publish.
 */

const def = getModule("projects")!;
const fieldOf = (name: string): FieldDef => def.fields.find((f) => f.name === name)!;

const TABS = [
  { id: "basic", label: "Basic Information" },
  { id: "story", label: "Project Story" },
  { id: "features", label: "Features & Technologies" },
  { id: "media", label: "Images & Media" },
  { id: "appearance", label: "Appearance" },
  { id: "links", label: "External Links" },
  { id: "publishing", label: "Publishing" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const FIELD_TAB: Record<string, TabId> = {
  title: "basic",
  titleSegments: "basic",
  slug: "basic",
  tagline: "basic",
  category: "basic",
  platform: "basic",
  status: "basic",
  startDate: "basic",
  completionDate: "basic",
  featured: "basic",
  summary: "story",
  overview: "story",
  problem: "story",
  solution: "story",
  contribution: "story",
  challenges: "story",
  outcomes: "story",
  features: "features",
  technologies: "features",
  development: "features",
  accent: "appearance",
  themeFrom: "appearance",
  themeTo: "appearance",
  artKind: "appearance",
  artIcon: "appearance",
  artPosition: "appearance",
  appearance: "appearance",
  demoUrl: "links",
  githubUrl: "links",
  playStoreUrl: "links",
  appStoreUrl: "links",
  linkSettings: "links",
  customLinks: "links",
  published: "publishing",
};

type ServerMedia = { id: string; mediaId: string; role: string; alt: string; caption: string; focusX: number; focusY: number; file: MediaPreview | null };
const mediaSignature = (list: StagedMedia[]) => JSON.stringify(list.map(({ mediaId, role, alt, caption, focusX, focusY }) => [mediaId, role, alt, caption, focusX, focusY]));
const toStaged = (rows: ServerMedia[]): StagedMedia[] =>
  rows.map((r) => ({ key: stageKey(), mediaId: r.mediaId, role: r.role as StagedMedia["role"], alt: r.alt, caption: r.caption, focusX: r.focusX ?? 50, focusY: r.focusY ?? 50, file: r.file }));
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/* ---------------------------------------------------------------- loading */

export function ProjectEditorPage({ id }: { id: string }) {
  const creating = id === "new";
  const { data, error, reload } = useResource<{ item: Values; media: ServerMedia[] }>(creating ? null : `/api/admin/projects/${encodeURIComponent(id)}`);
  const fresh = useMemo(() => ({ item: valuesFrom(def, null), media: [] as ServerMedia[] }), []);
  const state = creating ? fresh : data;
  if (!state) return error ? <ErrorBlock message={error} onRetry={reload} /> : <LoadingBlock label="Loading the project…" />;
  return <ProjectEditor key={String(state.item.updatedAt ?? "new")} id={creating ? null : id} row={state.item} serverMedia={state.media} onReload={async () => void (await reload())} />;
}

/* ---------------------------------------------------------------- editor */

function ProjectEditor({ id, row, serverMedia, onReload }: { id: string | null; row: Values; serverMedia: ServerMedia[]; onReload: () => Promise<void> }) {
  const router = useRouter();
  const { toast, fail, confirm, refreshStatus, status } = useAdmin();
  const creating = id === null;
  const initialValues = useMemo(() => {
    const v = valuesFrom(def, row);
    // a project saved before title parts existed starts with one white part holding its title
    if (!readSegments(v.titleSegments).length && typeof v.title === "string" && v.title) v.titleSegments = [{ text: v.title, color: "", weight: "" }];
    return v;
  }, [row]);
  const [values, setValues] = useState<Values>(initialValues);
  const initialMedia = useMemo(() => toStaged(serverMedia), [serverMedia]);
  const [media, setMedia] = useState<StagedMedia[]>(initialMedia);
  const [baseline, setBaseline] = useState({ values: initialValues, media: mediaSignature(initialMedia) });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<TabId>("basic");
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!creating);
  const updatedAt = useRef(String(row.updatedAt ?? ""));

  // list position (Publishing tab)
  const [list, setList] = useState<{ id: string; title: string }[] | null>(null);
  const [position, setPosition] = useState<number | null>(null);
  useEffect(() => {
    api<{ items: { id: string; title: string }[] }>("GET", "/api/admin/projects").then(
      (r) => {
        setList(r.items.map((x) => ({ id: x.id, title: x.title })));
        if (id) setPosition(r.items.findIndex((x) => x.id === id));
      },
      () => setList([]),
    );
  }, [id]);
  const originalPosition = id && list ? list.findIndex((x) => x.id === id) : null;

  const changes = useMemo(() => {
    const out: Values = {};
    for (const f of def.fields) if (!same(values[f.name], baseline.values[f.name])) out[f.name] = values[f.name];
    return out;
  }, [values, baseline]);
  const mediaDirty = mediaSignature(media) !== baseline.media;
  const positionDirty = position !== null && originalPosition !== null && position !== originalPosition;
  const dirty = creating || Object.keys(changes).length > 0 || mediaDirty || positionDirty;
  useUnsavedWarning(dirty && !saving);

  const set = (name: string, v: unknown) => {
    setValues((s) => ({ ...s, [name]: v }));
    setErrors((e) => {
      if (!e[name]) return e;
      const next = { ...e };
      delete next[name];
      return next;
    });
  };
  const segments = readSegments(values.titleSegments).length ? (values.titleSegments as TextSegment[]) : [];
  const setSegments = (next: TextSegment[]) => {
    set("titleSegments", next);
    const text = segmentsText(next.filter((s) => s.text.trim()));
    set("title", text.slice(0, 80));
    if (creating && !slugTouched) set("slug", slugify(text));
  };
  // lenient merges while typing (a half-typed colour must not reset the other settings); checked on save
  const rawObject = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
  const appearance = useMemo(() => ({ ...DEFAULT_APPEARANCE, ...rawObject(values.appearance) }) as ProjectAppearance, [values.appearance]);
  const setAppearance = (patch: Partial<ProjectAppearance>) => set("appearance", { ...appearance, ...patch });
  const linkSettings = useMemo(() => {
    const raw = rawObject(values.linkSettings);
    const out = { ...DEFAULT_LINK_SETTINGS } as ProjectLinkSettings;
    for (const k of Object.keys(out) as LinkKind[]) if (k !== ("order" as string)) out[k] = { ...out[k], ...rawObject(raw[k]) } as never;
    out.order = Array.isArray(raw.order) ? raw.order.filter((x): x is string => typeof x === "string") : [];
    return out;
  }, [values.linkSettings]);
  const setLink = (kind: LinkKind, patch: Partial<ProjectLinkSettings["video"]> & { published?: boolean }) =>
    set("linkSettings", { ...linkSettings, [kind]: { ...linkSettings[kind], ...patch } });
  const setOrder = (order: string[]) => set("linkSettings", { ...linkSettings, order });
  const customLinks = (Array.isArray(values.customLinks) ? values.customLinks : []) as CustomLink[];
  const setCustomLinks = (next: CustomLink[]) => set("customLinks", next);

  /* ---------- checks before saving ---------- */
  const check = (): boolean => {
    const found = validateClient(def, values);
    if (!segmentsText(segments).trim()) found.titleSegments = "Give the project a title (at least one part with text).";
    const look = appearanceSchema.safeParse(appearance);
    if (!look.success) found.appearance = `Appearance: ${look.error.issues[0]?.message ?? "check the values"}`;
    const links = linkSettingsSchema.safeParse(linkSettings);
    if (!links.success) found.linkSettings = `${String(links.error.issues[0]?.path[0] ?? "Link")}: ${links.error.issues[0]?.message ?? "check the values"}`;
    customLinks.forEach((c, i) => {
      if (!c.label.trim() || !c.href.trim()) found.customLinks = `Extra button ${i + 1} needs a label and an address.`;
      else if (!isSafeUrl(c.href.trim())) found.customLinks = `Extra button ${i + 1}: enter a full https:// address.`;
    });
    // Google Play: marked as published needs the app's listing (an address alone is checked by validateClient)
    const playUrl = String(values.playStoreUrl ?? "").trim();
    if (linkSettings.playstore.published && !playUrl) found.playStoreUrl = "Add the app’s Google Play listing, or switch off “Published on Google Play”.";
    else if (playUrl && !isPlayListingUrl(playUrl)) found.playStoreUrl = PLAY_URL_MESSAGE;
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      setTab(FIELD_TAB[first] ?? "basic");
      toast({ tone: "error", title: "Check the highlighted fields", message: `${Object.keys(found).length} field${Object.keys(found).length === 1 ? "" : "s"} need attention. Nothing was saved.` });
    }
    return !first;
  };

  const save = async () => {
    if (saving) return;
    if (!creating && !dirty) return;
    if (!check()) return;
    setSaving(true);
    let projectId = id;
    try {
      const data: Values = {
        ...values,
        titleSegments: segments.filter((s) => s.text.trim()),
        appearance,
        linkSettings,
        customLinks: customLinks.map((c) => ({ ...c, label: c.label.trim(), href: c.href.trim() })),
      };
      if (creating) {
        const { item } = await api<{ item: Values }>("POST", "/api/admin/content/projects", { data });
        projectId = String(item.id);
      } else if (Object.keys(changes).length) {
        const patch: Values = {};
        for (const k of Object.keys(changes)) patch[k] = data[k];
        const { item } = await api<{ item: Values }>("PATCH", `/api/admin/content/projects/${encodeURIComponent(id!)}`, { data: patch, updatedAt: updatedAt.current });
        updatedAt.current = String(item.updatedAt ?? "");
      }
      if (projectId && (creating ? media.length > 0 : mediaDirty)) {
        await api("PUT", `/api/admin/projects/${encodeURIComponent(projectId)}/media`, {
          items: media.map(({ mediaId, role, alt, caption, focusX, focusY }) => ({ mediaId, role, alt, caption, focusX, focusY })),
        });
      }
      if (projectId && list && position !== null && (creating || positionDirty)) {
        const ids = list.map((x) => x.id).filter((x) => x !== projectId);
        ids.splice(Math.min(Math.max(position, 0), ids.length), 0, projectId);
        await api("POST", "/api/admin/content/projects/reorder", { ids });
      }
      toast({ tone: "success", title: creating ? `Added “${String(data.title)}”` : `Saved “${String(data.title)}”`, message: "Saved as a draft with its images — preview it, then publish when you want it live." });
      refreshStatus();
      setBaseline({ values, media: mediaSignature(media) });
      if (creating) router.replace(`/admin/projects/${projectId}`);
      else await onReload();
    } catch (e) {
      const fields = serverFieldErrors(e);
      if (fields) {
        setErrors(fields);
        const first = Object.keys(fields)[0];
        if (first) setTab(FIELD_TAB[first] ?? "basic");
      }
      if (creating && projectId) {
        // the project exists now; only a later step failed — continue on its own page so nothing is created twice
        fail("The project was added, but its images or position could not be saved — check them and save again", e);
        router.replace(`/admin/projects/${projectId}`);
      } else {
        fail(e instanceof ApiError && e.status === 409 && !fields ? "This project was changed in another tab — reload it, then make your change again" : "Couldn’t save — nothing was changed", e);
      }
    } finally {
      setSaving(false);
    }
  };

  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const discard = async () => {
    if (!(await confirm({ title: "Discard your changes?", message: "Everything you changed since the last save is put back.", confirmLabel: "Discard changes", tone: "danger" }))) return;
    setValues(baseline.values);
    setMedia(initialMedia);
    setPosition(originalPosition);
    setErrors({});
  };

  const preview = async () => {
    if (dirty && !creating) toast({ tone: "info", title: "Unsaved changes are not in the preview", message: "Save the draft first to see them." });
    try {
      await api("POST", "/api/admin/preview");
      window.open(`/projects/${encodeURIComponent(String(values.slug))}`, "_blank", "noopener");
    } catch (e) {
      fail("Couldn’t open the preview", e);
    }
  };

  const publish = async () => {
    if (dirty) {
      toast({ tone: "info", title: "Save first", message: "Save this project's draft, then publish." });
      return;
    }
    const ok = await confirm({ title: "Publish the site?", message: "Every saved draft change (this project and anything else saved) goes live right away. A version is kept, so it can be restored.", confirmLabel: "Publish now" });
    if (!ok) return;
    try {
      const r = await api<{ version: number }>("POST", "/api/admin/publish", { note: `Project: ${String(values.title).slice(0, 80)}` });
      toast({ tone: "success", title: `Published — version ${r.version} is live` });
      refreshStatus();
    } catch (e) {
      fail("Publishing failed — the live site is unchanged", e);
    }
  };

  /* ---------- preview model (exactly what the public components get) ---------- */
  const previewProject = useMemo(() => {
    const files = new Map(media.filter((m) => m.file).map((m) => [m.mediaId, m.file!]));
    const resolve = (mid: string | null | undefined): MediaFile | null => {
      const f = mid ? files.get(mid) : null;
      return f ? { id: f.id, src: f.url, mimeType: f.mimeType, fileName: f.fileName, kind: f.kind === "video" ? "video" : "image", ...(f.width ? { width: f.width } : {}), ...(f.height ? { height: f.height } : {}) } : null;
    };
    const image = (mid: string | null | undefined, alt?: string): MediaImage | null => {
      const f = resolve(mid);
      return f && f.kind === "image" && f.width && f.height ? { src: f.src, width: f.width, height: f.height, ...(alt ? { alt } : {}) } : null;
    };
    const record = { ...values, id: id ?? "preview", sortOrder: 0, published: true } as unknown as DraftRecords["projects"][number];
    return assembleProject(record, {
      stack: (values.technologies as string[]) ?? [],
      media: media.map((m, i) => ({ id: m.key, projectId: id ?? "preview", mediaId: m.mediaId, role: m.role, alt: m.alt, caption: m.caption, focusX: m.focusX, focusY: m.focusY, sortOrder: i })),
      image,
      resolve,
      t: (s) => (s ?? "").trim(),
      flutter: ((values.technologies as string[]) ?? []).some((x) => /flutter/i.test(x)),
    });
  }, [values, media, id]);

  const field = (name: string, extra?: Partial<FieldDef>) => (
    <div data-field={name} className={cn("min-w-0", (fieldOf(name).wide || fieldOf(name).type === "list") && "md:col-span-2")}>
      <FieldControl field={{ ...fieldOf(name), ...extra }} value={values[name]} onChange={(v) => (name === "slug" ? (setSlugTouched(true), set(name, v)) : set(name, v))} error={errors[name]} />
    </div>
  );
  const errorTabs = new Set(Object.keys(errors).map((k) => FIELD_TAB[k] ?? "basic"));
  const mediaCount = media.length;

  return (
    <>
      <PageHeader
        icon={<FolderKanban className="size-5" aria-hidden="true" />}
        title={creating ? "Add project" : `Edit — ${String(values.title || "Untitled")}`}
        description={creating ? "Fill in the tabs; you can upload the poster, cover and screenshots before saving." : "Every change is a draft until you publish."}
        actions={
          <Link href="/admin/projects" className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[0.82rem] font-semibold text-white/70 hover:bg-white/[0.07] hover:text-white">
            <ArrowLeft className="size-4" aria-hidden="true" /> All projects
          </Link>
        }
      />

      <div role="tablist" aria-label="Project editor sections" className="sticky top-16 z-20 -mx-1 mb-5 flex gap-1 overflow-x-auto rounded-2xl bg-[#0d0b0d]/90 p-1.5 ring-1 ring-white/10 backdrop-blur-xl">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              "relative shrink-0 rounded-xl px-3.5 py-2 text-[0.8rem] font-bold whitespace-nowrap transition",
              tab === t.id ? "bg-accent/[0.16] text-white ring-1 ring-accent/40 ring-inset" : "text-white/60 hover:bg-white/[0.05] hover:text-white",
            )}
          >
            {t.label}
            {t.id === "media" && mediaCount ? <span className="ml-1.5 rounded-md bg-white/10 px-1.5 text-[0.68rem] tabular-nums">{mediaCount}</span> : null}
            {errorTabs.has(t.id) ? <span aria-label="has problems" className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-red-400" /> : null}
          </button>
        ))}
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <fieldset disabled={saving} className="min-w-0">
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            {tab === "basic" ? (
              <Card className="p-5 sm:p-6">
                <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
                  <div className="md:col-span-2" data-field="titleSegments">
                    <SegmentEditor
                      label="Project title (in coloured parts)"
                      help="E.g. VA in white and GROUPS in red. The plain title used in lists and alt text is built from these parts."
                      value={segments}
                      onChange={setSegments}
                      error={errors.titleSegments || errors.title}
                    />
                  </div>
                  {field("slug", { help: creating ? "Filled in from the title until you edit it. The page address: /projects/<slug>." : "The page address: /projects/<slug>. Changing it changes the link." })}
                  {field("tagline")}
                  {field("category")}
                  <div data-field="platform" className="min-w-0">
                    <Field label="Platform" htmlFor="project-platform" required error={errors.platform} help="Type freely, e.g. Android / Web Integration.">
                      <input id="project-platform" list="platform-options" value={String(values.platform ?? "")} onChange={(e) => set("platform", e.target.value)} maxLength={60} className={inputClass} />
                      <datalist id="platform-options">
                        {["Android", "iOS", "Mobile", "Web", "Desktop", "Cross-platform", "Android / Web Integration"].map((o) => (
                          <option key={o} value={o} />
                        ))}
                      </datalist>
                    </Field>
                  </div>
                  {field("status", { help: "Shown as a badge on the poster, card and project page." })}
                  {field("featured", { help: "Featured projects lead the collections." })}
                  {field("startDate")}
                  {field("completionDate")}
                </div>
              </Card>
            ) : null}

            {tab === "story" ? (
              <Card className="p-5 sm:p-6">
                <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
                  {field("summary", { help: "One or two sentences for the cards and posters." })}
                  {field("overview")}
                  {field("problem")}
                  {field("solution")}
                  {field("contribution", { help: "What you personally did. Shown under “Build story” on the project page." })}
                  {field("challenges", { help: "Hard parts you solved — one per entry." })}
                  {field("outcomes", { help: "Results — one per entry." })}
                </div>
              </Card>
            ) : null}

            {tab === "features" ? (
              <Card className="p-5 sm:p-6">
                <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
                  {field("features", { help: "Main features — add, edit, reorder or delete entries." })}
                  {field("technologies", { help: "Press Enter after each. The first three show on the cards." })}
                  {field("development", { label: "Development details" })}
                </div>
              </Card>
            ) : null}

            {tab === "media" ? (
              <div className="space-y-4">
                <p className="rounded-xl bg-white/[0.03] px-4 py-3 text-[0.82rem] leading-relaxed text-white/60 ring-1 ring-white/[0.06] ring-inset">
                  Upload from your device (or drag files onto a slot), pick from the media library, or import from a web address. Files are stored in the database
                  permanently; this project uses them once you press <strong className="text-white">Save draft</strong>.
                </p>
                <ProjectMediaManager items={media} onChange={setMedia} />
              </div>
            ) : null}

            {tab === "appearance" ? (
              <AppearanceTab
                errors={errors}
                appearance={appearance}
                setAppearance={setAppearance}
                segments={segments}
                setSegments={setSegments}
                field={field}
                preview={previewProject}
              />
            ) : null}

            {tab === "links" ? (
              <LinksTab
                values={values}
                set={set}
                errors={errors}
                linkSettings={linkSettings}
                setLink={setLink}
                setOrder={setOrder}
                customLinks={customLinks}
                setCustomLinks={setCustomLinks}
              />
            ) : null}

            {tab === "publishing" ? (
              <Card className="space-y-5 p-5 sm:p-6">
                {field("published", { label: "Visible on the site (published)", help: "Off = the project is kept in the CMS but not shown after the next publish." })}
                <Field label="Display order" htmlFor="project-position" help="Where the poster sits in Sabari Originals (1 = first).">
                  <select
                    id="project-position"
                    value={position ?? (list ? list.length : 0)}
                    onChange={(e) => setPosition(Number(e.target.value))}
                    className={cn(inputClass, "w-auto")}
                    disabled={!list}
                  >
                    {Array.from({ length: (list?.filter((x) => x.id !== id).length ?? 0) + 1 }, (_, i) => {
                      const others = list?.filter((x) => x.id !== id) ?? [];
                      return (
                        <option key={i} value={i} className="bg-[#111]">
                          {i + 1}
                          {i === 0 ? " — first" : others[i - 1] ? ` — after “${others[i - 1].title}”` : ""}
                        </option>
                      );
                    })}
                  </select>
                </Field>
                <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-5">
                  <Button variant="secondary" icon={<Eye className="size-4" />} onClick={preview} disabled={creating}>
                    Preview draft
                  </Button>
                  <Button variant="primary" icon={<Rocket className="size-4" />} onClick={publish} disabled={creating || dirty || !status?.hasChanges}>
                    Publish site
                  </Button>
                  <p className="text-[0.76rem] text-white/45">
                    {creating ? "Save the project first." : dirty ? "Save your changes first." : status?.hasChanges ? "Publishing makes every saved draft change live." : "Everything saved is already live."}
                  </p>
                </div>
              </Card>
            ) : null}
          </div>
        </fieldset>
      </form>

      <div className="sticky bottom-3 z-20 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0d0b0d]/90 px-4 py-3 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/10 backdrop-blur-xl">
        <p className={cn("flex items-center gap-2 text-[0.82rem] font-semibold", dirty ? "text-amber-300" : "text-white/50")} aria-live="polite">
          <span aria-hidden="true" className={cn("size-2 rounded-full", dirty ? "animate-pulse bg-amber-300" : "bg-emerald-400/70")} />
          {saving ? "Saving…" : creating ? "New project — not saved yet" : dirty ? `Unsaved changes${mediaDirty ? " (including images)" : ""}` : "All changes saved"}
        </p>
        <div className="flex gap-2">
          {!creating ? (
            <Button variant="ghost" size="sm" icon={<Undo2 className="size-4" />} disabled={!dirty || saving} onClick={discard}>
              Discard
            </Button>
          ) : null}
          <Button variant="primary" size="sm" icon={creating ? <Plus className="size-4" /> : <Save className="size-4" />} loading={saving} disabled={!dirty} onClick={() => void save()}>
            {creating ? "Add project" : "Save draft"}
          </Button>
        </div>
      </div>
    </>
  );
}

const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

/* ---------------------------------------------------------------- appearance */

function ColorField({ label, value, onChange, help }: { label: string; value: string; onChange: (v: string) => void; help?: string }) {
  const id = `c-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <Field label={label} htmlFor={id} help={help}>
      <ColorInput id={id} value={value} onChange={onChange} invalid={false} />
    </Field>
  );
}

function AppearanceTab({
  errors,
  appearance,
  setAppearance,
  segments,
  setSegments,
  field,
  preview,
}: {
  errors: Record<string, string>;
  appearance: ProjectAppearance;
  setAppearance: (p: Partial<ProjectAppearance>) => void;
  segments: TextSegment[];
  setSegments: (s: TextSegment[]) => void;
  field: (name: string, extra?: Partial<FieldDef>) => ReactNode;
  preview: ReturnType<typeof assembleProject>;
}) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="space-y-5">
        {errors.appearance ? (
          <p className="rounded-xl bg-red-500/10 px-4 py-3 text-[0.82rem] text-red-200 ring-1 ring-red-500/30 ring-inset" role="alert">
            {errors.appearance}
          </p>
        ) : null}
        <Card className="p-5 sm:p-6">
          <SegmentEditor label="Title segment colours" help="The same title parts as on Basic Information." value={segments} onChange={setSegments} />
        </Card>
        <Card className="p-5 sm:p-6">
          <h3 className="mb-4 text-[0.7rem] font-extrabold tracking-[0.2em] text-white/45 uppercase">Colours</h3>
          <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
            {field("accent", { label: "Accent colour", help: "Glows, feature ticks and highlights." })}
            <ColorField label="Subtitle (tagline) colour" value={appearance.subtitleColor} onChange={(v) => setAppearance({ subtitleColor: v })} help="Empty = white." />
            <ColorField label="Category label colour" value={appearance.categoryColor} onChange={(v) => setAppearance({ categoryColor: v })} help="Empty = the design's red / grey." />
            <ColorField label="Border colour" value={appearance.borderColor} onChange={(v) => setAppearance({ borderColor: v })} help="Poster and card frame. Empty = hairline." />
            <ColorField label="Background colour" value={appearance.backgroundColor} onChange={(v) => setAppearance({ backgroundColor: v })} help="Behind the artwork and project page. Empty = Gradient start." />
            <div className="min-w-0 md:col-span-2">
              <div className="flex items-center justify-between gap-4 rounded-xl bg-black/25 px-3.5 py-3 ring-1 ring-white/[0.06] ring-inset">
                <div>
                  <p className="text-[0.85rem] font-semibold text-white/85">Gradient background</p>
                  <p className="mt-0.5 text-[0.74rem] text-white/45">Off = a solid background colour.</p>
                </div>
                <Switch checked={appearance.gradientEnabled} onChange={(v) => setAppearance({ gradientEnabled: v })} label="Gradient background" />
              </div>
            </div>
            {field("themeFrom", { label: "Gradient start" })}
            {field("themeTo", { label: "Gradient end" })}
          </div>
        </Card>
        <Card className="p-5 sm:p-6">
          <h3 className="mb-4 text-[0.7rem] font-extrabold tracking-[0.2em] text-white/45 uppercase">Poster</h3>
          <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
            {field("artKind", { help: "Automatic shows the Project poster (Images & Media) as soon as one is uploaded. Cover photo and phone mock-up also fall back to the thumbnail or first gallery image." })}
            {field("artIcon", { label: "Emblem icon", help: "Shown on the emblem poster when there is no logo." })}
            <div className="md:col-span-2">
              <Field label="Image overlay opacity" htmlFor="overlay" help="How dark the poster art is under the title. 70 ≈ the design's own grade.">
                <div className="flex items-center gap-3">
                  <Switch checked={appearance.overlayOpacity !== null} onChange={(on) => setAppearance({ overlayOpacity: on ? 70 : null })} label="Custom overlay" />
                  <input
                    id="overlay"
                    type="range"
                    min={0}
                    max={100}
                    value={appearance.overlayOpacity ?? 70}
                    disabled={appearance.overlayOpacity === null}
                    onChange={(e) => setAppearance({ overlayOpacity: Number(e.target.value) })}
                    className="flex-1 accent-[#e50924] disabled:opacity-30"
                  />
                  <span className="w-16 text-right text-[0.8rem] text-white/60 tabular-nums">{appearance.overlayOpacity === null ? "Design" : `${appearance.overlayOpacity}%`}</span>
                </div>
              </Field>
            </div>
            <Field label="Badge text" htmlFor="badge-text" help="Optional, e.g. NEW or COMING SOON. Empty = no badge.">
              <input id="badge-text" value={appearance.badgeText} onChange={(e) => setAppearance({ badgeText: e.target.value.slice(0, 30) })} className={inputClass} maxLength={30} />
            </Field>
            <ColorField label="Badge colour" value={appearance.badgeColor} onChange={(v) => setAppearance({ badgeColor: v })} help="Empty = brand red." />
          </div>
          <p className="mt-4 text-[0.76rem] text-white/45">Poster and cover image positions are set per image with “Position” in Images & Media.</p>
        </Card>
      </div>

      <div className="xl:sticky xl:top-36 xl:self-start">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[0.7rem] font-extrabold tracking-[0.2em] text-white/45 uppercase">Live preview</p>
            <div className="flex gap-1" role="group" aria-label="Preview size">
              {(["desktop", "mobile"] as const).map((d) => (
                <button key={d} type="button" onClick={() => setDevice(d)} aria-pressed={device === d} className={cn("rounded-lg px-2 py-1 text-[0.72rem] font-bold capitalize", device === d ? "bg-white/12 text-white" : "text-white/50 hover:text-white")}>
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="public-palette pointer-events-none space-y-5 overflow-hidden rounded-xl bg-[#050505] p-4" inert>
            <ul className="flex" style={{ "--poster-w": device === "desktop" ? "170px" : "130px" } as CSSProperties}>
              <ProjectPoster project={preview} index={0} focused={false} returning={false} onOpen={() => undefined} />
            </ul>
            <div style={{ "--card-w": device === "desktop" ? "100%" : "15rem" } as CSSProperties}>
              <ProjectCard project={preview} />
            </div>
            <div className="rounded-lg p-4 ring-1 ring-white/10" style={{ background: appearance.gradientEnabled ? `linear-gradient(135deg, ${appearance.backgroundColor || preview.theme.from}, ${preview.theme.to})` : appearance.backgroundColor || preview.theme.from }}>
              <p className="text-[0.6rem] font-extrabold tracking-[0.2em] uppercase" style={{ color: appearance.categoryColor || undefined }}>
                {preview.category}
              </p>
              <p className="font-display mt-1 text-[2rem] leading-[0.9] text-white uppercase">
                <SegmentedText segments={preview.titleSegments} fallback={preview.title} />
              </p>
              <p className="mt-1.5 text-[0.85rem] font-bold" style={{ color: appearance.subtitleColor || "#fff" }}>
                {preview.tagline}
              </p>
            </div>
          </div>
          <p className="mt-2 text-[0.72rem] text-white/40">Poster, card and project page header, drawn by the site’s own components.</p>
        </Card>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- links */

type LinkKind = Exclude<keyof ProjectLinkSettings, "order">;
const OTHER_LINKS = BUILT_IN_LINKS.filter((l) => l.kind !== "playstore");
const customKey = (c: CustomLink, i: number) => `custom:${c.id ?? i}`;

/** Every button of the project page, in the order the owner chose (then the usual order). */
function orderedEntries(order: string[], customLinks: CustomLink[]) {
  const entries = [
    ...BUILT_IN_LINKS.map((l) => ({ key: l.kind as string, name: l.name })),
    ...customLinks.map((c, i) => ({ key: customKey(c, i), name: c.label.trim() || `Extra button ${i + 1}` })),
  ];
  const rank = (key: string, natural: number) => (order.includes(key) ? order.indexOf(key) : 1000 + natural);
  return entries
    .map((e, natural) => ({ e, r: rank(e.key, natural) }))
    .sort((a, b) => a.r - b.r)
    .map(({ e }) => e);
}

function LinksTab({
  values,
  set,
  errors,
  linkSettings,
  setLink,
  setOrder,
  customLinks,
  setCustomLinks,
}: {
  values: Values;
  set: (name: string, v: unknown) => void;
  errors: Record<string, string>;
  linkSettings: ProjectLinkSettings;
  setLink: (kind: LinkKind, patch: Partial<ProjectLinkSettings["video"]> & { published?: boolean }) => void;
  setOrder: (order: string[]) => void;
  customLinks: CustomLink[];
  setCustomLinks: (next: CustomLink[]) => void;
}) {
  const playUrl = String(values.playStoreUrl ?? "");
  const play = linkSettings.playstore;
  const published = play.published ?? Boolean(playUrl.trim());
  const playValid = isPlayListingUrl(playUrl);
  const playError = errors.playStoreUrl || (playUrl.trim() && !playValid ? PLAY_URL_MESSAGE : "");
  const entries = orderedEntries(linkSettings.order, customLinks);
  const hrefOf = (key: string) => {
    const l = BUILT_IN_LINKS.find((b) => b.kind === key);
    if (l) return l.column ? String(values[l.column] ?? "").trim() : linkSettings[l.kind as "video" | "docs"].href.trim();
    const c = customLinks.find((x, i) => customKey(x, i) === key);
    return c?.href.trim() ?? "";
  };
  const moveEntry = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= entries.length) return;
    const keys = entries.map((e) => e.key);
    [keys[i], keys[j]] = [keys[j], keys[i]];
    setOrder(keys);
  };
  const moveLink = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= customLinks.length) return;
    const next = [...customLinks];
    [next[i], next[j]] = [next[j], next[i]];
    setCustomLinks(next);
  };

  return (
    <div className="space-y-5">
      {/* ---------- Google Play ---------- */}
      <Card className="space-y-4 p-5 sm:p-6" data-field="playStoreUrl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-[0.95rem] font-bold text-white">Google Play</h3>
            <p className="text-[0.78rem] text-white/50">
              With a valid listing, the project page shows the official Google Play badge beside its buttons and the “On Google Play” status badge links to the listing.
            </p>
          </div>
          <span className="inline-flex items-center gap-3">
            <Switch checked={published} onChange={(v) => setLink("playstore", { published: v })} label="Published on Google Play" />
            <span className="text-sm font-semibold text-white/85">Published on Google Play</span>
          </span>
        </div>

        {published ? (
          <>
            <Field label="Google Play listing" htmlFor="link-playstore" error={playError || undefined} help="The app’s own page: https://play.google.com/store/apps/details?id=…">
              <input
                id="link-playstore"
                value={playUrl}
                inputMode="url"
                placeholder="https://play.google.com/store/apps/details?id=com.example.app"
                onChange={(e) => set("playStoreUrl", e.target.value)}
                aria-invalid={Boolean(playError) || undefined}
                className={inputClass}
                maxLength={500}
              />
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <span className="inline-flex items-center gap-3">
                <Switch checked={play.visible} onChange={(v) => setLink("playstore", { visible: v })} label="Show the Google Play button" />
                <span className="text-sm font-semibold text-white/85">Show the Google Play button</span>
              </span>
              <Field label="Button label" htmlFor="label-playstore" help="Read out by screen readers (the badge artwork itself is Google’s) and used in the project’s link list.">
                <input id="label-playstore" value={play.label} placeholder="Get it on Google Play" onChange={(e) => setLink("playstore", { label: e.target.value.slice(0, 40) })} className={inputClass} maxLength={40} />
              </Field>
            </div>
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-black/25 p-4 ring-1 ring-white/[0.07] ring-inset">
              {playValid ? (
                // eslint-disable-next-line @next/next/no-img-element -- the same static badge file the site shows
                <img src="/images/badges/google-play.png" alt="" width={141} height={42} className={cn("h-[42px] w-auto", !play.visible && "opacity-40")} />
              ) : (
                <span className="text-[0.8rem] text-white/45">The badge appears here once the listing address is valid.</span>
              )}
              <span className="flex-1" />
              <a
                href={playValid ? playUrl.trim() : undefined}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={!playValid}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[0.8rem] font-semibold ring-1 ring-inset",
                  playValid ? "bg-white/[0.06] text-white ring-white/15 hover:bg-white/10" : "pointer-events-none text-white/30 ring-white/10",
                )}
              >
                <ExternalLink className="size-3.5" aria-hidden="true" /> Open listing
              </a>
              <Button type="button" size="sm" variant="ghost" disabled={!playUrl} onClick={() => set("playStoreUrl", "")}>
                <Trash2 className="size-3.5 text-red-400" aria-hidden="true" /> Remove link
              </Button>
            </div>
          </>
        ) : (
          <p className="text-[0.8rem] text-white/45">Switch on when the app is live on Google Play to add its listing. {playUrl ? "The saved address is kept but not shown." : ""}</p>
        )}
      </Card>

      {/* ---------- other built-in links ---------- */}
      <Card className="space-y-4 p-5 sm:p-6">
        <p className="text-[0.8rem] text-white/55">A button is shown only when its address is filled in and it is switched on. The first visible button is the main (red) one.</p>
        {OTHER_LINKS.map((l) => {
          const kind = l.kind as LinkKind;
          const style = linkSettings[kind];
          const href = l.column ? String(values[l.column] ?? "") : linkSettings[l.kind as "video" | "docs"].href;
          const err = l.column ? errors[l.column] : errors.linkSettings;
          return (
            <div key={l.kind} className="rounded-xl bg-black/25 p-4 ring-1 ring-white/[0.07] ring-inset" data-field={l.column ?? "linkSettings"}>
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-[0.88rem] font-bold text-white">
                  {l.name} {!href.trim() ? <Badge>Hidden — no address</Badge> : !style.visible ? <Badge tone="warning">Switched off</Badge> : <Badge tone="success">Shown</Badge>}
                </p>
                <Switch checked={style.visible} onChange={(v) => setLink(kind, { visible: v })} label={`Show ${l.name} button`} />
              </div>
              <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
                <Field label="Address" htmlFor={`link-${l.kind}`} error={err}>
                  <input
                    id={`link-${l.kind}`}
                    value={href}
                    inputMode="url"
                    placeholder="https://…"
                    onChange={(e) => (l.column ? set(l.column, e.target.value) : setLink(kind, { href: e.target.value }))}
                    className={inputClass}
                    maxLength={500}
                  />
                </Field>
                <Field label="Button label" htmlFor={`label-${l.kind}`}>
                  <input id={`label-${l.kind}`} value={style.label} placeholder={l.label} onChange={(e) => setLink(kind, { label: e.target.value.slice(0, 40) })} className={inputClass} maxLength={40} />
                </Field>
                <Field label="Button colour" htmlFor={`color-${l.kind}`}>
                  <ColorInput id={`color-${l.kind}`} value={style.color} onChange={(v) => setLink(kind, { color: v })} invalid={false} />
                </Field>
              </div>
            </div>
          );
        })}
      </Card>

      {/* ---------- extra buttons ---------- */}
      <Card className="p-5 sm:p-6" data-field="customLinks">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-[0.95rem] font-bold text-white">Extra buttons</h3>
            <p className="text-[0.78rem] text-white/50">Any other link, e.g. a case study.</p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            icon={<Plus className="size-3.5" />}
            disabled={customLinks.length >= 8}
            onClick={() => setCustomLinks([...customLinks, { id: `c-${Date.now().toString(36)}`, label: "", href: "", color: "", visible: true }])}
          >
            Add button
          </Button>
        </div>
        {errors.customLinks ? (
          <p className="mb-3 text-[0.8rem] text-red-300" role="alert">
            {errors.customLinks}
          </p>
        ) : null}
        {customLinks.length ? (
          <ol className="space-y-3">
            {customLinks.map((c, i) => (
              <li key={c.id ?? i} className="grid gap-3 rounded-xl bg-black/25 p-3 ring-1 ring-white/[0.07] ring-inset md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)_auto]">
                <input value={c.label} onChange={(e) => setCustomLinks(customLinks.map((x, j) => (j === i ? { ...x, label: e.target.value.slice(0, 40) } : x)))} placeholder="Label" aria-label={`Extra button ${i + 1} label`} className={inputClass} />
                <input value={c.href} onChange={(e) => setCustomLinks(customLinks.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)))} placeholder="https://…" inputMode="url" aria-label={`Extra button ${i + 1} address`} className={inputClass} />
                <ColorInput id={`custom-color-${i}`} value={c.color} onChange={(v) => setCustomLinks(customLinks.map((x, j) => (j === i ? { ...x, color: v } : x)))} invalid={false} />
                <div className="flex items-center gap-1">
                  <Switch checked={c.visible} onChange={(v) => setCustomLinks(customLinks.map((x, j) => (j === i ? { ...x, visible: v } : x)))} label={`Show extra button ${i + 1}`} />
                  <button type="button" onClick={() => moveLink(i, -1)} disabled={i === 0} aria-label={`Move extra button ${i + 1} up`} className="rounded p-1.5 text-white/45 hover:text-white disabled:opacity-25">
                    <ArrowUp className="size-3.5" />
                  </button>
                  <button type="button" onClick={() => moveLink(i, 1)} disabled={i === customLinks.length - 1} aria-label={`Move extra button ${i + 1} down`} className="rounded p-1.5 text-white/45 hover:text-white disabled:opacity-25">
                    <ArrowDown className="size-3.5" />
                  </button>
                  <button type="button" onClick={() => setCustomLinks(customLinks.filter((_, j) => j !== i))} aria-label={`Delete extra button ${i + 1}`} className="rounded-lg p-1.5 text-white/40 hover:bg-red-500/10 hover:text-red-300">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-[0.8rem] text-white/40">No extra buttons.</p>
        )}
      </Card>

      {/* ---------- order ---------- */}
      <Card className="p-5 sm:p-6">
        <h3 className="text-[0.95rem] font-bold text-white">Button order</h3>
        <p className="mb-4 text-[0.78rem] text-white/50">The order of the buttons on the project page. Only buttons with an address that are switched on appear.</p>
        <ol className="space-y-1.5">
          {entries.map((e, i) => {
            const has = Boolean(e.key === "playstore" ? published && playValid : hrefOf(e.key));
            return (
              <li key={e.key} className={cn("flex items-center gap-2 rounded-lg bg-black/25 px-3 py-2 ring-1 ring-white/[0.06] ring-inset", !has && "opacity-50")}>
                <span className="w-6 text-[0.75rem] font-bold text-white/40 tabular-nums">{i + 1}</span>
                <span className="flex-1 text-[0.85rem] font-semibold text-white">{e.name}</span>
                {!has ? <Badge>No address</Badge> : null}
                <button type="button" onClick={() => moveEntry(i, -1)} disabled={i === 0} aria-label={`Move ${e.name} up`} className="rounded p-1.5 text-white/45 hover:text-white disabled:opacity-25">
                  <ArrowUp className="size-3.5" />
                </button>
                <button type="button" onClick={() => moveEntry(i, 1)} disabled={i === entries.length - 1} aria-label={`Move ${e.name} down`} className="rounded p-1.5 text-white/45 hover:text-white disabled:opacity-25">
                  <ArrowDown className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ol>
      </Card>
    </div>
  );
}
