"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Info, Plus, RotateCcw, Save, ScrollText, Trash2, Type } from "lucide-react";
import { MODULES } from "@/lib/admin/modules";
import { SITE_TEXT_DEFAULTS, SITE_TEXT_GROUPS, SITE_TEXT_MAX, type SiteTextKey } from "@/lib/content/site-text";
import {
  DEFAULT_SUMMARY_STATS,
  readSummary,
  SUMMARY_SOURCE_LABELS,
  SUMMARY_STAT_SOURCES,
  summarySchema,
  type SummarySettings,
  type SummaryStat,
  type SummaryStatSource,
} from "@/lib/content/summary";
import { useAdmin, useResource } from "../AdminProvider";
import { api } from "../api";
import { SingletonEditor } from "../editors";
import { ColorInput, type Values } from "../fields";
import { SummaryHeadingCard } from "../SummaryHeadingCard";
import { Badge, Button, Card, Field, inputClass, PageHeader, SectionTitle, Switch } from "../ui";
import { LabelledSwitch, PreviewDraftButton, SettingsJsonEditor } from "./site";
import { z } from "zod";
import { cn } from "@/lib/utils";

/*
 * PROFESSIONAL SUMMARY (admin → Professional Summary) — in the order the section shows it: the heading, your details
 * (shared with the Personal Profile, so they are never stored twice), which details show, the statistics cards (their
 * own, independent of the Core Stack numbers) and the resume banner. Plus SITE TEXT: the fixed interface words.
 */

