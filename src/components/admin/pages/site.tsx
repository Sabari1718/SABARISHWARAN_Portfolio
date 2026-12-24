"use client";

import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import type { ZodType } from "zod";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FileText,
  History,
  Images,
  LayoutList,
  MousePointer2,
  PanelBottom,
  Palette,
  RotateCcw,
  Rocket,
  Search,
  Trash2,
  Undo2,
} from "lucide-react";
import { useAdmin, useResource } from "../AdminProvider";
import { api, ApiError, formatBytes, timeAgo } from "../api";
import { ImportNotice, SaveBar, SingletonEditor } from "../editors";
import { ColorInput, type Values } from "../fields";
import { useUnsavedWarning } from "../form";
import { MediaThumb, Uploader } from "../media";
import { Badge, Button, Card, ErrorBlock, Field, inputClass, LoadingBlock, PageHeader, SectionTitle, Switch } from "../ui";
import { MODULES } from "@/lib/admin/modules";
import { FOOTER_ENDING_DEFAULTS, FOOTER_ENDING_KEY, type FooterEnding } from "@/lib/content/footer";
import { isSafeColorValue } from "@/lib/content/project-config";
import {
  DEFAULT_LAYOUT,
  DEFAULT_MOTION,
  HOME_SECTIONS,
  layoutSchema,
  motionSchema,
  readLayout,
  readMotion,
  readTheme,
  sectionOrder,
  themeCss,
  themeSchema,
  type HomeSectionId,
  type LayoutSettings,
  type MotionSettings,
  type ThemeSettings,
} from "@/lib/content/site-config";
import { cn } from "@/lib/utils";

/*
 * Pages for the site-wide JSON settings (Theme & Appearance, Animation & Cursor, Section Manager), the version
 * history and the media library. Each settings page edits one JSON column of Website Settings and saves only that
 * column (PUT with the row's updatedAt, so a change made elsewhere is never overwritten silently).
 */

const SETTINGS_URL = "/api/admin/content/settings";
const icon = (I: typeof Palette) => <I className="size-5" aria-hidden="true" />;

function Note({ children }: { children: ReactNode }) {
  return <div className="mb-5 rounded-xl bg-white/[0.03] px-4 py-3 text-[0.83rem] leading-relaxed text-white/60 ring-1 ring-white/[0.06] ring-inset">{children}</div>;
}
const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="font-semibold text-accent-2 underline-offset-4 hover:underline">
    {children}
  </Link>
);

/** A switch with its label shown next to it (the shared Switch only carries an aria-label). */
export function LabelledSwitch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <span className="inline-flex items-center gap-3">
      <Switch checked={checked} onChange={onChange} label={label} />
      <button type="button" onClick={() => onChange(!checked)} className="text-left text-sm font-semibold text-white/85" tabIndex={-1} aria-hidden="true">
        {label}
      </button>
    </span>
  );
}

/* ---------------------------------------------------------------- one JSON column of Website Settings */

type JsonEditorProps<T> = {
  field: "theme" | "motion" | "layout" | "summary" | "siteText";
  read: (raw: unknown) => T;
  schema: ZodType<T>;
  label: string;
  /** runs after a successful save (e.g. to reorder the navigation as well) */
  afterSave?: (value: T) => Promise<void>;
  children: (value: T, set: (update: (v: T) => T) => void, row: Values) => ReactNode;
};

export function SettingsJsonEditor<T>(props: JsonEditorProps<T>) {
  const { data, error, reload } = useResource<{ item: Values | null }>(SETTINGS_URL);
  if (!data) return error ? <ErrorBlock message={error} onRetry={reload} /> : <LoadingBlock />;
  if (!data.item) return <ImportNotice />;
  return <JsonForm key={String(data.item.updatedAt)} row={data.item} onReload={reload} {...props} />;
}

function JsonForm<T>({ field, read, schema, label, afterSave, children, row, onReload }: JsonEditorProps<T> & { row: Values; onReload: () => void }) {
  const { toast, fail, refreshStatus } = useAdmin();
  const initial = useMemo(() => read(row[field]), [read, row, field]);
  const [saved, setSaved] = useState<T>(initial);
  const [value, setValue] = useState<T>(initial);
  const [updatedAt, setUpdatedAt] = useState(String(row.updatedAt ?? ""));
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const formId = useId();
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);
  useUnsavedWarning(dirty);
  const set = useCallback((update: (v: T) => T) => setValue((v) => update(v)), []);

  const save = async () => {
    if (saving || !dirty) return;
    const parsed = schema.safeParse(value);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      toast({ tone: "error", title: "Check the highlighted values", message: `${issue.path.join(" › ") || label}: ${issue.message} Nothing was saved.` });
      return;
    }
    setSaving(true);
    try {
      const { item } = await api<{ item: Values }>("PUT", SETTINGS_URL, { data: { [field]: parsed.data }, updatedAt });
      setSaved(parsed.data);
      setValue(parsed.data);
      setUpdatedAt(String(item.updatedAt ?? ""));
      setConflict(false);
      if (afterSave) await afterSave(parsed.data);
      toast({ tone: "success", title: `${label} saved`, message: "Saved as a draft — preview it, then publish when you want it live." });
      refreshStatus();
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setConflict(true);
      fail("Couldn’t save — nothing was changed", e);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        (document.getElementById(formId) as HTMLFormElement | null)?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [formId]);

  return (
    <div>
      {conflict ? (
        <Card className="mb-4 flex flex-col items-start gap-3 p-4 ring-amber-500/40 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-amber-200">Website Settings were changed in another tab or session. Load the latest version, then make your change again.</p>
          <Button size="sm" onClick={onReload}>
            Load latest
          </Button>
        </Card>
      ) : null}
      <form
        id={formId}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <fieldset disabled={saving} className="min-w-0">
          {children(value, set, row)}
        </fieldset>
      </form>
      <SaveBar dirty={dirty} saving={saving} onCancel={() => setValue(saved)} formId={formId} />
    </div>
  );
}

