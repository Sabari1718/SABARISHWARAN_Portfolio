"use client";

import { useCallback, useEffect, useState } from "react";
import { Rocket, RotateCcw, Save } from "lucide-react";
import { useAdmin } from "./AdminProvider";
import { api } from "./api";
import { Button, Card, SectionTitle, inputClass } from "./ui";

const DEFAULT_TITLE = "THE STORY SO FAR";
const DEFAULT_SUBTITLE = "My journey from academic foundations to professional software development.";

export function StorySoFarSettings() {
  const { toast, fail } = useAdmin();
  const [saved, setSaved] = useState({ title: DEFAULT_TITLE, subtitle: DEFAULT_SUBTITLE });
  const [title, setTitle] = useState(DEFAULT_TITLE);
  const [subtitle, setSubtitle] = useState(DEFAULT_SUBTITLE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<{ items?: { key: string; title: string; subtitle: string }[] }>(
        "GET",
        "/api/admin/content/sections",
      );
      const row = res.items?.find((s) => s.key === "story-so-far");
      if (row) {
        const next = {
          title: row.title || DEFAULT_TITLE,
          subtitle: row.subtitle || DEFAULT_SUBTITLE,
        };
        setSaved(next);
        setTitle(next.title);
        setSubtitle(next.subtitle);
      }
    } catch {
      /* fall back to defaults */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = title !== saved.title || subtitle !== saved.subtitle;

  async function saveDraft() {
    setSaving(true);
    try {
      await api("PUT", "/api/admin/content/sections/story-so-far", { title, subtitle });
      setSaved({ title, subtitle });
      toast({ tone: "success", title: "Story So Far settings saved as draft" });
    } catch (e) {
      fail("Failed to save Story So Far settings", e);
    } finally {
      setSaving(false);
    }
  }

  async function publishNow() {
    setPublishing(true);
    try {
      if (dirty) {
        await api("PUT", "/api/admin/content/sections/story-so-far", { title, subtitle });
        setSaved({ title, subtitle });
      }
      await api("POST", "/api/admin/publish", { note: "Updated The Story So Far settings" });
      toast({ tone: "success", title: "Published to live site!" });
    } catch (e) {
      fail("Publish failed", e);
    } finally {
      setPublishing(false);
    }
  }

  if (loading) return null;

  return (
    <Card className="mt-8 space-y-4 p-5">
      <SectionTitle>The Story So Far</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-white/80">Timeline title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-white/80">Timeline subtitle</label>
          <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className={inputClass} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => { setTitle(saved.title); setSubtitle(saved.subtitle); }} disabled={!dirty || saving || publishing}>
          <RotateCcw className="size-3.5" /> Reset
        </Button>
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
