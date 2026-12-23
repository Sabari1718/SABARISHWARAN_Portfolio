"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Rocket, RotateCcw, Save } from "lucide-react";
import { useAdmin } from "./AdminProvider";
import { api } from "./api";
import { Button, Card, SectionTitle, inputClass } from "./ui";
import {
  DEFAULT_ABOUT_PROFILE_CARD,
  parseAboutProfileCard,
  type AboutProfileCardConfig,
} from "@/lib/content/about-card";
import { cn } from "@/lib/utils";

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="mb-1 block text-[0.72rem] font-semibold text-white/70">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={/^#[0-9A-Fa-f]{6}$/.test(value) ? value : "#FFFFFF"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-9 w-10 cursor-pointer rounded-lg border border-white/15 bg-black/40 p-0.5"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#FFFFFF"
          className={cn(inputClass, "font-mono text-xs uppercase")}
        />
      </div>
    </div>
  );
}

export function AboutProfileCardSettings() {
  const { toast, fail } = useAdmin();
  const [saved, setSaved] = useState<AboutProfileCardConfig>(DEFAULT_ABOUT_PROFILE_CARD);
  const [cfg, setCfg] = useState<AboutProfileCardConfig>(DEFAULT_ABOUT_PROFILE_CARD);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  /* state is set in the promise callbacks (`loading` starts true and this only runs on mount) */
  const load = useCallback(
    () =>
      api<{ items?: { key: string; description: string }[] }>("GET", "/api/admin/content/sections")
        .then((res) => {
          const row = res.items?.find((s) => s.key === "about_profile_card");
          if (row?.description) {
            const parsed = parseAboutProfileCard(row.description);
            setSaved(parsed);
            setCfg(parsed);
          }
        })
        .catch(() => {
          /* use defaults */
        })
        .finally(() => setLoading(false)),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = JSON.stringify(cfg) !== JSON.stringify(saved);

  async function saveDraft() {
    setSaving(true);
    try {
      await api("PUT", "/api/admin/content/sections/about_profile_card", {
        title: "About Profile Card",
        description: JSON.stringify(cfg),
      });
      setSaved(cfg);
      toast({ tone: "success", title: "Profile Card styling saved as draft" });
    } catch (e) {
      fail("Failed to save Profile Card styling", e);
    } finally {
      setSaving(false);
    }
  }

  async function publishNow() {
    setPublishing(true);
    try {
      if (dirty) {
        await api("PUT", "/api/admin/content/sections/about_profile_card", {
          title: "About Profile Card",
          description: JSON.stringify(cfg),
        });
        setSaved(cfg);
      }
      await api("POST", "/api/admin/publish", { note: "Updated About Profile Card styling" });
      toast({ tone: "success", title: "Published to live site!" });
    } catch (e) {
      fail("Publish failed", e);
    } finally {
      setPublishing(false);
    }
  }

  if (loading) return null;

  return (
    <Card className="mt-8 space-y-6 p-5">
      <SectionTitle>Profile Card</SectionTitle>

      {/* Live Preview */}
      <div className="rounded-xl bg-[#050505] p-5 ring-1 ring-white/[0.08]">
        <p className="mb-3 text-[0.68rem] font-extrabold tracking-[0.22em] text-white/40 uppercase">Live Profile Card Preview</p>
        <div className="relative rounded-xl bg-gradient-to-t from-black via-[#121013] to-[#1a080c] p-5 ring-1 ring-white/10">
          {cfg.showEpisode && cfg.episodeLabel ? (
            <p className="mb-6 text-[0.62rem] font-extrabold tracking-[0.24em] uppercase" style={{ color: cfg.episodeColor }}>
              {cfg.episodeLabel}
            </p>
          ) : null}
          <p className="font-display text-[2rem] leading-none tracking-[0.02em] uppercase">
            <span style={{ color: cfg.primaryNameColor }}>{cfg.primaryName}</span>
            {cfg.highlightName ? (
              <>
                {" "}
                <span style={{ color: cfg.highlightNameColor }}>{cfg.highlightName}</span>
              </>
            ) : null}
          </p>
          <p className="mt-1.5 text-sm font-semibold">
            <span style={{ color: cfg.primaryTitleColor }}>{cfg.primaryTitle}</span>
            {cfg.secondaryTitle ? (
              <>
                <span style={{ color: cfg.separatorColor }}> {cfg.separator} </span>
                <span style={{ color: cfg.secondaryTitleColor }}>{cfg.secondaryTitle}</span>
              </>
            ) : null}
          </p>
        </div>
      </div>

      {/* Profile Name Styling */}
      <div className="space-y-3 border-t border-white/[0.06] pt-4">
        <p className="text-xs font-extrabold tracking-[0.18em] text-white/60 uppercase">Profile Name Styling</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[0.72rem] font-semibold text-white/70">Primary name text</label>
            <input type="text" value={cfg.primaryName} onChange={(e) => setCfg((c) => ({ ...c, primaryName: e.target.value }))} className={inputClass} />
          </div>
          <ColorInput label="Primary name color" value={cfg.primaryNameColor} onChange={(primaryNameColor) => setCfg((c) => ({ ...c, primaryNameColor }))} />
          <div>
            <label className="mb-1 block text-[0.72rem] font-semibold text-white/70">Highlighted name text</label>
            <input type="text" value={cfg.highlightName} onChange={(e) => setCfg((c) => ({ ...c, highlightName: e.target.value }))} className={inputClass} />
          </div>
          <ColorInput label="Highlighted name color" value={cfg.highlightNameColor} onChange={(highlightNameColor) => setCfg((c) => ({ ...c, highlightNameColor }))} />
        </div>
      </div>

      {/* Professional Designation Styling */}
      <div className="space-y-3 border-t border-white/[0.06] pt-4">
        <p className="text-xs font-extrabold tracking-[0.18em] text-white/60 uppercase">Professional Designation Styling</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[0.72rem] font-semibold text-white/70">Primary designation</label>
            <input type="text" value={cfg.primaryTitle} onChange={(e) => setCfg((c) => ({ ...c, primaryTitle: e.target.value }))} className={inputClass} />
          </div>
          <ColorInput label="Primary designation color" value={cfg.primaryTitleColor} onChange={(primaryTitleColor) => setCfg((c) => ({ ...c, primaryTitleColor }))} />
          <div>
            <label className="mb-1 block text-[0.72rem] font-semibold text-white/70">Separator text</label>
            <input type="text" value={cfg.separator} onChange={(e) => setCfg((c) => ({ ...c, separator: e.target.value }))} className={inputClass} />
          </div>
          <ColorInput label="Separator color" value={cfg.separatorColor} onChange={(separatorColor) => setCfg((c) => ({ ...c, separatorColor }))} />
          <div>
            <label className="mb-1 block text-[0.72rem] font-semibold text-white/70">Secondary designation</label>
            <input type="text" value={cfg.secondaryTitle} onChange={(e) => setCfg((c) => ({ ...c, secondaryTitle: e.target.value }))} className={inputClass} />
          </div>
          <ColorInput label="Secondary designation color" value={cfg.secondaryTitleColor} onChange={(secondaryTitleColor) => setCfg((c) => ({ ...c, secondaryTitleColor }))} />
        </div>
      </div>

      {/* Episode Label Styling */}
      <div className="space-y-3 border-t border-white/[0.06] pt-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-extrabold tracking-[0.18em] text-white/60 uppercase">Episode Label Styling</p>
          <Button type="button" variant="ghost" size="sm" onClick={() => setCfg((c) => ({ ...c, showEpisode: !c.showEpisode }))}>
            {cfg.showEpisode ? <Eye className="size-3.5 text-emerald-400" /> : <EyeOff className="size-3.5 text-white/45" />}
            {cfg.showEpisode ? "Visible" : "Hidden"}
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[0.72rem] font-semibold text-white/70">Episode label text</label>
            <input type="text" value={cfg.episodeLabel} onChange={(e) => setCfg((c) => ({ ...c, episodeLabel: e.target.value }))} className={inputClass} />
          </div>
          <ColorInput label="Episode label color" value={cfg.episodeColor} onChange={(episodeColor) => setCfg((c) => ({ ...c, episodeColor }))} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.06] pt-4">
        <Button type="button" variant="ghost" size="sm" onClick={() => setCfg(saved)} disabled={!dirty || saving || publishing}>
          <RotateCcw className="size-3.5" /> Reset
        </Button>
        <a
          href="/api/admin/preview"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/[0.06] px-3 text-xs font-semibold text-white/85 ring-1 ring-white/10 transition hover:bg-white/10"
        >
          <Eye className="size-3.5" /> Preview
        </a>
        <Button type="button" variant="secondary" size="sm" onClick={saveDraft} disabled={!dirty || saving || publishing}>
          <Save className="size-3.5" /> {saving ? "Saving..." : "Save Draft"}
        </Button>
        <Button type="button" size="sm" onClick={publishNow} disabled={saving || publishing}>
          <Rocket className="size-3.5" /> {publishing ? "Publishing..." : "Publish"}
        </Button>
      </div>
    </Card>
  );
}