export function PreviewDraftButton() {
  const { fail } = useAdmin();
  return (
    <Button
      size="sm"
      icon={<Eye className="size-4" />}
      onClick={async () => {
        try {
          await api("POST", "/api/admin/preview");
          window.open("/", "_blank", "noopener");
        } catch (e) {
          fail("Couldn’t open the preview", e);
        }
      }}
    >
      Preview draft site
    </Button>
  );
}

/* ---------------------------------------------------------------- Theme & Appearance */

const THEME_COLORS: { key: keyof ThemeSettings; label: string; help: string }[] = [
  { key: "primary", label: "Primary (brand red)", help: "Buttons, accents, the cinematic glow, cursor and highlights." },
  { key: "secondary", label: "Secondary accent", help: "Hover states and secondary highlights." },
  { key: "background", label: "Page background", help: "The black behind every section." },
  { key: "card", label: "Cards", help: "Card and panel backgrounds." },
  { key: "text", label: "Main text", help: "Body text and white wordmarks." },
  { key: "muted", label: "Muted text", help: "Descriptions, captions and labels." },
  { key: "border", label: "Borders", help: "Hairlines around cards and dividers." },
  { key: "heading", label: "Section headings", help: "Large Bebas Neue headings. Empty = their own colours." },
  { key: "buttonBg", label: "Primary button background", help: "Empty = the primary colour." },
  { key: "buttonText", label: "Primary button text", help: "Empty = white." },
  { key: "buttonHover", label: "Primary button hover", help: "Empty = the secondary colour." },
];

/** themeCss is written for the public site; the preview reuses it with its selectors pointed at the preview box. */
function previewCss(theme: ThemeSettings, scope: string) {
  return themeCss(theme, DEFAULT_MOTION, DEFAULT_LAYOUT)
    .replaceAll(":root:has(#site-shell),.public-palette", scope)
    .replaceAll("html:has(#site-shell)", scope)
    .replaceAll("#site-shell", scope)
    .replace(/</g, "\\3C ");
}

function ThemePreview({ theme }: { theme: ThemeSettings }) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const scope = "#theme-preview";
  return (
    <Card className="p-5 lg:sticky lg:top-4">
      <SectionTitle
        aside={
          <div className="flex gap-1 rounded-lg bg-white/[0.05] p-1" role="group" aria-label="Preview size">
            {(["desktop", "mobile"] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className={cn("rounded-md px-2.5 py-1 text-xs font-semibold capitalize", device === d ? "bg-white/15 text-white" : "text-white/55 hover:text-white")}
              >
                {d}
              </button>
            ))}
          </div>
        }
      >
        Live preview
      </SectionTitle>
      <style dangerouslySetInnerHTML={{ __html: previewCss(theme, scope) }} />
      <div className={cn("mx-auto transition-[max-width] duration-300", device === "mobile" ? "max-w-[360px]" : "max-w-full")}>
        <div id="theme-preview" className="public-palette pointer-events-none overflow-hidden rounded-xl bg-ink p-5 font-body text-fg ring-1 ring-white/10" inert>
          <p className="text-[0.7rem] font-extrabold tracking-[0.3em] text-accent uppercase">Sabari Originals</p>
          <h3 className="font-display mt-1 text-[2.6rem] leading-[0.95] tracking-[0.02em] text-fg">Featured Projects</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">Muted text looks like this — descriptions, captions and the small print under each title.</p>
          <div className="mt-4 rounded-lg border border-line bg-card p-4">
            <p className="text-sm font-bold text-fg">A card</p>
            <p className="mt-1 text-xs text-muted">Cards and panels use the card and border colours.</p>
            <span className="mt-3 inline-block rounded-full bg-accent/15 px-2.5 py-1 text-[0.68rem] font-bold text-accent-2">Secondary accent</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="btn-primary inline-flex h-10 items-center rounded-md bg-accent px-4 text-[0.75rem] font-extrabold tracking-[0.1em] text-white uppercase">Primary button</span>
            <span className="inline-flex h-10 items-center rounded-md border border-line px-4 text-[0.75rem] font-bold tracking-[0.1em] text-fg uppercase">Secondary</span>
          </div>
        </div>
      </div>
      <p className="mt-3 text-xs text-white/45">The preview uses the real site styles. Open “Preview draft site” after saving to see every page.</p>
    </Card>
  );
}

