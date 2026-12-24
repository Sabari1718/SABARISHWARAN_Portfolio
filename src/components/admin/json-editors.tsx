"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import { DEFAULT_STRENGTH_COPY, PICTURE_TEXT, strengthVisual, type StrengthDetails } from "@/lib/content/strengths";
import type { Values } from "./fields";
import { Button, Field, inputClass, Switch } from "./ui";
import { cn } from "@/lib/utils";

/*
 * Structured editors for JSON fields shown inside the generic add/edit forms (form.tsx), keyed "<module>.<field>".
 * A JSON field without an entry here stays out of the generic form (it has a page of its own, e.g. Theme). Nothing
 * here ever shows raw JSON; the server validates the value against the field's schema (src/lib/admin/modules.ts).
 */

export type JsonFieldEditorProps = { value: unknown; values: Values; error?: string; onChange: (v: unknown) => void };

export const JSON_FIELD_EDITORS: Record<string, ((props: JsonFieldEditorProps) => ReactNode) | undefined> = {
  "strengths.details": (props) => <StrengthDetailsEditor {...props} />,
};

/* ---------------------------------------------------------------- What I Bring: card details */

const FEATURE = new Set(["app", "api"]);
const PLAY_STATUSES = ["Live on Google Play", "Developed — Play Store Release Pending", "In development"];

function ResetLink({ onClick, show }: { onClick: () => void; show: boolean }) {
  if (!show) return null;
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-accent-2 hover:underline">
      <RotateCcw className="size-3" aria-hidden="true" /> Original text
    </button>
  );
}

function StrengthDetailsEditor({ value, values, error, onChange }: JsonFieldEditorProps) {
  // the value as being edited (an app just added has no name yet); the server checks it on save
  const d = (value && typeof value === "object" && !Array.isArray(value) ? value : {}) as StrengthDetails;
  const kind = String(values.visual || "") || strengthVisual(String(values.title ?? ""));
  const original = DEFAULT_STRENGTH_COPY[kind];
  const defaultLabel = FEATURE.has(kind) ? "Core strength" : "";
  const set = (patch: Partial<StrengthDetails>) => {
    const next: StrengthDetails = { ...d, ...patch };
    for (const k of Object.keys(next) as (keyof StrengthDetails)[]) if (next[k] === undefined) delete next[k];
    onChange(next);
  };
  const badges = d.badges ?? "auto";
  const apps = d.apps ?? [];
  const setApps = (next: NonNullable<StrengthDetails["apps"]>) => set({ apps: next });
  const picture = PICTURE_TEXT[kind] ?? [];

  return (
    <div className="space-y-5 rounded-2xl bg-white/[0.02] p-4 ring-1 ring-white/[0.08] ring-inset">
      <div>
        <p className="text-[0.82rem] font-semibold text-white/90">Card details</p>
        <p className="text-[0.75rem] text-white/50">Everything on the card besides the title. Empty a text to leave it out; “Original text” brings back the design’s wording.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Small label above the title" htmlFor="sd-label" aside={<ResetLink show={d.label !== undefined} onClick={() => set({ label: undefined })} />}>
          <input id="sd-label" value={d.label ?? defaultLabel} onChange={(e) => set({ label: e.target.value.slice(0, 60) })} placeholder="No label" className={inputClass} />
        </Field>
        <Field label="Show the supporting line" htmlFor="sd-support">
          <span className="flex h-11 items-center gap-3">
            <Switch id="sd-support" checked={d.showSupporting ?? true} onChange={(v) => set({ showSupporting: v })} label="Show the supporting line" />
            <span className="text-[0.8rem] text-white/55">{d.showSupporting === false ? "Hidden" : "Shown (when it has text)"}</span>
          </span>
        </Field>
      </div>

      <Field label="Main text" htmlFor="sd-main" help={!original ? "This picture has no original text." : undefined} aside={<ResetLink show={d.main !== undefined} onClick={() => set({ main: undefined })} />}>
        <textarea id="sd-main" rows={3} value={d.main ?? original?.main ?? ""} onChange={(e) => set({ main: e.target.value.slice(0, 600) })} className={cn(inputClass, "resize-y")} />
      </Field>

      <div className="space-y-3">
        <Field label="App names on the card" htmlFor="sd-badges">
          <select id="sd-badges" value={badges} onChange={(e) => set({ badges: e.target.value as StrengthDetails["badges"] })} className={inputClass}>
            <option value="auto">{kind === "app" ? "Automatic — my Flutter projects" : "Automatic (none on this card)"}</option>
            <option value="manual">My own list</option>
            <option value="none">None</option>
          </select>
        </Field>
        {badges === "manual" ? (
          <div className="space-y-2">
            {apps.map((a, i) => (
              <div key={a.id} className="grid gap-2 rounded-xl bg-black/30 p-2.5 ring-1 ring-white/[0.06] sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                <input value={a.title} onChange={(e) => setApps(apps.map((x, j) => (j === i ? { ...x, title: e.target.value.slice(0, 60) } : x)))} placeholder="App name" aria-label={`App ${i + 1} name`} className={inputClass} />
                <select value={a.status} onChange={(e) => setApps(apps.map((x, j) => (j === i ? { ...x, status: e.target.value } : x)))} aria-label={`App ${i + 1} status`} className={inputClass}>
                  <option value="">No status</option>
                  {PLAY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="sm" disabled={i === 0} onClick={() => setApps(swapAt(apps, i, i - 1))} aria-label={`Move app ${i + 1} up`}>
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button type="button" variant="ghost" size="sm" disabled={i === apps.length - 1} onClick={() => setApps(swapAt(apps, i, i + 1))} aria-label={`Move app ${i + 1} down`}>
                    <ArrowDown className="size-3.5" />
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setApps(apps.filter((_, j) => j !== i))} aria-label={`Remove app ${i + 1}`}>
                    <Trash2 className="size-3.5 text-red-400" />
                  </Button>
                </div>
              </div>
            ))}
            <Button type="button" variant="secondary" size="sm" disabled={apps.length >= 12} onClick={() => setApps([...apps, { id: `app-${Date.now().toString(36)}`, title: "", status: "Live on Google Play" }])}>
              <Plus className="size-3.5" aria-hidden="true" /> Add app
            </Button>
          </div>
        ) : null}
      </div>

      {picture.length ? (
        <div className="space-y-3 border-t border-white/[0.06] pt-4">
          <div>
            <p className="text-[0.8rem] font-semibold text-white/85">Words in the animated picture</p>
            <p className="text-[0.74rem] text-white/45">Empty = the original word, shown as the placeholder.</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {picture.map(([key, label, text]) => (
              <Field key={key} label={label} htmlFor={`sd-pic-${key}`}>
                <input
                  id={`sd-pic-${key}`}
                  value={d.picture?.[key] ?? ""}
                  placeholder={text}
                  onChange={(e) => {
                    const next = { ...(d.picture ?? {}), [key]: e.target.value.slice(0, 120) };
                    if (!next[key]) delete next[key];
                    set({ picture: Object.keys(next).length ? next : undefined });
                  }}
                  className={inputClass}
                />
              </Field>
            ))}
          </div>
        </div>
      ) : (
        <p className="border-t border-white/[0.06] pt-4 text-[0.75rem] text-white/45">
          The words inside this card’s picture are part of its illustration (sample code and screens) and stay as designed.
        </p>
      )}

      {error ? <p className="text-[0.8rem] text-red-300">{error}</p> : null}
    </div>
  );
}

function swapAt<T>(list: T[], a: number, b: number): T[] {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}
