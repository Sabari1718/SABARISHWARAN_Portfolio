"use client";

import { useRef, useState, type Dispatch, type DragEvent, type ReactNode, type SetStateAction } from "react";
import { ArrowLeft, ArrowRight, CloudUpload, Crop, Crosshair, GripVertical, Images, Link2, Replace, Trash2, Upload } from "lucide-react";
import { api, checkFile, uploadFile, UPLOAD_LIMITS, type UploadKind } from "../api";
import { useAdmin } from "../AdminProvider";
import { describe, FocusPicker, ImageCropper, MediaPicker, MediaThumb, type MediaPreview } from "../media";
import { Badge, Button, Field, inputClass, Modal } from "../ui";
import { PROJECT_MEDIA_SLOTS, type ProjectMediaRole } from "@/lib/content/project-config";
import { cn } from "@/lib/utils";

/*
 * Every image (and the demo video) of ONE project, managed inside its editor. Nothing here touches the database
 * until the project is saved: uploads go to the media library straight away (so a poster can be uploaded before
 * a new project exists), and the project's list of images is written in one go when you press Save.
 */

export interface StagedMedia {
  /** local key (stable while editing) */
  key: string;
  mediaId: string;
  role: ProjectMediaRole;
  alt: string;
  caption: string;
  focusX: number;
  focusY: number;
  file: MediaPreview | null;
}

type Slot = (typeof PROJECT_MEDIA_SLOTS)[number];
let seq = 0;
export const stageKey = () => `m${Date.now().toString(36)}${(++seq).toString(36)}`;

const ratioLabel = (r: number) => {
  const known: [number, string][] = [
    [2 / 3, "2:3"],
    [16 / 9, "16:9"],
    [1, "1:1"],
    [16 / 10, "16:10"],
    [9 / 19.5, "9:19.5"],
    [4 / 3, "4:3"],
  ];
  return known.find(([v]) => Math.abs(v - r) < 0.01)?.[1] ?? r.toFixed(2);
};

/** A warning when a picture's shape is far from what the place shows (it still works: the site crops it). */
function shapeWarning(file: MediaPreview | null, slot: Slot): string | null {
  if (!file || file.kind !== "image" || !file.width || !file.height) return null;
  const r = file.width / file.height;
  if (Math.abs(r - slot.aspect) / slot.aspect < 0.12) return null;
  return `This picture is ${file.width} × ${file.height}; this place shows ${ratioLabel(slot.aspect)}. Use Crop or Position to choose what stays in frame.`;
}

/* ---------------------------------------------------------------- shared upload logic */

function useUploads(kind: UploadKind) {
  const { toast, fail } = useAdmin();
  const [progress, setProgress] = useState<{ name: string; value: number; error?: string }[]>([]);
  const busy = progress.some((p) => !p.error && p.value < 1);
  const run = async (files: File[], onFile: (m: MediaPreview) => void) => {
    if (!files.length || busy) return;
    setProgress(files.map((f) => ({ name: f.name, value: 0, error: checkFile(f, [kind]) ?? undefined })));
    let ok = 0;
    for (const [i, file] of files.entries()) {
      if (checkFile(file, [kind])) continue;
      try {
        const m = await uploadFile(file, { kinds: [kind], onProgress: (v) => setProgress((s) => s.map((x, j) => (j === i ? { ...x, value: v } : x))) });
        setProgress((s) => s.map((x, j) => (j === i ? { ...x, value: 1 } : x)));
        onFile(m);
        ok++;
      } catch (e) {
        setProgress((s) => s.map((x, j) => (j === i ? { ...x, error: e instanceof Error ? e.message : String(e) } : x)));
      }
    }
    if (ok) toast({ tone: "success", title: ok === 1 ? "Uploaded" : `${ok} files uploaded`, message: "Press Save to keep them on this project." });
    if (ok < files.length) fail(`${files.length - ok} file${files.length - ok === 1 ? "" : "s"} could not be uploaded`, new Error("See the details under the upload area."));
    if (ok === files.length) window.setTimeout(() => setProgress([]), 1400);
  };
  return { progress, busy, run };
}