export function ThemePage() {
  return (
    <>
      <PageHeader icon={icon(Palette)} title="Theme & Appearance" description="Colours, fonts and text size for the whole public site." actions={<PreviewDraftButton />} />
      <Note>
        Every value is optional — leave it empty to keep the original cinematic red-and-black design. Colours here take priority over the older colour fields in{" "}
        <A href="/admin/settings">Website Settings</A>; each project keeps its own colours (set them in the project editor). Fonts stay within the design’s Bebas Neue + Inter
        pair.
      </Note>
      <SettingsJsonEditor<ThemeSettings> field="theme" read={readTheme} schema={themeSchema} label="Theme">
        {(theme, set) => (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
            <div className="space-y-5">
              <Card className="p-5 sm:p-6">
                <SectionTitle>Colours</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                  {THEME_COLORS.map(({ key, label, help }) => {
                    const v = theme[key] as string;
                    const id = `theme-${key}`;
                    const invalid = v !== "" && !isSafeColorValue(v);
                    return (
                      <Field key={key} label={label} help={help} htmlFor={id} error={invalid ? "Use a colour such as #E50914 or rgba(229, 9, 36, 0.5)." : undefined}>
                        <ColorInput id={id} value={v} invalid={invalid} onChange={(c) => set((t) => ({ ...t, [key]: c }))} />
                      </Field>
                    );
                  })}
                </div>
              </Card>
              <Card className="p-5 sm:p-6">
                <SectionTitle>Typography</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Heading font" htmlFor="theme-hf">
                    <select id="theme-hf" className={inputClass} value={theme.headingFont} onChange={(e) => set((t) => ({ ...t, headingFont: e.target.value as ThemeSettings["headingFont"] }))}>
                      <option value="">Bebas Neue (design)</option>
                      <option value="body">Inter</option>
                    </select>
                  </Field>
                  <Field label="Body font" htmlFor="theme-bf">
                    <select id="theme-bf" className={inputClass} value={theme.bodyFont} onChange={(e) => set((t) => ({ ...t, bodyFont: e.target.value as ThemeSettings["bodyFont"] }))}>
                      <option value="">Inter (design)</option>
                      <option value="system">Device font</option>
                    </select>
                  </Field>
                  <Field label={`Text size — ${theme.fontScale ?? 100}%`} htmlFor="theme-fs" help="Scales all text on the site. 100% = the design.">
                    <div className="flex items-center gap-3">
                      <input
                        id="theme-fs"
                        type="range"
                        min={85}
                        max={125}
                        step={1}
                        value={theme.fontScale ?? 100}
                        onChange={(e) => set((t) => ({ ...t, fontScale: Number(e.target.value) === 100 ? null : Number(e.target.value) }))}
                        className="w-full accent-[#e50914]"
                      />
                      <Button size="sm" variant="ghost" disabled={theme.fontScale === null} onClick={() => set((t) => ({ ...t, fontScale: null }))}>
                        Reset
                      </Button>
                    </div>
                  </Field>
                  <Field label={`Heading letter spacing — ${theme.headingTracking === null ? "design" : `${theme.headingTracking.toFixed(2)} em`}`} htmlFor="theme-ht">
                    <div className="flex items-center gap-3">
                      <input
                        id="theme-ht"
                        type="range"
                        min={-0.05}
                        max={0.3}
                        step={0.01}
                        value={theme.headingTracking ?? 0.02}
                        onChange={(e) => set((t) => ({ ...t, headingTracking: Math.round(Number(e.target.value) * 100) / 100 }))}
                        className="w-full accent-[#e50914]"
                      />
                      <Button size="sm" variant="ghost" disabled={theme.headingTracking === null} onClick={() => set((t) => ({ ...t, headingTracking: null }))}>
                        Reset
                      </Button>
                    </div>
                  </Field>
                </div>
              </Card>
            </div>
            <ThemePreview theme={theme} />
          </div>
        )}
      </SettingsJsonEditor>
    </>
  );
}

/* ---------------------------------------------------------------- Animation & Cursor */

const MOTION_SWITCHES: { key: Exclude<keyof MotionSettings, "cursorColor">; label: string; help: string }[] = [
  { key: "cursorTrail", label: "Cursor trail", help: "The fading trail that follows the custom cursor." },
  { key: "cursorGlow", label: "Cursor glow", help: "The soft red aura and shadow around the cursor." },
  { key: "scrollReveal", label: "Scroll reveal", help: "Content fades and rises into place as you scroll." },
  { key: "projectTransition", label: "Project page transition", help: "The full-screen poster flight when a project card is opened." },
];

