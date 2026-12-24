"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Rocket, RotateCcw, Save } from "lucide-react";
import { useAdmin } from "./AdminProvider";
import { api } from "./api";
import { HeadingEditor } from "./HeadingEditor";
import { Button, Card, SectionTitle, inputClass } from "./ui";
import { serializeHeadingSegments } from "@/lib/content/text";

const DEFAULT_HEADING = serializeHeadingSegments([
  { text: "WORK", color: "white" },
  { text: "EXPERIENCE", color: "red" },
]);

const DEFAULT_DESCRIPTION =
  "My professional journey in mobile and full-stack development, delivering real-world applications, solving technical challenges, and continuously evolving as a software engineer.";

export function ExperienceSectionSettings() {
  const { toast, fail } = useAdmin();
  const [saved, setSaved] = useState({
    eyebrow: "CAREER",
    title: DEFAULT_HEADING.text,
    accent: DEFAULT_HEADING.accent,
    description: DEFAULT_DESCRIPTION,
  });
  const [eyebrow, setEyebrow] = useState("CAREER");
  const [title, setTitle] = useState(DEFAULT_HEADING.text);
  const [accent, setAccent] = useState(DEFAULT_HEADING.accent);
  const [description, setDescription] = useState(DEFAULT_DESCRIPTION);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  /* state is set in the promise callbacks (`loading` starts true and this only runs on mount) */
  const load = useCallback(
    () =>
      api<{ items?: { key: string; eyebrow: string; title: string; accent: string; description: string }[] }>(
        "GET",
        "/api/admin/content/sections",
      )
        .then((res) => {
          const row = res.items?.find((s) => s.key === "story-experience");
          if (row) {
            const next = {
              eyebrow: row.eyebrow || "CAREER",
              title: row.title || DEFAULT_HEADING.text,
              accent: row.accent || DEFAULT_HEADING.accent,
              description: row.description || DEFAULT_DESCRIPTION,
            };
            setSaved(next);
            setEyebrow(next.eyebrow);
            setTitle(next.title);
            setAccent(next.accent);
            setDescription(next.description);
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
    eyebrow !== saved.eyebrow || title !== saved.title || accent !== saved.accent || description !== saved.description;

  async function saveDraft() {
    setSaving(true);
    try {
      await api("PUT", "/api/admin/content/sections/story-experience", {
        eyebrow,
        title,
        accent,
        description,
      });
      setSaved({ eyebrow, title, accent, description });
      toast({ tone: "success", title: "Work Experience settings saved as draft" });
    } catch (e) {
      fail("Failed to save settings", e);
    } finally {
      setSaving(false);
    }
  }

  async function publishNow() {
    setPublishing(true);
    try {
      if (dirty) {
        await api("PUT", "/api/admin/content/sections/story-experience", {
          eyebrow,
          title,
          accent,
          description,
        });
        setSaved({ eyebrow, title, accent, description });
      }
      await api("POST", "/api/admin/publish", { note: "Updated Work Experience section settings" });
      toast({ tone: "success", title: "Published to live site!" });
    } catch (e) {
      fail("Publish failed", e);
    } finally {
      setPublishing(false);
    }
  }

  function reset() {
    setEyebrow(saved.eyebrow);
    setTitle(saved.title);
    setAccent(saved.accent);
    setDescription(saved.description);
  }

  if (loading) return null;

  return (
    <Card className="mb-6 space-y-4 p-5">
      <SectionTitle>Section Settings</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-white/80">Section label</label>
          <input
            type="text"
            value={eyebrow}
            onChange={(e) => setEyebrow(e.target.value)}
            placeholder="CAREER"
            className={inputClass}
          />
        </div>
      </div>
      <HeadingEditor
        defaultText={DEFAULT_HEADING.text}
        defaultAccent={DEFAULT_HEADING.accent}
        label="Section heading"
        help="Configure WORK (White) and EXPERIENCE (Brand Red) or customize segments."
        text={title}
        accent={accent}
        onChange={(nextText, nextAccent) => {
          setTitle(nextText);
          setAccent(nextAccent);
        }}
      />
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-white/80">Section description</label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputClass}
        />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={reset} disabled={!dirty || saving || publishing}>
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
