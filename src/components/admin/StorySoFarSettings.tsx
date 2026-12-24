"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Rocket, RotateCcw, Save } from "lucide-react";
import { useAdmin } from "./AdminProvider";
import { api } from "./api";
import { HeadingEditor } from "./HeadingEditor";
import { Button, Card, SectionTitle, inputClass } from "./ui";
import { serializeHeadingSegments } from "@/lib/content/text";

const DEFAULT_EYEBROW = "MY JOURNEY";
const DEFAULT_HEADING = serializeHeadingSegments([
  { text: "THE STORY", color: "white" },
  { text: "SO FAR", color: "red" },
]);
const DEFAULT_SUBTITLE = "My journey from academic foundations to professional software development.";

export function StorySoFarSettings() {
  const { toast, fail } = useAdmin();
  const [saved, setSaved] = useState({
    eyebrow: DEFAULT_EYEBROW,
    title: DEFAULT_HEADING.text,
    accent: DEFAULT_HEADING.accent,
    subtitle: DEFAULT_SUBTITLE,
  });
  const [eyebrow, setEyebrow] = useState(DEFAULT_EYEBROW);
  const [title, setTitle] = useState(DEFAULT_HEADING.text);
  const [accent, setAccent] = useState(DEFAULT_HEADING.accent);
  const [subtitle, setSubtitle] = useState(DEFAULT_SUBTITLE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  /* state is set in the promise callbacks (`loading` starts true and this only runs on mount) */
  const load = useCallback(
    () =>
      api<{ items?: { key: string; eyebrow: string; title: string; accent: string; subtitle: string }[] }>(
        "GET",
        "/api/admin/content/sections",
      )
        .then((res) => {
          const row = res.items?.find((s) => s.key === "story-so-far");
          if (row) {
            const next = {
              eyebrow: row.eyebrow || DEFAULT_EYEBROW,
              title: row.title || DEFAULT_HEADING.text,
              accent: row.accent || DEFAULT_HEADING.accent,
              subtitle: row.subtitle || DEFAULT_SUBTITLE,
            };
            setSaved(next);
            setEyebrow(next.eyebrow);
            setTitle(next.title);
            setAccent(next.accent);
            setSubtitle(next.subtitle);
          }
        })
        .catch(() => {
          /* fall back to defaults */
        })
        .finally(() => setLoading(false)),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const dirty =
    eyebrow !== saved.eyebrow || title !== saved.title || accent !== saved.accent || subtitle !== saved.subtitle;

  async function saveDraft() {
    setSaving(true);
    try {
      await api("PUT", "/api/admin/content/sections/story-so-far", { eyebrow, title, accent, subtitle });
      setSaved({ eyebrow, title, accent, subtitle });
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
        await api("PUT", "/api/admin/content/sections/story-so-far", { eyebrow, title, accent, subtitle });
        setSaved({ eyebrow, title, accent, subtitle });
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
          <label className="mb-1.5 block text-xs font-semibold text-white/80">Section label</label>
          <input type="text" value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-white/80">Timeline subtitle</label>
          <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className={inputClass} />
        </div>
      </div>
      <HeadingEditor
        defaultText={DEFAULT_HEADING.text}
        defaultAccent={DEFAULT_HEADING.accent}
        label="Timeline heading"
        help="Configure THE STORY (White) and SO FAR (Brand Red) or customize segments."
        text={title}
        accent={accent}
        onChange={(nextText, nextAccent) => {
          setTitle(nextText);
          setAccent(nextAccent);
        }}
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setEyebrow(saved.eyebrow);
            setTitle(saved.title);
            setAccent(saved.accent);
            setSubtitle(saved.subtitle);
          }}
          disabled={!dirty || saving || publishing}
        >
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
