"use client";

import { useCallback, useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { useAdmin } from "./AdminProvider";
import { api } from "./api";
import { HeadingEditor } from "./HeadingEditor";
import { Button, Card, SectionTitle } from "./ui";
import { serializeHeadingSegments } from "@/lib/content/text";

const DEFAULT_HEADING = serializeHeadingSegments([
  { text: "PROFESSIONAL", color: "white" },
  { text: "SUMMARY", color: "red" },
]);

export function SummaryHeadingCard() {
  const { toast, fail } = useAdmin();
  const [saved, setSaved] = useState(DEFAULT_HEADING);
  const [text, setText] = useState(DEFAULT_HEADING.text);
  const [accent, setAccent] = useState(DEFAULT_HEADING.accent);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  /* state is set in the promise callbacks (`loading` starts true and this only runs on mount) */
  const load = useCallback(
    () =>
      api<{ items?: { key: string; title: string; accent: string }[] }>("GET", "/api/admin/content/sections")
        .then((res) => {
          const row = res.items?.find((s) => s.key === "summary");
          if (row && row.title) {
            const next = { text: row.title, accent: row.accent || "" };
            setSaved(next);
            setText(next.text);
            setAccent(next.accent);
          }
        })
        .catch(() => {
          /* fall back to default */
        })
        .finally(() => setLoading(false)),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = text !== saved.text || accent !== saved.accent;

  async function save() {
    setSaving(true);
    try {
      await api("PUT", "/api/admin/content/sections/summary", {
        title: text,
        accent,
      });
      setSaved({ text, accent });
      toast({ tone: "success", title: "Summary heading saved as draft" });
    } catch (e) {
      fail("Failed to save summary heading", e);
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    setText(saved.text);
    setAccent(saved.accent);
  }

  if (loading) return null;

  return (
    <Card className="mt-6 space-y-4 p-5">
      <SectionTitle>Professional Summary Heading</SectionTitle>
      <HeadingEditor
        defaultText={DEFAULT_HEADING.text}
        defaultAccent={DEFAULT_HEADING.accent}
        label="Summary section heading"
        help="Split the heading into segments and choose Pure White or Brand Red for each."
        text={text}
        accent={accent}
        onChange={(nextText, nextAccent) => {
          setText(nextText);
          setAccent(nextAccent);
        }}
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={reset} disabled={!dirty || saving}>
          <RotateCcw className="size-3.5" /> Reset
        </Button>
        <Button type="button" size="sm" onClick={save} disabled={!dirty || saving}>
          <Save className="size-3.5" /> {saving ? "Saving..." : "Save draft"}
        </Button>
      </div>
    </Card>
  );
}
