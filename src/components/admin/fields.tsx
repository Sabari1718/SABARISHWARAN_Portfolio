"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { ArrowDown, ArrowUp, Crop, Images, Plus, Trash2, Upload, X } from "lucide-react";
import type { FieldDef } from "@/lib/admin/modules";
import { isSafeColor } from "@/lib/admin/modules";
import { uploadFile, type UploadKind } from "./api";
import { useAdmin } from "./AdminProvider";
import { describe, ImageCropper, kindsOf, MediaPicker, MediaThumb, type Accept, type MediaPreview } from "./media";
import { Button, Field, inputClass, Switch } from "./ui";
import { cn } from "@/lib/utils";

export type Values = Record<string, unknown>;

/* ---------------------------------------------------------------- list of lines */

function ListInput({ id, value, onChange, max, invalid }: { id: string; value: string[]; onChange: (v: string[]) => void; max: number; invalid: boolean }) {
  const set = (i: number, v: string) => onChange(value.map((x, j) => (j === i ? v : x)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div id={id} className="space-y-2" aria-invalid={invalid || undefined}>
      {value.map((line, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="mt-2.5 w-5 shrink-0 text-right text-[0.72rem] font-bold text-white/30 tabular-nums">{i + 1}</span>
          <textarea value={line} onChange={(e) => set(i, e.target.value)} rows={Math.min(4, Math.max(1, Math.ceil(line.length / 90)))} className={cn(inputClass, "resize-y py-2")} aria-label={`Entry ${i + 1}`} />
          <div className="flex shrink-0 flex-col">
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move entry ${i + 1} up`} className="rounded p-1 text-white/45 hover:text-white disabled:opacity-25">
              <ArrowUp className="size-3.5" />
            </button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={`Move entry ${i + 1} down`} className="rounded p-1 text-white/45 hover:text-white disabled:opacity-25">
              <ArrowDown className="size-3.5" />
            </button>
          </div>
          <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove entry ${i + 1}`} className="mt-1.5 rounded-lg p-1.5 text-white/40 hover:bg-red-500/10 hover:text-red-300">
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      <Button size="sm" variant="secondary" icon={<Plus className="size-3.5" />} disabled={value.length >= max} onClick={() => onChange([...value, ""])}>
        Add entry
      </Button>
    </div>
  );
}

/* ---------------------------------------------------------------- tags (chips) */

function TagsInput({ id, value, onChange, max, invalid, placeholder }: { id: string; value: string[]; onChange: (v: string[]) => void; max: number; invalid: boolean; placeholder?: string }) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const parts = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...value];
    for (const p of parts) if (!next.some((x) => x.toLowerCase() === p.toLowerCase()) && next.length < max) next.push(p);
    onChange(next);
    setDraft("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(draft);
    } else if (e.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };
  return (
    <div className={cn(inputClass, "flex min-h-11 flex-wrap items-center gap-1.5 py-1.5")} aria-invalid={invalid || undefined}>
      {value.map((t, i) => (
        <span key={`${t}-${i}`} className="inline-flex items-center gap-1 rounded-lg bg-accent/15 py-1 pr-1 pl-2.5 text-[0.8rem] font-semibold text-white ring-1 ring-accent/30 ring-inset">
          {t}
          <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove ${t}`} className="rounded p-0.5 text-white/60 hover:bg-white/10 hover:text-white">
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKey}
        onBlur={() => add(draft)}
        placeholder={value.length >= max ? "" : (placeholder ?? "Type and press Enter")}
        disabled={value.length >= max}
        className="min-w-32 flex-1 bg-transparent py-1 text-[0.9rem] text-white outline-none placeholder:text-white/30"
      />
    </div>
  );
}

/* ---------------------------------------------------------------- colour */

export function ColorInput({ id, value, onChange, invalid, placeholder }: { id: string; value: string; onChange: (v: string) => void; invalid: boolean; placeholder?: string }) {
  const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : /^#[0-9a-f]{3}$/i.test(value) ? `#${value.slice(1).replace(/./g, "$&$&")}` : "#e50924";
  return (
    <div className="flex items-center gap-2">
      <label className="relative size-11 shrink-0 cursor-pointer overflow-hidden rounded-xl ring-1 ring-white/15" style={{ background: value && isSafeColor(value) ? value : "repeating-conic-gradient(#333 0 25%, #222 0 50%) 0 0 / 12px 12px" }}>
        <span className="sr-only">Pick a colour</span>
        <input type="color" value={hex} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder ?? "Empty = design default"} aria-invalid={invalid || undefined} className={cn(inputClass, "font-mono")} />
      {value ? (
        <button type="button" onClick={() => onChange("")} aria-label="Clear colour" className="rounded-lg p-2 text-white/45 hover:bg-white/10 hover:text-white">
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- media */

export function MediaInput({
  value,
  preview,
  onChange,
  accept,
  label,
  allowCrop = true,
}: {
  value: string | null;
  preview: MediaPreview | null;
  onChange: (id: string | null, preview: MediaPreview | null) => void;
  accept: Accept;
  label: string;
  allowCrop?: boolean;
}) {
  const { toast, fail } = useAdmin();
  const inputRef = useRef<HTMLInputElement>(null);
  const [picker, setPicker] = useState(false);
  const [cropper, setCropper] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const kinds: UploadKind[] = kindsOf(accept);
  const media = value ? preview : null;

  const upload = async (file: File) => {
    setProgress(0);
    try {
      const m = await uploadFile(file, { kinds, onProgress: setProgress });
      onChange(m.id, m);
      toast({ tone: "success", title: "Upload complete", message: `${m.fileName} · ${describe(m)} — save to keep it.` });
    } catch (e) {
      fail("Upload failed — the previous file is still in place", e);
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="relative w-full overflow-hidden rounded-xl ring-1 ring-white/10 sm:w-40">
        <MediaThumb media={media} className={cn("w-full", accept === "document" ? "aspect-[3/2]" : "aspect-[4/3]")} fit={media?.mimeType === "image/png" ? "contain" : "cover"} />
        {progress !== null ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/75 p-3" role="progressbar" aria-label={`Uploading for ${label}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
            <span className="text-sm font-bold text-white tabular-nums">{Math.round(progress * 100)}%</span>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div className="h-full bg-accent transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          </div>
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.82rem] font-semibold text-white/85">{media ? media.fileName : value ? "File not found — choose it again" : "No file"}</p>
        {media ? <p className="mt-0.5 text-[0.74rem] text-white/45">{describe(media)}</p> : null}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <Button size="sm" variant="secondary" icon={<Upload className="size-3.5" />} disabled={progress !== null} onClick={() => inputRef.current?.click()}>
            {media ? "Replace" : "Upload"}
          </Button>
          <Button size="sm" variant="secondary" icon={<Images className="size-3.5" />} disabled={progress !== null} onClick={() => setPicker(true)}>
            Library
          </Button>
          {media && media.kind === "image" && allowCrop ? (
            <Button size="sm" variant="secondary" icon={<Crop className="size-3.5" />} onClick={() => setCropper(true)}>
              Crop
            </Button>
          ) : null}
          {value ? (
            <Button size="sm" variant="ghost" icon={<X className="size-3.5" />} onClick={() => onChange(null, null)}>
              Remove
            </Button>
          ) : null}
        </div>
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          tabIndex={-1}
          aria-label={`Upload a file for ${label}`}
          accept={accept === "document" ? "application/pdf,.pdf" : accept === "video" ? "video/mp4,video/webm" : accept === "image|video" ? "image/jpeg,image/png,image/webp,video/mp4,video/webm" : "image/jpeg,image/png,image/webp"}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void upload(f);
          }}
        />
      </div>
      <MediaPicker open={picker} onClose={() => setPicker(false)} accept={accept} title={`Choose — ${label}`} onSelect={(m) => onChange(m.id, m)} />
      <ImageCropper open={cropper} onClose={() => setCropper(false)} media={media} onCropped={(m) => onChange(m.id, m)} />
    </div>
  );
}

/* ---------------------------------------------------------------- one field */

export function FieldControl({
  field: f,
  value,
  onChange,
  error,
  preview,
  onPreview,
  disabled,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (v: unknown) => void;
  error?: string;
  preview?: MediaPreview | null;
  onPreview?: (p: MediaPreview | null) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const invalid = Boolean(error);
  const help = f.tokens ? (
    <>
      {f.help ? `${f.help} ` : null}
      Supports tokens such as <code className="text-white/70">{"{name}"}</code>, <code className="text-white/70">{"{projects}"}</code>.
    </>
  ) : (
    f.help
  );
  const str = typeof value === "string" ? value : value == null ? "" : String(value);
  const common = { id, "aria-invalid": invalid || undefined, disabled, placeholder: f.placeholder };

  let control;
  switch (f.type) {
    case "textarea":
      control = <textarea {...common} value={str} onChange={(e) => onChange(e.target.value)} rows={Math.min(10, Math.max(3, Math.ceil(str.length / 80)))} maxLength={f.max} className={cn(inputClass, "resize-y leading-relaxed")} />;
      break;
    case "boolean":
      return (
        <div className="flex items-center justify-between gap-4 rounded-xl bg-black/25 px-3.5 py-3 ring-1 ring-white/[0.06] ring-inset">
          <div className="min-w-0">
            <label htmlFor={id} className="text-[0.85rem] font-semibold text-white/85">
              {f.label}
            </label>
            {f.help ? <p className="mt-0.5 text-[0.74rem] text-white/45">{f.help}</p> : null}
          </div>
          <Switch id={id} checked={Boolean(value)} onChange={onChange} label={f.label} disabled={disabled} />
        </div>
      );
    case "number":
      control = (
        <div className="flex items-center gap-3">
          {f.min !== undefined && f.maxValue !== undefined ? (
            <input type="range" min={f.min} max={f.maxValue} step={f.step ?? 1} value={Number(value ?? f.min)} onChange={(e) => onChange(Number(e.target.value))} aria-label={`${f.label} slider`} className="flex-1 accent-[#e50924]" disabled={disabled} />
          ) : null}
          <input {...common} type="number" min={f.min} max={f.maxValue} step={f.step ?? 1} value={Number.isFinite(Number(value)) ? Number(value) : ""} onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} className={cn(inputClass, "w-28 tabular-nums")} />
        </div>
      );
      break;
    case "select":
      control = (
        <select {...common} value={str} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, "appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9")} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23999'%3E%3Cpath stroke-linecap='round' stroke-width='2' d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}>
          {(f.options ?? []).map((o) => (
            <option key={o.value} value={o.value} className="bg-[#111]">
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case "list":
      control = <ListInput id={id} value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} max={f.max ?? 50} invalid={invalid} />;
      break;
    case "tags":
      control = <TagsInput id={id} value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} max={f.max ?? 50} invalid={invalid} placeholder={f.placeholder} />;
      break;
    case "color":
      control = <ColorInput id={id} value={str} onChange={onChange} invalid={invalid} placeholder={f.placeholder} />;
      break;
    case "month":
      control = (
        <div className="flex items-center gap-2">
          <input {...common} type="month" value={str} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, "[color-scheme:dark]")} />
          {str ? (
            <button type="button" onClick={() => onChange("")} aria-label={`Clear ${f.label}`} className="rounded-lg p-2 text-white/45 hover:bg-white/10 hover:text-white">
              <X className="size-4" />
            </button>
          ) : null}
        </div>
      );
      break;
    case "media":
      return (
        <Field label={f.label} help={help} error={error} required={f.required}>
          <MediaInput
            value={typeof value === "string" ? value : null}
            preview={preview ?? null}
            onChange={(idValue, p) => {
              onChange(idValue);
              onPreview?.(p);
            }}
            accept={(f.accept ?? "image") as Accept}
            label={f.label}
          />
        </Field>
      );
    case "slug":
      control = (
        <input
          {...common}
          value={str}
          onChange={(e) =>
            onChange(
              e.target.value
                .toLowerCase()
                .replace(/[^a-z0-9-]+/g, "-")
                .replace(/-{2,}/g, "-"),
            )
          }
          maxLength={f.max}
          className={cn(inputClass, "font-mono")}
        />
      );
      break;
    default:
      control = <input {...common} type={f.type === "email" ? "email" : f.type === "url" ? "text" : "text"} inputMode={f.type === "url" ? "url" : undefined} value={str} onChange={(e) => onChange(e.target.value)} maxLength={f.max} className={inputClass} />;
  }
  return (
    <Field label={f.label} help={help} error={error} htmlFor={id} required={f.required}>
      {control}
    </Field>
  );
}