function ProgressList({ items }: { items: { name: string; value: number; error?: string }[] }) {
  if (!items.length) return null;
  return (
    <ul className="mt-2 space-y-1.5" aria-live="polite">
      {items.map((it, i) => (
        <li key={`${it.name}-${i}`} className="rounded-lg bg-black/30 px-3 py-1.5 text-[0.74rem] ring-1 ring-white/[0.06] ring-inset">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-white/75">{it.name}</span>
            <span className={cn("shrink-0 font-bold", it.error ? "text-red-300" : it.value >= 1 ? "text-emerald-300" : "text-white/60")}>{it.error ? "Failed" : it.value >= 1 ? "Done" : `${Math.round(it.value * 100)}%`}</span>
          </div>
          {it.error ? (
            <p className="mt-0.5 text-red-300" role="alert">
              {it.error}
            </p>
          ) : (
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={`Uploading ${it.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(it.value * 100)}>
              <div className="h-full bg-[linear-gradient(90deg,#e50924,#ff4d5e)] transition-[width]" style={{ width: `${Math.round(it.value * 100)}%` }} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/* ---------------------------------------------------------------- dialogs */

export function UrlImportDialog({ open, onClose, kind, onImported }: { open: boolean; onClose: () => void; kind: "image" | "video"; onImported: (m: MediaPreview) => void }) {
  const { toast, fail } = useAdmin();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (busy || !url.trim()) return;
    setBusy(true);
    try {
      const { item } = await api<{ item: MediaPreview }>("POST", "/api/admin/media/import", { url: url.trim(), kind });
      toast({ tone: "success", title: "Imported into the media library", message: `${item.fileName} · ${describe(item)}` });
      onImported(item);
      setUrl("");
      onClose();
    } catch (e) {
      fail("Couldn’t import from that address", e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={kind === "video" ? "Video from a web address" : "Image from a web address"}
      description="The file is copied into your media library, so the site never depends on the other server."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} disabled={!url.trim()} icon={<Link2 className="size-4" />} onClick={go}>
            Import
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void go();
        }}
      >
        <Field label="Address (https://…)" htmlFor="media-import-url" help={`${UPLOAD_LIMITS[kind].label}. Public https:// addresses only.`}>
          <input id="media-import-url" value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" placeholder="https://example.com/poster.jpg" className={inputClass} autoFocus />
        </Field>
      </form>
    </Modal>
  );
}

function FocusDialog({ item, onClose, onChange }: { item: StagedMedia | null; onClose: () => void; onChange: (x: number, y: number) => void }) {
  return (
    <Modal open={Boolean(item)} onClose={onClose} title="Image position" description="Click or drag on the picture to choose the point that always stays in frame." size="lg" footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
      {item?.file ? (
        <>
          <FocusPicker media={item.file} x={item.focusX} y={item.focusY} onChange={onChange} />
          <p className="mt-3 text-[0.78rem] text-white/50 tabular-nums">
            Focus: {Math.round(item.focusX)}% from the left, {Math.round(item.focusY)}% from the top ·{" "}
            <button type="button" className="font-semibold text-accent-2 hover:underline" onClick={() => onChange(50, 50)}>
              Reset to centre
            </button>
          </p>
        </>
      ) : null}
    </Modal>
  );
}

/* ---------------------------------------------------------------- one-file slot */

function DropArea({ onFiles, disabled, className, children }: { onFiles: (f: File[]) => void; disabled?: boolean; className?: string; children: ReactNode }) {
  const [over, setOver] = useState(false);
  const handlers = {
    onDragOver: (e: DragEvent) => {
      if (disabled || !e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: DragEvent) => {
      if (disabled || !e.dataTransfer.files.length) return;
      e.preventDefault();
      setOver(false);
      onFiles([...e.dataTransfer.files]);
    },
  };
  return (
    <div {...handlers} className={cn(className, over && "ring-2 ring-accent ring-offset-2 ring-offset-black")}>
      {children}
    </div>
  );
}

function SingleSlot({ slot, item, onSet, onPatch, onRemove }: { slot: Slot; item: StagedMedia | null; onSet: (m: MediaPreview) => void; onPatch: (patch: Partial<StagedMedia>) => void; onRemove: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [picker, setPicker] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [crop, setCrop] = useState(false);
  const [focus, setFocus] = useState(false);
  const { progress, busy, run } = useUploads(slot.kind);
  const file = item?.file ?? null;
  const warning = shapeWarning(file, slot);
  const position = item ? `${item.focusX}% ${item.focusY}%` : undefined;
  const boxAspect = slot.aspect < 0.6 ? 0.6 : slot.aspect;

  return (
    <div className="rounded-2xl bg-black/25 p-4 ring-1 ring-white/[0.07] ring-inset" data-testid={`slot-${slot.role}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.88rem] font-bold text-white">{slot.label}</p>
          <p className="mt-0.5 text-[0.74rem] text-white/50">{slot.hint}</p>
        </div>
        {slot.kind === "image" ? <Badge>{ratioLabel(slot.aspect)}</Badge> : <Badge>Video</Badge>}
      </div>
      <div className="flex flex-col gap-4 sm:flex-row">
        <DropArea onFiles={(f) => void run(f.slice(0, 1), onSet)} disabled={busy} className="relative w-full shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10 sm:w-44">
          <div style={{ aspectRatio: String(boxAspect) }} className="relative w-full">
            {file ? (
              file.kind === "video" ? (
                <video src={file.url} className="absolute inset-0 h-full w-full bg-black object-contain" muted controls preload="metadata" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- admin preview of the uploaded file
                <img src={file.url} alt={item?.alt || ""} className={cn("absolute inset-0 h-full w-full bg-black/40", slot.role === "logo" ? "object-contain" : "object-cover")} style={{ objectPosition: position }} />
              )
            ) : (
              <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 border border-dashed border-white/15 p-3 text-center text-white/50 transition hover:border-white/35 hover:text-white/80">
                <CloudUpload className="size-6 text-accent-2" aria-hidden="true" />
                <span className="text-[0.74rem] font-semibold">Drop or click to upload</span>
              </button>
            )}
            {busy ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/75 text-sm font-bold text-white tabular-nums">{Math.round((progress[0]?.value ?? 0) * 100)}%</div>
            ) : null}
          </div>
        </DropArea>
        <div className="min-w-0 flex-1 space-y-2.5">
          <p className="truncate text-[0.8rem] text-white/75">{file ? `${file.fileName} · ${describe(file)}` : item ? "File not found — choose it again" : "No file yet"}</p>
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="secondary" icon={file ? <Replace className="size-3.5" /> : <Upload className="size-3.5" />} disabled={busy} onClick={() => inputRef.current?.click()}>
              {file ? "Replace" : "Upload"}
            </Button>
            <Button size="sm" variant="secondary" icon={<Images className="size-3.5" />} disabled={busy} onClick={() => setPicker(true)}>
              Library
            </Button>
            <Button size="sm" variant="secondary" icon={<Link2 className="size-3.5" />} disabled={busy} onClick={() => setUrlOpen(true)}>
              URL
            </Button>
            {file?.kind === "image" ? (
              <>
                <Button size="sm" variant="secondary" icon={<Crop className="size-3.5" />} onClick={() => setCrop(true)}>
                  Crop
                </Button>
                <Button size="sm" variant="secondary" icon={<Crosshair className="size-3.5" />} onClick={() => setFocus(true)}>
                  Position
                </Button>
              </>
            ) : null}
            {item ? (
              <Button size="sm" variant="ghost" icon={<Trash2 className="size-3.5" />} onClick={onRemove}>
                Remove
              </Button>
            ) : null}
          </div>
          {warning ? <p className="text-[0.74rem] text-amber-300">{warning}</p> : null}
          {item && slot.kind === "image" ? (
            <input value={item.alt} onChange={(e) => onPatch({ alt: e.target.value })} maxLength={200} placeholder="Alternative text — describe the picture for screen readers" aria-label={`${slot.label} alternative text`} className={cn(inputClass, "py-2 text-[0.82rem]")} />
          ) : null}
          <ProgressList items={progress.filter((p) => p.error)} />
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-label={`Upload ${slot.label}`}
        accept={UPLOAD_LIMITS[slot.kind].accept}
        onChange={(e) => {
          const f = [...(e.target.files ?? [])];
          e.target.value = "";
          void run(f.slice(0, 1), onSet);
        }}
      />
      <MediaPicker open={picker} onClose={() => setPicker(false)} accept={slot.kind} title={`Choose — ${slot.label}`} onSelect={onSet} />
      <UrlImportDialog open={urlOpen} onClose={() => setUrlOpen(false)} kind={slot.kind} onImported={onSet} />
      <ImageCropper open={crop} onClose={() => setCrop(false)} media={file} initialAspect={slot.aspect} onCropped={onSet} />
      <FocusDialog item={focus ? item : null} onClose={() => setFocus(false)} onChange={(x, y) => onPatch({ focusX: x, focusY: y })} />
    </div>
  );
}

/* ---------------------------------------------------------------- many-file slot (gallery, screenshots) */

function MultiSlot({
  slot,
  items,
  onAdd,
  onPatch,
  onRemove,
  onReorder,
  onReplace,
}: {
  slot: Slot;
  items: StagedMedia[];
  onAdd: (m: MediaPreview) => void;
  onPatch: (key: string, patch: Partial<StagedMedia>) => void;
  onRemove: (key: string) => void;
  onReorder: (keys: string[]) => void;
  onReplace: (key: string, m: MediaPreview) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [picker, setPicker] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [crop, setCrop] = useState<StagedMedia | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ key: string; over: string | null } | null>(null);
  const { progress, busy, run } = useUploads("image");
  const keys = items.map((i) => i.key);
  const move = (key: string, d: -1 | 1) => {
    const i = keys.indexOf(key);
    const j = i + d;
    if (j < 0 || j >= keys.length) return;
    const next = [...keys];
    [next[i], next[j]] = [next[j], next[i]];
    onReorder(next);
  };
  const dropOn = (target: string) => {
    if (!drag || drag.key === target) return;
    const next = keys.filter((k) => k !== drag.key);
    next.splice(next.indexOf(target) + (keys.indexOf(drag.key) < keys.indexOf(target) ? 1 : 0), 0, drag.key);
    onReorder(next);
  };
  const isPhone = slot.role === "mobile";

  return (
    <div className="rounded-2xl bg-black/25 p-4 ring-1 ring-white/[0.07] ring-inset" data-testid={`slot-${slot.role}`}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[0.88rem] font-bold text-white">
            {slot.label} <span className="font-normal text-white/40">({items.length})</span>
          </p>
          <p className="mt-0.5 text-[0.74rem] text-white/50">{slot.hint} Drag to reorder.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="secondary" icon={<Upload className="size-3.5" />} disabled={busy} onClick={() => inputRef.current?.click()}>
            Upload
          </Button>
          <Button size="sm" variant="secondary" icon={<Images className="size-3.5" />} disabled={busy} onClick={() => setPicker(true)}>
            Library
          </Button>
          <Button size="sm" variant="secondary" icon={<Link2 className="size-3.5" />} disabled={busy} onClick={() => setUrlOpen(true)}>
            URL
          </Button>
        </div>
      </div>
      <DropArea onFiles={(f) => void run(f, onAdd)} disabled={busy} className="rounded-xl">
        {items.length ? (
          <ul className={cn("grid gap-3", isPhone ? "grid-cols-2 sm:grid-cols-4 lg:grid-cols-5" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3")}>
            {items.map((it, index) => (
              <li
                key={it.key}
                draggable
                onDragStart={(e) => {
                  setDrag({ key: it.key, over: null });
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", it.key);
                }}
                onDragOver={(e) => {
                  if (!drag) return;
                  e.preventDefault();
                  if (drag.over !== it.key) setDrag({ ...drag, over: it.key });
                }}
                onDrop={(e) => {
                  if (!drag) return;
                  e.preventDefault();
                  dropOn(it.key);
                  setDrag(null);
                }}
                onDragEnd={() => setDrag(null)}
                className={cn("space-y-2 rounded-xl bg-black/35 p-2 ring-1 ring-white/[0.07] ring-inset", drag?.key === it.key && "opacity-40", drag && drag.over === it.key && drag.key !== it.key && "ring-2 ring-accent")}
              >
                <div className="relative overflow-hidden rounded-lg" style={{ aspectRatio: String(isPhone ? 9 / 16 : slot.aspect) }}>
                  {it.file ? (
                    // eslint-disable-next-line @next/next/no-img-element -- admin preview of the uploaded file
                    <img src={it.file.url} alt={it.alt} className="absolute inset-0 h-full w-full bg-black/40 object-cover" style={{ objectPosition: `${it.focusX}% ${it.focusY}%` }} />
                  ) : (
                    <MediaThumb media={null} className="absolute inset-0 h-full w-full" />
                  )}
                  <span className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[0.66rem] font-bold text-white/80">
                    <GripVertical className="size-3 cursor-grab" aria-hidden="true" />
                    {index + 1}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-0.5">
                  <button type="button" onClick={() => move(it.key, -1)} disabled={index === 0} aria-label={`Move image ${index + 1} earlier`} className="rounded p-1.5 text-white/50 hover:text-white disabled:opacity-25">
                    <ArrowLeft className="size-3.5" />
                  </button>
                  <button type="button" onClick={() => move(it.key, 1)} disabled={index === items.length - 1} aria-label={`Move image ${index + 1} later`} className="rounded p-1.5 text-white/50 hover:text-white disabled:opacity-25">
                    <ArrowRight className="size-3.5" />
                  </button>
                  {it.file ? (
                    <>
                      <button type="button" onClick={() => setCrop(it)} aria-label={`Crop image ${index + 1}`} title="Crop" className="rounded p-1.5 text-white/50 hover:text-white">
                        <Crop className="size-3.5" />
                      </button>
                      <button type="button" onClick={() => setFocusKey(it.key)} aria-label={`Position image ${index + 1}`} title="Position" className="rounded p-1.5 text-white/50 hover:text-white">
                        <Crosshair className="size-3.5" />
                      </button>
                    </>
                  ) : null}
                  <button type="button" onClick={() => onRemove(it.key)} aria-label={`Remove image ${index + 1}`} title="Remove" className="ml-auto rounded-lg p-1.5 text-white/45 hover:bg-red-500/10 hover:text-red-300">
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <input value={it.alt} onChange={(e) => onPatch(it.key, { alt: e.target.value })} maxLength={200} placeholder="Alt text" aria-label={`Image ${index + 1} alternative text`} className={cn(inputClass, "py-1.5 text-[0.78rem]")} />
                <input value={it.caption} onChange={(e) => onPatch(it.key, { caption: e.target.value })} maxLength={200} placeholder="Caption (optional)" aria-label={`Image ${index + 1} caption`} className={cn(inputClass, "py-1.5 text-[0.78rem]")} />
              </li>
            ))}
          </ul>
        ) : (
          <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 px-4 py-8 text-center text-white/50 transition hover:border-white/35 hover:text-white/80">
            <CloudUpload className="size-6 text-accent-2" aria-hidden="true" />
            <span className="text-[0.8rem] font-semibold">Drop images here or click to upload several at once</span>
            <span className="text-[0.7rem] text-white/35">{UPLOAD_LIMITS.image.label}</span>
          </button>
        )}
      </DropArea>
      <ProgressList items={progress} />
      <input
        ref={inputRef}
        type="file"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-label={`Upload ${slot.label}`}
        accept={UPLOAD_LIMITS.image.accept}
        onChange={(e) => {
          const f = [...(e.target.files ?? [])];
          e.target.value = "";
          void run(f, onAdd);
        }}
      />
      <MediaPicker open={picker} onClose={() => setPicker(false)} accept="image" title={`Add to — ${slot.label}`} onSelect={onAdd} />
      <UrlImportDialog open={urlOpen} onClose={() => setUrlOpen(false)} kind="image" onImported={onAdd} />
      <ImageCropper
        open={Boolean(crop)}
        onClose={() => setCrop(null)}
        media={crop?.file ?? null}
        initialAspect={slot.aspect}
        onCropped={(m) => {
          if (crop) onReplace(crop.key, m);
        }}
      />
      <FocusDialog item={items.find((i) => i.key === focusKey) ?? null} onClose={() => setFocusKey(null)} onChange={(x, y) => focusKey && onPatch(focusKey, { focusX: x, focusY: y })} />
    </div>
  );
}

/* ---------------------------------------------------------------- all slots */

export function ProjectMediaManager({ items, onChange, only }: { items: StagedMedia[]; onChange: Dispatch<SetStateAction<StagedMedia[]>>; only?: ProjectMediaRole[] }) {
  const slots = PROJECT_MEDIA_SLOTS.filter((s) => !only || only.includes(s.role));
  // functional updates: several uploads finishing one after another must all be kept
  const add = (role: ProjectMediaRole, m: MediaPreview, replaceSingle: boolean) =>
    onChange((prev) => {
      const fresh: StagedMedia = { key: stageKey(), mediaId: m.id, role, alt: m.alt ?? "", caption: "", focusX: 50, focusY: 50, file: m };
      if (!replaceSingle) return [...prev, fresh];
      const old = prev.find((i) => i.role === role);
      // replacing keeps the alt text and position chosen for this place
      return old ? prev.map((i) => (i.key === old.key ? { ...fresh, key: old.key, alt: old.alt || fresh.alt, focusX: old.focusX, focusY: old.focusY } : i)) : [...prev, fresh];
    });
  const patch = (key: string, p: Partial<StagedMedia>) => onChange((prev) => prev.map((i) => (i.key === key ? { ...i, ...p } : i)));
  const remove = (key: string) => onChange((prev) => prev.filter((i) => i.key !== key));

  return (
    <div className="space-y-4">
      {slots.map((slot) => {
        const own = items.filter((i) => i.role === slot.role);
        if (!slot.multiple) {
          const item = own[0] ?? null;
          return <SingleSlot key={slot.role} slot={slot} item={item} onSet={(m) => add(slot.role, m, true)} onPatch={(p) => item && patch(item.key, p)} onRemove={() => item && remove(item.key)} />;
        }
        return (
          <MultiSlot
            key={slot.role}
            slot={slot}
            items={own}
            onAdd={(m) => add(slot.role, m, false)}
            onPatch={patch}
            onRemove={remove}
            onReplace={(key, m) => patch(key, { mediaId: m.id, file: m })}
            onReorder={(keys) =>
              onChange((prev) => {
                const byKey = new Map(prev.map((i) => [i.key, i]));
                return [...prev.filter((i) => i.role !== slot.role), ...keys.map((k) => byKey.get(k)).filter((i): i is StagedMedia => Boolean(i))];
              })
            }
          />
        );
      })}
    </div>
  );
}
