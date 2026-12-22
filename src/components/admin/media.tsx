"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Check, CloudUpload, Crop, FileText, Film, ImageIcon, Search, X } from "lucide-react";
import { api, checkFile, formatBytes, uploadFile, UPLOAD_LIMITS, type UploadedMedia, type UploadKind } from "./api";
import { useAdmin } from "./AdminProvider";
import { Badge, Button, inputClass, LoadingBlock, Modal } from "./ui";
import { cn } from "@/lib/utils";

export interface MediaPreview {
  id: string;
  kind: string;
  fileName: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  size: number;
  url: string;
  alt?: string;
}

export type Accept = "image" | "video" | "image|video" | "document";
export const kindsOf = (accept: Accept): UploadKind[] => accept.split("|") as UploadKind[];
export const describe = (m: Pick<MediaPreview, "width" | "height" | "size" | "mimeType">) =>
  [m.width && m.height ? `${m.width} × ${m.height}` : null, formatBytes(m.size), m.mimeType.split("/")[1]?.toUpperCase()].filter(Boolean).join(" · ");

/* ---------------------------------------------------------------- thumbnail */

export function MediaThumb({ media, className, fit = "cover" }: { media: Pick<MediaPreview, "kind" | "url" | "fileName" | "alt"> | null; className?: string; fit?: "cover" | "contain" }) {
  if (!media) {
    return (
      <div className={cn("flex items-center justify-center bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.03)_0_10px,transparent_10px_20px)] text-white/25", className)}>
        <ImageIcon className="size-7" aria-hidden="true" />
      </div>
    );
  }
  if (media.kind === "image") {
    // eslint-disable-next-line @next/next/no-img-element -- admin previews of uploaded files, shown as stored
    return <img src={media.url} alt={media.alt || media.fileName} className={cn(fit === "cover" ? "object-cover" : "object-contain", "bg-black/40", className)} loading="lazy" decoding="async" />;
  }
  return (
    <div className={cn("flex flex-col items-center justify-center gap-1.5 bg-black/40 p-2 text-white/60", className)}>
      {media.kind === "video" ? <Film className="size-7" aria-hidden="true" /> : <FileText className="size-7" aria-hidden="true" />}
      <span className="max-w-full truncate text-[0.68rem]">{media.fileName}</span>
    </div>
  );
}

/* ---------------------------------------------------------------- uploader (drop zone + progress) */

type UploadState = { name: string; progress: number; error?: string };