function Hint({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-white/[0.03] px-4 py-3 text-[0.83rem] leading-relaxed text-white/60 ring-1 ring-white/[0.06] ring-inset">
      <Info className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="font-semibold text-accent-2 underline-offset-4 hover:underline">
    {children}
  </Link>
);

/** The profile fields the summary shows; the rest of the profile stays on its own page. */
const SUMMARY_PROFILE_FIELDS = ["fullName", "title", "summary", "experience", "location", "email"];
const PROFILE_HIDE = MODULES.profile.fields.map((f) => f.name).filter((n) => !SUMMARY_PROFILE_FIELDS.includes(n));

/* ---------------------------------------------------------------- what the automatic cards count right now */

type Counted = Record<Exclude<SummaryStatSource, "manual">, { value: string; label: string } | null>;

function experienceStat(experience: string) {
  const m = /^\s*([\d.,]+\+?)\s*(.*)$/.exec(experience);
  if (!m) return experience ? { value: experience, label: "Hands-on experience" } : null;
  const unit = (m[2] || "year").trim();
  return { value: m[1], label: `${unit.charAt(0).toUpperCase()}${unit.slice(1)} of hands-on experience` };
}

/** The draft's counts, as the site will count them (published roles and projects only). */
function useCounted(): Counted | null {
  const profile = useResource<{ item: Values | null }>("/api/admin/content/profile");
  const roles = useResource<{ items: Values[] }>("/api/admin/content/experience");
  const projects = useResource<{ items: Values[] }>("/api/admin/projects");
  return useMemo(() => {
    if (!profile.data || !roles.data || !projects.data) return null;
    const live = roles.data.items.filter((r) => r.published !== false);
    const shown = projects.data.items.filter((p) => p.published !== false);
    const allFlutter = live.length > 0 && live.every((r) => /flutter/i.test(String(r.title ?? "")));
    return {
      experience: experienceStat(String(profile.data.item?.experience ?? "")),
      roles: { value: String(live.length), label: allFlutter ? "Flutter roles" : "Roles" },
      projects: { value: String(shown.length), label: "Projects in the portfolio" },
      play: { value: String(shown.filter((p) => p.status === "Live on Google Play").length), label: "Apps live on Google Play" },
    };
  }, [profile.data, roles.data, projects.data]);
}

/* ---------------------------------------------------------------- the page */

export function ProfessionalSummaryPage() {
  return (
    <>
      <PageHeader
        icon={<ScrollText className="size-5" aria-hidden="true" />}
        title="Professional Summary"
        description="The summary panel, its statistics cards and the resume banner at the end of the Skills section — in the order they appear."
        actions={<PreviewDraftButton />}
      />
      <Hint>
        Everything here is saved as a draft. Check it with “Preview draft site”, then <A href="/admin/publish">publish</A>. The statistics cards are separate from the{" "}
        <A href="/admin/core-stack">Core Stack numbers</A>: changing one never changes the other.
      </Hint>

      <SummaryHeadingCard />

      <div className="mt-8">
        <SingletonEditor
          moduleKey="profile"
          title="Your details"
          description="Name, title, summary and contact details — shared with your Personal Profile (the hero, About and Contact read the same values). LinkedIn and GitHub come from Social & Contact."
          hide={PROFILE_HIDE}
        />
      </div>

      <div className="mt-8">
        <SettingsJsonEditor<SummarySettings> field="summary" read={readSummary} schema={summarySchema as unknown as z.ZodType<SummarySettings>} label="Professional Summary">
          {(value, set) => <SummaryForm value={value} set={set} />}
        </SettingsJsonEditor>
      </div>
    </>
  );
}

function SummaryForm({ value, set }: { value: SummarySettings; set: (update: (v: SummarySettings) => SummarySettings) => void }) {
  const counted = useCounted();
  const stats = value.stats ?? DEFAULT_SUMMARY_STATS;
  const custom = value.stats !== undefined;
  const setStats = (next: SummaryStat[]) => set((v) => ({ ...v, stats: next }));
  const patchStat = (i: number, patch: Partial<SummaryStat>) => setStats(stats.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const moveStat = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= stats.length) return;
    const next = [...stats];
    [next[i], next[j]] = [next[j], next[i]];
    setStats(next);
  };
  const show = value.show;
  const banner = value.banner;
  const setShow = (patch: Partial<SummarySettings["show"]>) => set((v) => ({ ...v, show: { ...v.show, ...patch } }));
  const setBanner = (patch: Partial<SummarySettings["banner"]>) => set((v) => ({ ...v, banner: { ...v.banner, ...patch } }));

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <SectionTitle>Shown in the summary panel</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <LabelledSwitch checked={show.identity} onChange={(v) => setShow({ identity: v })} label="Name and title line" />
          <LabelledSwitch checked={show.summary} onChange={(v) => setShow({ summary: v })} label="Summary text" />
          <LabelledSwitch checked={show.location} onChange={(v) => setShow({ location: v })} label="Location" />
          <LabelledSwitch checked={show.email} onChange={(v) => setShow({ email: v })} label="Email" />
          <LabelledSwitch checked={show.linkedin} onChange={(v) => setShow({ linkedin: v })} label="LinkedIn" />
          <LabelledSwitch checked={show.github} onChange={(v) => setShow({ github: v })} label="GitHub" />
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <SectionTitle>Statistics cards</SectionTitle>
            <p className="-mt-2 text-[0.8rem] text-white/50">
              Each card counts automatically or shows your own value (e.g. 1.5+, 10+, 2 Years) — your own values are never recalculated.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <LabelledSwitch checked={value.showStats} onChange={(v) => set((x) => ({ ...x, showStats: v }))} label="Show the cards" />
            {custom ? (
              <Button type="button" size="sm" variant="ghost" onClick={() => set((v) => ({ ...v, stats: undefined }))} title="Back to the original four automatic cards">
                <RotateCcw className="size-3.5" aria-hidden="true" /> Original cards
              </Button>
            ) : null}
          </div>
        </div>

        <ol className="space-y-3">
          {stats.map((s, i) => {
            const auto = s.source === "manual" ? null : (counted?.[s.source] ?? null);
            const shownValue = s.source === "manual" ? s.value : (auto?.value ?? "");
            const shownLabel = s.label || auto?.label || "";
            return (
              <li key={s.id} className={cn("rounded-xl bg-black/25 p-4 ring-1 ring-white/[0.07] ring-inset", !s.visible && "opacity-60")}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-[0.85rem] font-bold text-white">
                    Card {i + 1} {s.visible ? null : <Badge tone="warning">Hidden</Badge>}
                    {s.source === "manual" ? <Badge>My own value</Badge> : <Badge tone="success">Automatic</Badge>}
                  </p>
                  <div className="flex items-center gap-1">
                    <Switch checked={s.visible} onChange={(v) => patchStat(i, { visible: v })} label={`Show card ${i + 1}`} />
                    <Button type="button" variant="ghost" size="sm" disabled={i === 0} onClick={() => moveStat(i, -1)} aria-label={`Move card ${i + 1} up`}>
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="sm" disabled={i === stats.length - 1} onClick={() => moveStat(i, 1)} aria-label={`Move card ${i + 1} down`}>
                      <ArrowDown className="size-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setStats(stats.filter((_, j) => j !== i))} aria-label={`Delete card ${i + 1}`}>
                      <Trash2 className="size-3.5 text-red-400" />
                    </Button>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_13rem]">
                  <div className="grid gap-3 md:grid-cols-2">
                    <Field label="Value" htmlFor={`sum-src-${s.id}`}>
                      <select
                        id={`sum-src-${s.id}`}
                        value={s.source}
                        onChange={(e) => {
                          const source = e.target.value as SummaryStatSource;
                          // switching to your own value starts from what the card shows now
                          patchStat(i, source === "manual" ? { source, value: s.value || shownValue, label: s.label || shownLabel } : { source });
                        }}
                        className={inputClass}
                      >
                        {SUMMARY_STAT_SOURCES.map((src) => (
                          <option key={src} value={src}>
                            {SUMMARY_SOURCE_LABELS[src]}
                          </option>
                        ))}
                      </select>
                    </Field>
                    {s.source === "manual" ? (
                      <Field label="Your value" htmlFor={`sum-val-${s.id}`}>
                        <input id={`sum-val-${s.id}`} value={s.value} maxLength={24} placeholder="e.g. 1.5+" onChange={(e) => patchStat(i, { value: e.target.value })} className={inputClass} />
                      </Field>
                    ) : (
                      <Field label="Counted now" htmlFor={`sum-auto-${s.id}`}>
                        <input id={`sum-auto-${s.id}`} value={counted ? (auto?.value ?? "— (nothing to count)") : "…"} readOnly className={cn(inputClass, "text-white/60")} />
                      </Field>
                    )}
                    <Field label="Label" htmlFor={`sum-label-${s.id}`} help={s.source !== "manual" ? "Empty = the automatic label." : undefined}>
                      <input
                        id={`sum-label-${s.id}`}
                        value={s.label}
                        maxLength={80}
                        placeholder={auto?.label ?? "Label"}
                        onChange={(e) => patchStat(i, { label: e.target.value })}
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Number colour" htmlFor={`sum-vc-${s.id}`}>
                      <ColorInput id={`sum-vc-${s.id}`} value={s.valueColor} onChange={(v) => patchStat(i, { valueColor: v })} invalid={false} placeholder="Empty = white" />
                    </Field>
                    <Field label="Label colour" htmlFor={`sum-lc-${s.id}`}>
                      <ColorInput id={`sum-lc-${s.id}`} value={s.labelColor} onChange={(v) => patchStat(i, { labelColor: v })} invalid={false} placeholder="Empty = muted grey" />
                    </Field>
                    <Field label="Accent colour (glow and dot)" htmlFor={`sum-ac-${s.id}`}>
                      <ColorInput id={`sum-ac-${s.id}`} value={s.accentColor} onChange={(v) => patchStat(i, { accentColor: v })} invalid={false} placeholder="Empty = brand red" />
                    </Field>
                  </div>
                  {/* live preview: the card as the site draws it */}
                  <div
                    aria-hidden="true"
                    className="relative self-start overflow-hidden rounded-xl bg-[linear-gradient(150deg,rgba(var(--brand-rgb),0.209),rgba(21,19,22,0.9)_60%)] p-5 ring-1 ring-white/[0.07] ring-inset"
                    style={s.accentColor ? { backgroundImage: `linear-gradient(150deg, color-mix(in srgb, ${s.accentColor} 21%, transparent), rgba(21,19,22,0.9) 60%)` } : undefined}
                  >
                    <p className="font-display text-[3.4rem] leading-none text-white" style={s.valueColor ? { color: s.valueColor } : undefined}>
                      {shownValue || "—"}
                    </p>
                    <p className="mt-2 text-[0.8rem] leading-snug font-semibold text-white/55" style={s.labelColor ? { color: s.labelColor } : undefined}>
                      {shownLabel || "Label"}
                    </p>
                    <span
                      className="absolute top-4 right-4 size-1.5 rounded-full bg-accent-2 shadow-[0_0_10px_rgba(var(--brand-rgb),0.9)]"
                      style={s.accentColor ? { backgroundColor: s.accentColor, boxShadow: `0 0 10px ${s.accentColor}` } : undefined}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        {!stats.length ? <p className="rounded-xl bg-black/20 p-4 text-[0.82rem] text-white/50">No cards — the summary panel takes the full width.</p> : null}
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="mt-4"
          disabled={stats.length >= 8}
          onClick={() =>
            setStats([...stats, { id: `s-${Date.now().toString(36)}`, source: "manual", value: "", label: "", valueColor: "", labelColor: "", accentColor: "", visible: true }])
          }
        >
          <Plus className="size-3.5" aria-hidden="true" /> Add card
        </Button>
      </Card>

      <Card className="p-5 sm:p-6">
        <SectionTitle>Resume banner</SectionTitle>
        <p className="-mt-2 mb-4 text-[0.8rem] text-white/50">
          The banner under the summary. Its heading and description are edited just below; the PDF itself in <A href="/admin/resume">Resume</A>.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <LabelledSwitch checked={banner.visible} onChange={(v) => setBanner({ visible: v })} label="Show the banner" />
          <span />
          <LabelledSwitch checked={banner.showDownload} onChange={(v) => setBanner({ showDownload: v })} label="Download button (when a resume is uploaded)" />
          <Field label="Download button text" htmlFor="sum-dl">
            <input id="sum-dl" value={banner.downloadLabel} maxLength={40} placeholder="Empty = your resume button label" onChange={(e) => setBanner({ downloadLabel: e.target.value })} className={inputClass} />
          </Field>
          <LabelledSwitch checked={banner.showEmail} onChange={(v) => setBanner({ showEmail: v })} label="Email button" />
          <Field label="Email button text" htmlFor="sum-em">
            <input id="sum-em" value={banner.emailLabel} maxLength={40} placeholder="Email me" onChange={(e) => setBanner({ emailLabel: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Email button goes to" htmlFor="sum-href" help="Empty = your email address (Personal Profile) with the Contact section’s subject. Or mailto:… / https://…">
            <input id="sum-href" value={banner.emailHref} maxLength={500} placeholder="mailto:you@example.com" onChange={(e) => setBanner({ emailHref: e.target.value })} className={inputClass} inputMode="url" />
          </Field>
          <Field label="Banner colour" htmlFor="sum-bc">
            <ColorInput id="sum-bc" value={banner.accentColor} onChange={(v) => setBanner({ accentColor: v })} invalid={false} placeholder="Empty = wine and burgundy" />
          </Field>
        </div>
        <div className="mt-6">
          <SectionCopyCard sectionKey="story-cta" defaults={BANNER_DEFAULTS} />
        </div>
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------- a section's heading + description (own save) */

/** The banner's original wording (Reset to default). */
const BANNER_DEFAULTS = { title: "Take the full resume with you", description: "Two pages, PDF — experience, projects and education." };

function SectionCopyCard({ sectionKey, defaults }: { sectionKey: string; defaults: { title: string; description: string } }) {
  const { toast, fail, refreshStatus } = useAdmin();
  const [saved, setSaved] = useState<{ title: string; description: string } | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    () =>
      api<{ items?: { key: string; title: string; description: string }[] }>("GET", "/api/admin/content/sections")
        .then((res) => {
          const row = res.items?.find((s) => s.key === sectionKey);
          const next = row ? { title: row.title, description: row.description } : defaults;
          setSaved(next);
          setTitle(next.title);
          setDescription(next.description);
        })
        .catch((e) => fail("Couldn’t load the banner text", e)),
    [sectionKey, defaults, fail],
  );
  useEffect(() => {
    void load();
  }, [load]);

  if (!saved) return null;
  const dirty = title !== saved.title || description !== saved.description;
  const save = async () => {
    setSaving(true);
    try {
      await api("PUT", `/api/admin/content/sections/${sectionKey}`, { data: { title: title.trim() || defaults.title, description } });
      setSaved({ title: title.trim() || defaults.title, description });
      toast({ tone: "success", title: "Banner text saved as a draft" });
      refreshStatus();
    } catch (e) {
      fail("Couldn’t save the banner text", e);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="space-y-3 rounded-xl bg-black/25 p-4 ring-1 ring-white/[0.07] ring-inset">
      <p className="text-[0.82rem] font-semibold text-white/85">Banner heading and description</p>
      <Field label="Heading" htmlFor={`sc-${sectionKey}-t`}>
        <input id={`sc-${sectionKey}-t`} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
      </Field>
      <Field label="Description" htmlFor={`sc-${sectionKey}-d`} help="Empty = no description line.">
        <textarea id={`sc-${sectionKey}-d`} rows={2} value={description} maxLength={600} onChange={(e) => setDescription(e.target.value)} className={cn(inputClass, "resize-y")} />
      </Field>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            setTitle(defaults.title);
            setDescription(defaults.description);
          }}
        >
          <RotateCcw className="size-3.5" aria-hidden="true" /> Reset to default
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={!dirty || saving}
          onClick={() => {
            setTitle(saved.title);
            setDescription(saved.description);
          }}
        >
          Cancel
        </Button>
        <Button type="button" size="sm" disabled={!dirty || saving} onClick={() => void save()}>
          <Save className="size-3.5" aria-hidden="true" /> {saving ? "Saving…" : "Save draft"}
        </Button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Site text */

const readSiteTextDraft = (raw: unknown): Partial<Record<SiteTextKey, string>> => {
  const out: Partial<Record<SiteTextKey, string>> = {};
  if (raw && typeof raw === "object" && !Array.isArray(raw))
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (k in SITE_TEXT_DEFAULTS && typeof v === "string") out[k as SiteTextKey] = v;
  return out;
};
const siteTextFormSchema = z.record(z.string(), z.string().max(SITE_TEXT_MAX, `Each text: at most ${SITE_TEXT_MAX} characters.`)) as unknown as z.ZodType<Partial<Record<SiteTextKey, string>>>;

export function SiteTextPage() {
  const [q, setQ] = useState("");
  const search = q.trim().toLowerCase();
  return (
    <>
      <PageHeader
        icon={<Type className="size-5" aria-hidden="true" />}
        title="Site text"
        description="The fixed words of the interface — buttons, captions and the section titles of project pages. Each field shows the original wording; type your own to replace it, empty it to go back."
        actions={<PreviewDraftButton />}
      />
      <div className="mb-5">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a text…" aria-label="Find a text" className={cn(inputClass, "max-w-sm")} />
      </div>
      <SettingsJsonEditor field="siteText" read={readSiteTextDraft} schema={siteTextFormSchema} label="Site text">
        {(value, set) => (
          <div className="space-y-6">
            {SITE_TEXT_GROUPS.map((g) => {
              const items = g.items.filter(([key, label, text]) => !search || `${key} ${label} ${text} ${value[key as SiteTextKey] ?? ""}`.toLowerCase().includes(search));
              if (!items.length) return null;
              const changed = g.items.filter(([key]) => value[key as SiteTextKey]?.trim()).length;
              return (
                <Card key={g.id} className="p-5 sm:p-6">
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h2 className="text-[0.95rem] font-bold text-white">{g.title}</h2>
                      <p className="text-[0.76rem] text-white/45">{g.where}</p>
                    </div>
                    {changed ? <Badge tone="accent">{changed} changed</Badge> : null}
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {items.map(([key, label, text]) => {
                      const v = value[key as SiteTextKey] ?? "";
                      return (
                        <Field
                          key={key}
                          label={label}
                          htmlFor={`st-${key}`}
                          aside={
                            v ? (
                              <button
                                type="button"
                                onClick={() => set((x) => ({ ...x, [key]: "" }))}
                                className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-accent-2 hover:underline"
                              >
                                <RotateCcw className="size-3" aria-hidden="true" /> Original
                              </button>
                            ) : null
                          }
                        >
                          <input
                            id={`st-${key}`}
                            value={v}
                            placeholder={text}
                            maxLength={SITE_TEXT_MAX}
                            onChange={(e) => set((x) => ({ ...x, [key]: e.target.value }))}
                            className={inputClass}
                          />
                        </Field>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </SettingsJsonEditor>
      <p className="mt-4 text-[0.75rem] text-white/40">
        Names that screen readers announce for page regions stay as built; everything a visitor reads is here or in its own section’s editor.
      </p>
    </>
  );
}