export function MotionPage() {
  return (
    <>
      <PageHeader icon={icon(MousePointer2)} title="Animation & Cursor" description="Cursor look and the site’s motion effects." actions={<PreviewDraftButton />} />
      <Note>
        The opening sequence (name → photo + PLAY → profiles → home) is part of the design and is not changed here. The custom cursor on/off switch and “Reduce motion for
        everyone” stay in <A href="/admin/settings">Website Settings</A>. Visitors whose device asks for reduced motion always get the calm version.
      </Note>
      <SettingsJsonEditor<MotionSettings> field="motion" read={readMotion} schema={motionSchema} label="Animation settings">
        {(motion, set) => (
          <Card className="space-y-5 p-5 sm:p-6">
            <Field
              label="Cursor colour"
              htmlFor="motion-cursor"
              help="Empty = the brand red."
              error={motion.cursorColor && !isSafeColorValue(motion.cursorColor) ? "Use a colour such as #E50914." : undefined}
            >
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <ColorInput
                    id="motion-cursor"
                    value={motion.cursorColor}
                    invalid={Boolean(motion.cursorColor) && !isSafeColorValue(motion.cursorColor)}
                    onChange={(c) => set((m) => ({ ...m, cursorColor: c }))}
                  />
                </div>
                <span
                  aria-hidden="true"
                  className="size-6 shrink-0 rounded-full"
                  style={{
                    background: motion.cursorColor && isSafeColorValue(motion.cursorColor) ? motion.cursorColor : "#E50914",
                    boxShadow: motion.cursorGlow ? `0 0 18px 4px ${motion.cursorColor && isSafeColorValue(motion.cursorColor) ? motion.cursorColor : "#E50914"}` : "none",
                  }}
                />
              </div>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              {MOTION_SWITCHES.map(({ key, label, help }) => (
                <div key={key} className="rounded-xl bg-white/[0.03] p-4 ring-1 ring-white/[0.06] ring-inset">
                  <LabelledSwitch checked={motion[key]} onChange={(v) => set((m) => ({ ...m, [key]: v }))} label={label} />
                  <p className="mt-2 text-xs text-white/50">{help}</p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </SettingsJsonEditor>
    </>
  );
}

/* ---------------------------------------------------------------- Section Manager */

type NavRow = { id: string; sectionId: string; label: string };

/** The navigation links in the new section order: Home first, section links in page order, other links after. */
function navOrder(items: NavRow[], order: HomeSectionId[]) {
  const rank = (x: NavRow) => (x.sectionId === "home" ? -1 : order.indexOf(x.sectionId as HomeSectionId) >= 0 ? order.indexOf(x.sectionId as HomeSectionId) : order.length);
  return [...items]
    .map((x, i) => ({ x, i }))
    .sort((a, b) => rank(a.x) - rank(b.x) || a.i - b.i)
    .map(({ x }) => x.id);
}

export function SectionManagerPage() {
  const { fail } = useAdmin();
  const [syncNav, setSyncNav] = useState(true);

  const afterSave = async (layout: LayoutSettings) => {
    if (!syncNav) return;
    try {
      const { items } = await api<{ items: NavRow[] }>("GET", "/api/admin/content/navItems");
      const ids = navOrder(items, sectionOrder(layout));
      if (ids.join() !== items.map((x) => x.id).join()) await api("POST", "/api/admin/content/navItems/reorder", { ids });
    } catch (e) {
      fail("Sections saved, but the navigation order couldn’t be updated", e);
    }
  };

  return (
    <>
      <PageHeader icon={icon(LayoutList)} title="Section Manager" description="Order, show or hide the home page sections and set the space between them." actions={<PreviewDraftButton />} />
      <Note>
        The hero always comes first. A hidden section also disappears from the navigation. The switches in <A href="/admin/settings">Website Settings</A> still work — a
        section hidden there shows as hidden here too. Edit the menu labels in <A href="/admin/navigation">Navigation</A>.
      </Note>
      <SettingsJsonEditor<LayoutSettings> field="layout" read={readLayout} schema={layoutSchema} label="Section layout" afterSave={afterSave}>
        {(layout, set, row) => {
          const order = sectionOrder(layout);
          const legacyHidden: Partial<Record<HomeSectionId, boolean>> = {
            projects: row.showProjects === false,
            skills: row.showSkills === false,
            experience: row.showStory === false,
            education: row.showStory === false,
            about: row.showAbout === false,
            contact: row.showContact === false,
          };
          const move = (index: number, by: number) =>
            set((l) => {
              const next = sectionOrder(l);
              const [item] = next.splice(index, 1);
              next.splice(index + by, 0, item);
              return { ...l, order: next };
            });
          return (
            <div className="space-y-5">
              <Card className="p-5 sm:p-6">
                <SectionTitle>Home page order</SectionTitle>
                <ol className="space-y-2">
                  <li className="flex items-center gap-3 rounded-xl bg-white/[0.02] px-4 py-3 text-sm text-white/45 ring-1 ring-white/[0.05] ring-inset">
                    <span className="w-6 text-center font-mono text-xs">—</span>Hero (always first)
                  </li>
                  {order.map((id, i) => {
                    const meta = HOME_SECTIONS.find((s) => s.id === id)!;
                    const hidden = layout.hidden.includes(id);
                    return (
                      <li key={id} className={cn("flex flex-wrap items-center gap-3 rounded-xl bg-white/[0.04] px-4 py-3 ring-1 ring-white/[0.07] ring-inset", hidden && "opacity-60")}>
                        <span className="w-6 text-center font-mono text-xs text-white/50">{i + 1}</span>
                        <span className="min-w-0 flex-1 text-sm font-semibold text-white">{meta.label}</span>
                        {legacyHidden[id] ? <Badge tone="warning">Hidden in Website Settings</Badge> : null}
                        <div className="flex items-center gap-1">
                          <Button size="sm" variant="ghost" aria-label={`Move ${meta.label} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                            <ArrowUp className="size-4" />
                          </Button>
                          <Button size="sm" variant="ghost" aria-label={`Move ${meta.label} down`} disabled={i === order.length - 1} onClick={() => move(i, 1)}>
                            <ArrowDown className="size-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-pressed={!hidden}
                            icon={hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                            onClick={() => set((l) => ({ ...l, hidden: hidden ? l.hidden.filter((h) => h !== id) : [...l.hidden, id] }))}
                          >
                            {hidden ? "Hidden" : "Shown"}
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <LabelledSwitch checked={syncNav} onChange={setSyncNav} label="Reorder the navigation links to match when saving" />
                  <Button size="sm" variant="ghost" icon={<RotateCcw className="size-4" />} disabled={!layout.order.length} onClick={() => set((l) => ({ ...l, order: [] }))}>
                    Original order
                  </Button>
                </div>
              </Card>
              <Card className="p-5 sm:p-6">
                <SectionTitle>Spacing</SectionTitle>
                <Field label={`Extra space between sections — ${layout.gap > 0 ? "+" : ""}${layout.gap}px`} htmlFor="layout-gap" help="0 = the design’s spacing. Negative values bring sections closer.">
                  <div className="flex items-center gap-3">
                    <input
                      id="layout-gap"
                      type="range"
                      min={-48}
                      max={160}
                      step={4}
                      value={layout.gap}
                      onChange={(e) => set((l) => ({ ...l, gap: Number(e.target.value) }))}
                      className="w-full accent-[#e50914]"
                    />
                    <Button size="sm" variant="ghost" disabled={layout.gap === 0} onClick={() => set((l) => ({ ...l, gap: 0 }))}>
                      Reset
                    </Button>
                  </div>
                </Field>
              </Card>
            </div>
          );
        }}
      </SettingsJsonEditor>
    </>
  );
}

/* ---------------------------------------------------------------- Publish & version history */

type PublishStatus = { hasContent: boolean; hasChanges: boolean; latest: { version: number; publishedAt: string; note: string | null; publishedBy: string | null } | null };
type Version = { version: number; publishedAt: string; note: string | null; publishedBy: string | null };

export function PublishPage() {
  const { toast, fail, confirm, refreshStatus } = useAdmin();
  const status = useResource<PublishStatus>("/api/admin/publish");
  const versions = useResource<{ items: Version[] }>("/api/admin/publish/versions");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const reloadAll = async () => {
    await Promise.all([status.reload(), versions.reload()]);
    refreshStatus();
  };

  const run = async (key: string, fn: () => Promise<void>, failTitle: string) => {
    setBusy(key);
    try {
      await fn();
      await reloadAll();
    } catch (e) {
      fail(failTitle, e);
    } finally {
      setBusy(null);
    }
  };

  const publishNow = () =>
    run(
      "publish",
      async () => {
        if (!(await confirm({ title: "Publish the draft?", message: "Everything saved as a draft goes live on the public site now.", confirmLabel: "Publish" }))) return;
        const { version } = await api<{ version: number }>("POST", "/api/admin/publish", note.trim() ? { note: note.trim() } : {});
        setNote("");
        toast({ tone: "success", title: `Published version ${version}`, message: "The live site shows it on the next visit." });
      },
      "Publish failed",
    );

  const discard = () =>
    run(
      "discard",
      async () => {
        if (!(await confirm({ title: "Discard every unpublished change?", message: "The draft returns to the live version. This can’t be undone.", confirmLabel: "Discard changes", tone: "danger" })))
          return;
        await api("POST", "/api/admin/publish/discard");
        toast({ tone: "success", title: "Unpublished changes discarded" });
      },
      "Discard failed",
    );

  const restore = (v: Version) =>
    run(
      `restore-${v.version}`,
      async () => {
        if (
          !(await confirm({
            title: `Restore version ${v.version}?`,
            message: "It replaces the current draft (unpublished changes are lost). The live site doesn’t change until you publish.",
            confirmLabel: "Restore into draft",
          }))
        )
          return;
        await api("POST", "/api/admin/publish/restore", { version: v.version });
        toast({ tone: "success", title: `Version ${v.version} restored into the draft`, message: "Preview it, then publish to make it live." });
      },
      "Restore failed",
    );

  const s = status.data;
  return (
    <>
      <PageHeader icon={icon(Rocket)} title="Publish & Versions" description="Preview the draft, publish it, or go back to an earlier version." actions={<PreviewDraftButton />} />
      <div className="space-y-5">
        <Card className="p-5 sm:p-6">
          {!s ? (
            status.error ? (
              <ErrorBlock message={status.error} onRetry={status.reload} />
            ) : (
              <LoadingBlock />
            )
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone={s.hasChanges ? "warning" : "success"}>{s.hasChanges ? "Unpublished changes" : "Everything is live"}</Badge>
                {s.latest ? (
                  <p className="text-sm text-white/60">
                    Live: <span className="font-semibold text-white">version {s.latest.version}</span>, published {timeAgo(s.latest.publishedAt)}
                    {s.latest.publishedBy ? ` by ${s.latest.publishedBy}` : ""}
                  </p>
                ) : (
                  <p className="text-sm text-white/60">Nothing has been published yet.</p>
                )}
              </div>
              <Field label="Note for this version (optional)" htmlFor="publish-note">
                <input id="publish-note" className={inputClass} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. New VA Groups poster" />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" icon={<Rocket className="size-4" />} loading={busy === "publish"} disabled={Boolean(busy) || !s.hasChanges} onClick={publishNow}>
                  Publish now
                </Button>
                <Button variant="ghost" icon={<Undo2 className="size-4" />} loading={busy === "discard"} disabled={Boolean(busy) || !s.hasChanges || !s.latest} onClick={discard}>
                  Discard unpublished changes
                </Button>
              </div>
            </div>
          )}
        </Card>
        <Card className="p-5 sm:p-6">
          <SectionTitle>
            <span className="inline-flex items-center gap-2">
              <History className="size-4" aria-hidden="true" /> Version history
            </span>
          </SectionTitle>
          {!versions.data ? (
            versions.error ? (
              <ErrorBlock message={versions.error} onRetry={versions.reload} />
            ) : (
              <LoadingBlock />
            )
          ) : versions.data.items.length === 0 ? (
            <p className="text-sm text-white/50">No published versions yet.</p>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {versions.data.items.map((v) => {
                const live = s?.latest?.version === v.version;
                return (
                  <li key={v.version} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="w-12 font-mono text-sm font-bold text-white">v{v.version}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-white/80">{v.note || <span className="text-white/40">No note</span>}</p>
                      <p className="text-xs text-white/45">
                        {new Date(v.publishedAt).toLocaleString()}
                        {v.publishedBy ? ` · ${v.publishedBy}` : ""}
                      </p>
                    </div>
                    {live ? (
                      <Badge tone="success">Live</Badge>
                    ) : (
                      <Button size="sm" variant="ghost" icon={<RotateCcw className="size-4" />} loading={busy === `restore-${v.version}`} disabled={Boolean(busy)} onClick={() => void restore(v)}>
                        Restore
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- Media library */

type LibraryItem = {
  id: string;
  kind: string;
  fileName: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string;
  url: string;
  createdAt: string;
  uses: number;
  live: boolean;
};

function AltEditor({ item, onSaved }: { item: LibraryItem; onSaved: (alt: string) => void }) {
  const { toast, fail } = useAdmin();
  const [alt, setAlt] = useState(item.alt ?? "");
  const [saving, setSaving] = useState(false);
  const dirty = alt.trim() !== (item.alt ?? "");
  const save = async () => {
    setSaving(true);
    try {
      await api("PATCH", `/api/admin/media/${item.id}`, { alt: alt.trim() });
      onSaved(alt.trim());
      toast({ tone: "success", title: "Alt text saved" });
    } catch (e) {
      fail("Couldn’t save the alt text", e);
    } finally {
      setSaving(false);
    }
  };
  return (
    <form
      className="flex gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (dirty) void save();
      }}
    >
      <input aria-label={`Alt text for ${item.fileName}`} className={cn(inputClass, "h-8 text-xs")} maxLength={300} value={alt} placeholder="Alt text (describe the image)" onChange={(e) => setAlt(e.target.value)} />
      <Button size="sm" type="submit" disabled={!dirty} loading={saving}>
        Save
      </Button>
    </form>
  );
}

export function MediaPage() {
  const { toast, fail, confirm } = useAdmin();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [sort, setSort] = useState("newest");
  const [unused, setUnused] = useState(false);
  const url = `/api/admin/media?${new URLSearchParams({ ...(query ? { q: query } : {}), ...(kind ? { kind } : {}), sort })}`;
  const { data, error, reload, setData } = useResource<{ items: LibraryItem[] }>(url);

  useEffect(() => {
    const t = window.setTimeout(() => setQuery(q.trim()), 300);
    return () => window.clearTimeout(t);
  }, [q]);

  const remove = async (m: LibraryItem) => {
    let usage: { uses: string[]; live: boolean } = { uses: [], live: false };
    try {
      usage = (await api<{ usage: typeof usage }>("GET", `/api/admin/media/${m.id}`)).usage;
    } catch (e) {
      fail("Couldn’t check where the file is used", e);
      return;
    }
    if (usage.uses.length || usage.live) {
      toast({
        tone: "error",
        title: "This file can’t be deleted yet",
        message: usage.uses.length ? `It is still used: ${usage.uses.join(", ")}. Remove it from those places first.` : "The live site still shows it. Publish your changes first.",
      });
      return;
    }
    if (!(await confirm({ title: `Delete ${m.fileName}?`, message: "It is used nowhere. The file is removed permanently.", confirmLabel: "Delete", tone: "danger" }))) return;
    try {
      await api("DELETE", `/api/admin/media/${m.id}`);
      setData((d) => (d ? { items: d.items.filter((x) => x.id !== m.id) } : d));
      toast({ tone: "success", title: "File deleted" });
    } catch (e) {
      fail("Delete failed", e);
    }
  };

  const items = (data?.items ?? []).filter((m) => !unused || (m.uses === 0 && !m.live));
  const total = data?.items.reduce((a, m) => a + m.size, 0) ?? 0;

  return (
    <>
      <PageHeader icon={icon(Images)} title="Media Library" description="Every uploaded image, video and document, where it is used, and its alt text." />
      <div className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-5">
            <p className="mb-3 text-sm font-semibold text-white">Images & videos</p>
            <Uploader accept="image|video" multiple onUploaded={() => void reload()} />
          </Card>
          <Card className="p-5">
            <p className="mb-3 text-sm font-semibold text-white">Documents (PDF)</p>
            <Uploader accept="document" onUploaded={() => void reload()} />
          </Card>
        </div>
        <Card className="flex flex-wrap items-end gap-3 p-4">
          <div className="relative min-w-[14rem] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
            <input aria-label="Search media" className={cn(inputClass, "pl-9")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by file name or alt text" />
          </div>
          <select aria-label="Type" className={cn(inputClass, "w-auto")} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">All types</option>
            <option value="image">Images</option>
            <option value="video">Videos</option>
            <option value="document">Documents</option>
          </select>
          <select aria-label="Sort" className={cn(inputClass, "w-auto")} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name</option>
            <option value="size">Largest first</option>
          </select>
          <LabelledSwitch checked={unused} onChange={setUnused} label="Only unused" />
        </Card>
        {!data ? (
          error ? (
            <ErrorBlock message={error} onRetry={reload} />
          ) : (
            <LoadingBlock />
          )
        ) : items.length === 0 ? (
          <Card className="p-6 text-sm text-white/60">{data.items.length ? "No file matches these filters." : "No files uploaded yet."}</Card>
        ) : (
          <>
            <p className="text-xs text-white/45">
              {items.length} file{items.length === 1 ? "" : "s"} · {formatBytes(total)} in this view
            </p>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((m) => (
                <Card key={m.id} className="flex flex-col gap-3 p-3">
                  <div className="flex min-w-0 items-start gap-3">
                    {m.kind === "document" ? (
                      <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-white/50">
                        <FileText className="size-6" aria-hidden="true" />
                      </div>
                    ) : (
                      <MediaThumb media={m} className="size-16 shrink-0 rounded-lg" />
                    )}
                    <div className="min-w-0 flex-1">
                      <a href={m.url} target="_blank" rel="noopener" className="block truncate text-sm font-semibold text-white hover:underline">
                        {m.fileName}
                      </a>
                      <p className="text-xs text-white/50">
                        {[m.width && m.height ? `${m.width} × ${m.height}` : null, formatBytes(m.size), timeAgo(m.createdAt)].filter(Boolean).join(" · ")}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Badge>{m.kind}</Badge>
                        {m.live ? <Badge tone="success">On the live site</Badge> : null}
                        {m.uses ? <Badge tone="accent">Used {m.uses}×</Badge> : !m.live ? <Badge tone="warning">Unused</Badge> : null}
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => void remove(m)} aria-label={`Delete ${m.fileName}`}>
                      <Trash2 className="size-4 text-red-400" />
                    </Button>
                  </div>
                  {m.kind === "image" ? (
                    <AltEditor item={m} onSaved={(alt) => setData((d) => (d ? { items: d.items.map((x) => (x.id === m.id ? { ...x, alt } : x)) } : d))} />
                  ) : null}
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}


/* ---------------------------------------------------------------- Footer */

type SectionRow = { key: string; eyebrow: string; title: string; accent: string; subtitle: string; description: string };
const FOOTER_SETTINGS_FIELDS = ["footerText", "copyrightText", "footerCredit"];

function FooterEndingForm({ initial, onReload }: { initial: FooterEnding; onReload: () => void }) {
  const { toast, fail, refreshStatus } = useAdmin();
  const [saved, setSaved] = useState(initial);
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);
  const formId = useId();
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);
  useUnsavedWarning(dirty);
  const set = (k: keyof FooterEnding) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValue((v) => ({ ...v, [k]: e.target.value }));

  const save = async () => {
    if (!dirty || saving) return;
    if (!value.line1.trim()) {
      toast({ tone: "error", title: "Headline line 1 is required", message: "Nothing was saved." });
      return;
    }
    setSaving(true);
    try {
      await api("PUT", `/api/admin/content/sections/${FOOTER_ENDING_KEY}`, {
        data: { eyebrow: value.eyebrow.trim(), title: value.line1.trim(), accent: value.line2.trim(), description: value.paragraph.trim(), subtitle: value.closing.trim() },
      });
      setSaved(value);
      toast({ tone: "success", title: "Footer ending saved", message: "Saved as a draft — publish when you want it live." });
      refreshStatus();
      onReload();
    } catch (e) {
      fail("Couldn’t save — nothing was changed", e);
    } finally {
      setSaving(false);
    }
  };

  const fields: { k: keyof FooterEnding; label: string; help?: string; max: number; area?: boolean }[] = [
    { k: "eyebrow", label: "Small heading", max: 60 },
    { k: "line1", label: "Headline line 1 (white)", max: 120 },
    { k: "line2", label: "Headline line 2 (red)", max: 120 },
    { k: "paragraph", label: "Paragraph", max: 600, area: true },
    { k: "closing", label: "Closing tag", help: "e.g. TO BE CONTINUED...", max: 120 },
  ];

  return (
    <>
      <form
        id={formId}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <fieldset disabled={saving} className="min-w-0">
          <Card className="p-5 sm:p-6">
            <SectionTitle
              aside={
                <Button size="sm" variant="ghost" icon={<RotateCcw className="size-4" />} onClick={() => setValue(FOOTER_ENDING_DEFAULTS)}>
                  Original text
                </Button>
              }
            >
              Cinematic ending
            </SectionTitle>
            <p className="mb-4 text-[0.83rem] text-white/55">The closing words at the very bottom of every page. Leave a line empty to hide it (line 1 is required).</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map(({ k, label, help, max, area }) => (
                <Field key={k} label={label} help={help} htmlFor={`footer-${k}`}>
                  {area ? (
                    <textarea id={`footer-${k}`} className={cn(inputClass, "min-h-24")} maxLength={max} value={value[k]} onChange={set(k)} />
                  ) : (
                    <input id={`footer-${k}`} className={inputClass} maxLength={max} value={value[k]} onChange={set(k)} />
                  )}
                </Field>
              ))}
            </div>
          </Card>
        </fieldset>
      </form>
      <SaveBar dirty={dirty} saving={saving} onCancel={() => setValue(saved)} formId={formId} />
    </>
  );
}

function FooterEndingEditor() {
  const { data, error, reload } = useResource<{ items: SectionRow[] }>("/api/admin/content/sections");
  if (!data) return error ? <ErrorBlock message={error} onRetry={reload} /> : <LoadingBlock />;
  const row = data.items.find((s) => s.key === FOOTER_ENDING_KEY);
  const initial: FooterEnding = row
    ? { eyebrow: row.eyebrow, line1: row.title, line2: row.accent, paragraph: row.description, closing: row.subtitle }
    : FOOTER_ENDING_DEFAULTS;
  return <FooterEndingForm key={JSON.stringify(initial)} initial={initial} onReload={reload} />;
}

export function FooterPage() {
  const hide = MODULES.settings.fields.map((f) => f.name).filter((n) => !FOOTER_SETTINGS_FIELDS.includes(n));
  return (
    <>
      <PageHeader icon={icon(PanelBottom)} title="Footer" description="The footer’s text, closing words and copyright line." actions={<PreviewDraftButton />} />
      <Note>
        Social icons in the footer are chosen in <A href="/admin/contact">Social & Contact</A> (“Show in footer”), and the logo comes from{" "}
        <A href="/admin/navigation">Navigation & Logo</A>.
      </Note>
      <div className="space-y-5">
        <FooterEndingEditor />
        <SettingsJsonEditor<LayoutSettings> field="layout" read={readLayout} schema={layoutSchema} label="Copyright line">
          {(layout, set) => (
            <Card className="p-5 sm:p-6">
              <LabelledSwitch checked={layout.footerCopyright} onChange={(v) => set((l) => ({ ...l, footerCopyright: v }))} label="Show the copyright and credit line under the ending" />
              <p className="mt-2 text-xs text-white/50">Off = the current design (no copyright bar). The text itself is edited below.</p>
            </Card>
          )}
        </SettingsJsonEditor>
        <SingletonEditor moduleKey="settings" title="Footer text, copyright and credit" hide={hide} />
      </div>
    </>
  );
}