export function Uploader({
  accept,
  multiple = false,
  onUploaded,
  compact = false,
  label,
}: {
  accept: Accept;
  multiple?: boolean;
  onUploaded: (media: UploadedMedia) => void | Promise<void>;
  compact?: boolean;
  label?: string;
}) {
  const { toast } = useAdmin();
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [items, setItems] = useState<UploadState[]>([]);
  const busy = items.some((i) => !i.error && i.progress < 1);
  const kinds = kindsOf(accept);

  const start = async (files: File[]) => {
    if (busy) return;
    const list = multiple ? files : files.slice(0, 1);
    setItems(list.map((f) => ({ name: f.name, progress: 0, error: checkFile(f, kinds) ?? undefined })));
    let ok = 0;
    for (const [i, file] of list.entries()) {
      if (checkFile(file, kinds)) continue;
      try {
        const media = await uploadFile(file, { kinds, onProgress: (p) => setItems((s) => s.map((x, j) => (j === i ? { ...x, progress: p } : x))) });
        setItems((s) => s.map((x, j) => (j === i ? { ...x, progress: 1 } : x)));
        await onUploaded(media);
        ok++;
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        setItems((s) => s.map((x, j) => (j === i ? { ...x, error: message } : x)));
      }
    }
    const failed = list.length - ok;
    if (ok) toast({ tone: "success", title: ok === 1 ? "Upload complete" : `${ok} files uploaded` });
    if (failed) toast({ tone: "error", title: failed === 1 ? "Upload failed" : `${failed} uploads failed`, message: "See the details under the upload area. Nothing else was changed." });
    if (!failed) window.setTimeout(() => setItems([]), 1500);
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void start([...e.dataTransfer.files]);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed text-center transition",
          compact ? "px-4 py-4" : "px-6 py-8",
          over ? "border-accent bg-accent/[0.08]" : "border-white/15 bg-white/[0.02] hover:border-white/30",
        )}
      >
        <CloudUpload className={cn("text-accent-2", compact ? "size-5" : "size-7")} aria-hidden="true" />
        <p className="text-[0.85rem] text-white/80">
          {label ?? "Drop a file here or"}{" "}
          <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="font-bold text-accent-2 underline-offset-4 hover:underline disabled:opacity-50">
            browse
          </button>
        </p>
        <p className="text-[0.72rem] text-white/40">{kinds.map((k) => UPLOAD_LIMITS[k].label).join(" — ")}</p>
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          tabIndex={-1}
          multiple={multiple}
          accept={kinds.map((k) => UPLOAD_LIMITS[k].accept).join(",")}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            if (files.length) void start(files);
          }}
        />
      </div>
      {items.length ? (
        <ul className="mt-3 space-y-2" aria-live="polite">
          {items.map((it, i) => (
            <li key={`${it.name}-${i}`} className="rounded-xl bg-black/30 px-3 py-2 ring-1 ring-white/[0.06] ring-inset">
              <div className="flex items-center justify-between gap-3 text-[0.78rem]">
                <span className="truncate text-white/80">{it.name}</span>
                <span className={cn("shrink-0 font-bold", it.error ? "text-red-300" : it.progress >= 1 ? "text-emerald-300" : "text-white/60")}>
                  {it.error ? "Failed" : it.progress >= 1 ? "Done" : `${Math.round(it.progress * 100)}%`}
                </span>
              </div>
              {it.error ? (
                <p className="mt-1 text-[0.74rem] text-red-300" role="alert">
                  {it.error}
                </p>
              ) : (
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(it.progress * 100)} aria-label={`Uploading ${it.name}`}>
                  <div className="h-full rounded-full bg-[linear-gradient(90deg,#e50924,#ff4d5e)] transition-[width] duration-200" style={{ width: `${Math.round(it.progress * 100)}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- library picker */

type LibraryItem = UploadedMedia & { uses: number; live: boolean };

export function MediaPicker({ open, onClose, accept, onSelect, title = "Choose a file" }: { open: boolean; onClose: () => void; accept: Accept; onSelect: (m: MediaPreview) => void; title?: string }) {
  const [items, setItems] = useState<LibraryItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  // every time the picker opens it starts with nothing selected
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSelected(null);
      setError(null);
    }
  }

  const fetchLibrary = useCallback(async () => {
    const results = await Promise.all(kindsOf(accept).map((k) => api<{ items: LibraryItem[] }>("GET", `/api/admin/media?kind=${k}&sort=newest`)));
    return results.flatMap((r) => r.items).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [accept]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetchLibrary().then(
      (list) => {
        if (alive) setItems(list);
      },
      (e: unknown) => {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      },
    );
    return () => {
      alive = false;
    };
  }, [open, fetchLibrary]);

  const reload = async () => {
    try {
      setItems(await fetchLibrary());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (items ?? []).filter((m) => !s || m.fileName.toLowerCase().includes(s) || m.alt.toLowerCase().includes(s));
  }, [items, q]);
  const chosen = shown.find((m) => m.id === selected) ?? null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description="Pick a file from the media library or upload a new one. Using a file here never changes any other place that uses it."
      size="xl"
      footer={
        <>
          <span className="mr-auto truncate text-[0.78rem] text-white/50">{chosen ? `${chosen.fileName} · ${describe(chosen)}` : "Nothing selected"}</span>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!chosen}
            icon={<Check className="size-4" />}
            onClick={() => {
              if (chosen) {
                onSelect(chosen);
                onClose();
              }
            }}
          >
            Use this file
          </Button>
        </>
      }
    >
      <Uploader
        accept={accept}
        multiple
        compact
        onUploaded={async (m) => {
          await reload();
          setSelected(m.id);
        }}
      />
      <div className="relative mt-5 mb-4">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by file name or alt text" aria-label="Search the media library" className={cn(inputClass, "pl-9")} />
      </div>
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      {!items && !error ? <LoadingBlock /> : null}
      {items && !shown.length ? <p className="py-10 text-center text-sm text-muted">No files yet{q ? " match your search" : ""}.</p> : null}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {shown.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => setSelected(m.id)}
              onDoubleClick={() => {
                onSelect(m);
                onClose();
              }}
              aria-pressed={selected === m.id}
              className={cn(
                "group relative block w-full overflow-hidden rounded-xl text-left ring-1 transition ring-inset",
                selected === m.id ? "ring-2 ring-accent shadow-[0_0_24px_-6px_rgba(229,9,36,0.8)]" : "ring-white/10 hover:ring-white/30",
              )}
            >
              <MediaThumb media={m} className="aspect-square w-full" fit={m.kind === "image" && m.mimeType === "image/png" ? "contain" : "cover"} />
              <span className="block truncate bg-black/60 px-2 py-1.5 text-[0.7rem] text-white/75">{m.fileName}</span>
              {selected === m.id ? (
                <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-accent text-white">
                  <Check className="size-3.5" />
                </span>
              ) : null}
              {m.uses ? <Badge className="absolute top-2 left-2 bg-black/70!">{m.uses} use{m.uses === 1 ? "" : "s"}</Badge> : null}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/* ---------------------------------------------------------------- crop */

const ASPECTS: { label: string; value: number | null }[] = [
  { label: "Free", value: null },
  { label: "1 : 1", value: 1 },
  { label: "2 : 3", value: 2 / 3 },
  { label: "9 : 19.5", value: 9 / 19.5 },
  { label: "16 : 10", value: 16 / 10 },
  { label: "4 : 5", value: 4 / 5 },
  { label: "3 : 4", value: 3 / 4 },
  { label: "16 : 9", value: 16 / 9 },
  { label: "1200 × 630", value: 1200 / 630 },
];

type Rect = { x: number; y: number; w: number; h: number };
type DragMode = "move" | "nw" | "ne" | "sw" | "se";

function fitRect(W: number, H: number, aspect: number | null): Rect {
  if (!aspect) return { x: W * 0.05, y: H * 0.05, w: W * 0.9, h: H * 0.9 };
  let w = W * 0.9;
  let h = w / aspect;
  if (h > H * 0.9) {
    h = H * 0.9;
    w = h * aspect;
  }
  return { x: (W - w) / 2, y: (H - h) / 2, w, h };
}

/** Crops an image into a NEW file (the original stays in the library, unchanged). */
export function ImageCropper({
  open,
  onClose,
  media,
  onCropped,
  initialAspect = null,
}: {
  open: boolean;
  onClose: () => void;
  media: MediaPreview | null;
  onCropped: (m: MediaPreview) => void;
  /** the frame the place needs, e.g. 2 / 3 for a poster (the admin can still pick another) */
  initialAspect?: number | null;
}) {
  const { toast, fail } = useAdmin();
  const W = media?.width ?? 1;
  const H = media?.height ?? 1;
  const [aspect, setAspect] = useState<number | null>(null);
  const [rect, setRect] = useState<Rect>(() => fitRect(W, H, null));
  const [busy, setBusy] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: DragMode; startX: number; startY: number; start: Rect } | null>(null);

  // a fresh frame each time the cropper opens for a picture
  const openKey = open && media ? media.id : null;
  const [lastKey, setLastKey] = useState<string | null>(null);
  if (openKey !== lastKey) {
    setLastKey(openKey);
    if (openKey && media) {
      setAspect(initialAspect);
      setRect(fitRect(media.width ?? 1, media.height ?? 1, initialAspect));
    }
  }

  const scale = () => (boxRef.current ? W / boxRef.current.getBoundingClientRect().width : 1);
  const clamp = (r: Rect): Rect => {
    const w = Math.min(Math.max(r.w, 16), W);
    const h = Math.min(Math.max(r.h, 16), H);
    return { w, h, x: Math.min(Math.max(r.x, 0), W - w), y: Math.min(Math.max(r.y, 0), H - h) };
  };

  const startDrag = (mode: DragMode, e: ReactPointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { mode, startX: e.clientX, startY: e.clientY, start: rect };
  };
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const k = scale();
    const dx = (e.clientX - d.startX) * k;
    const dy = (e.clientY - d.startY) * k;
    const s = d.start;
    if (d.mode === "move") return setRect(clamp({ ...s, x: s.x + dx, y: s.y + dy }));
    let { x, y, w, h } = s;
    if (d.mode.includes("e")) w = s.w + dx;
    if (d.mode.includes("w")) {
      w = s.w - dx;
      x = s.x + dx;
    }
    if (d.mode.includes("s")) h = s.h + dy;
    if (d.mode.includes("n")) {
      h = s.h - dy;
      y = s.y + dy;
    }
    if (aspect) {
      h = w / aspect;
      if (d.mode.includes("n")) y = s.y + s.h - h;
    }
    if (w < 16 || h < 16 || x < 0 || y < 0 || x + w > W || y + h > H) return;
    setRect({ x, y, w, h });
  };
  const onUp = () => {
    drag.current = null;
  };

  const save = async () => {
    if (!media || busy) return;
    setBusy(true);
    try {
      const { item } = await api<{ item: MediaPreview }>("POST", `/api/admin/media/${media.id}/crop`, { x: rect.x, y: rect.y, width: rect.w, height: rect.h });
      toast({ tone: "success", title: "Cropped image saved", message: `${item.width} × ${item.height} — saved as a new file; the original is unchanged.` });
      onCropped(item);
      onClose();
    } catch (e) {
      fail("Crop failed — nothing was changed", e);
    } finally {
      setBusy(false);
    }
  };

  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Crop image"
      description="Drag the frame or its corners. The crop is saved as a new file and used here; other places keep the original."
      size="lg"
      footer={
        <>
          <span className="mr-auto text-[0.78rem] text-white/50 tabular-nums">
            {Math.round(rect.w)} × {Math.round(rect.h)} px
          </span>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" icon={<Crop className="size-4" />} loading={busy} onClick={save}>
            Save crop
          </Button>
        </>
      }
    >
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Aspect ratio">
        {ASPECTS.map((a) => (
          <Button
            key={a.label}
            size="sm"
            variant={aspect === a.value ? "primary" : "secondary"}
            onClick={() => {
              setAspect(a.value);
              setRect(fitRect(W, H, a.value));
            }}
          >
            {a.label}
          </Button>
        ))}
      </div>
      {media ? (
        <div className="flex justify-center">
          <div
            ref={boxRef}
            className="relative max-h-[60vh] touch-none select-none"
            style={{ aspectRatio: `${W} / ${H}`, width: `min(100%, calc(60vh * ${W / H}))` }}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- the stored file, shown as-is for cropping */}
            <img src={media.url} alt="" className="absolute inset-0 h-full w-full" draggable={false} />
            {/* dimmed area outside the frame */}
            <div aria-hidden="true" className="absolute inset-x-0 top-0 bg-black/60" style={{ height: pct(rect.y, H) }} />
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 bg-black/60" style={{ height: pct(H - rect.y - rect.h, H) }} />
            <div aria-hidden="true" className="absolute left-0 bg-black/60" style={{ top: pct(rect.y, H), height: pct(rect.h, H), width: pct(rect.x, W) }} />
            <div aria-hidden="true" className="absolute right-0 bg-black/60" style={{ top: pct(rect.y, H), height: pct(rect.h, H), width: pct(W - rect.x - rect.w, W) }} />
            <div
              role="slider"
              tabIndex={0}
              aria-label="Crop area (arrow keys move it)"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round((rect.x / W) * 100)}
              aria-valuetext={`${Math.round(rect.w)} by ${Math.round(rect.h)} pixels at ${Math.round(rect.x)}, ${Math.round(rect.y)}`}
              onKeyDown={(e) => {
                const step = (e.shiftKey ? 0.05 : 0.01) * Math.max(W, H);
                const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
                const m = moves[e.key];
                if (m) {
                  e.preventDefault();
                  setRect((r) => clamp({ ...r, x: r.x + m[0], y: r.y + m[1] }));
                }
              }}
              onPointerDown={(e) => startDrag("move", e)}
              className="absolute cursor-move ring-2 ring-white outline-none focus-visible:ring-accent"
              style={{ left: pct(rect.x, W), top: pct(rect.y, H), width: pct(rect.w, W), height: pct(rect.h, H) }}
            >
              <span aria-hidden="true" className="absolute inset-y-0 left-1/3 w-px bg-white/40" />
              <span aria-hidden="true" className="absolute inset-y-0 left-2/3 w-px bg-white/40" />
              <span aria-hidden="true" className="absolute inset-x-0 top-1/3 h-px bg-white/40" />
              <span aria-hidden="true" className="absolute inset-x-0 top-2/3 h-px bg-white/40" />
              {(["nw", "ne", "sw", "se"] as const).map((c) => (
                <span
                  key={c}
                  aria-hidden="true"
                  onPointerDown={(e) => startDrag(c, e)}
                  className={cn(
                    "absolute size-4 rounded-full border-2 border-white bg-accent shadow",
                    c.includes("n") ? "-top-2" : "-bottom-2",
                    c.includes("w") ? "-left-2" : "-right-2",
                    c === "nw" || c === "se" ? "cursor-nwse-resize" : "cursor-nesw-resize",
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

/* ---------------------------------------------------------------- focal point */

/** Click or drag on the picture to choose where the face sits; every crop of this slot keeps that point in view. */
export function FocusPicker({ media, x, y, onChange }: { media: MediaPreview; x: number; y: number; onChange: (x: number, y: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const set = (e: ReactPointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const nx = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
    const ny = Math.round(Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)));
    onChange(nx, ny);
  };
  return (
    <div className="space-y-3">
      <div
        ref={ref}
        className="relative w-full cursor-crosshair touch-none overflow-hidden rounded-xl ring-1 ring-white/10"
        style={{ aspectRatio: `${media.width ?? 4} / ${media.height ?? 3}` }}
        onPointerDown={(e) => {
          dragging.current = true;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          set(e);
        }}
        onPointerMove={(e) => dragging.current && set(e)}
        onPointerUp={() => (dragging.current = false)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- the stored file, shown as-is */}
        <img src={media.url} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
        <span aria-hidden="true" className="absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.25),0_0_18px_rgba(229,9,36,0.9)]" style={{ left: `${x}%`, top: `${y}%` }}>
          <span className="absolute inset-[9px] rounded-full bg-accent" />
        </span>
      </div>
      <div className="flex gap-2" aria-label="How the picture is framed">
        {[
          { label: "Wide", ratio: "16 / 9" },
          { label: "Portrait", ratio: "4 / 5" },
          { label: "Square", ratio: "1 / 1" },
        ].map((f) => (
          <figure key={f.label} className="flex-1">
            <div className="overflow-hidden rounded-lg ring-1 ring-white/10" style={{ aspectRatio: f.ratio }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- framing preview */}
              <img src={media.url} alt="" className="h-full w-full object-cover" style={{ objectPosition: `${x}% ${y}%` }} draggable={false} />
            </div>
            <figcaption className="mt-1 text-center text-[0.68rem] text-white/45">{f.label}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export function RemoveButton({ onClick, label = "Remove" }: { onClick: () => void; label?: string }) {
  return (
    <Button size="sm" variant="ghost" onClick={onClick} icon={<X className="size-3.5" />}>
      {label}
    </Button>
  );
}
