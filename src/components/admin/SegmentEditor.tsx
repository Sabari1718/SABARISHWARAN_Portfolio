"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { SEGMENT_WEIGHTS, isSafeColorValue, type TextSegment } from "@/lib/content/project-config";
import { ColorInput } from "./fields";
import { Button, inputClass } from "./ui";
import { cn } from "@/lib/utils";

/*
 * Reusable text-in-coloured-parts editor: "VA" white + "GROUPS" red, "SABARISHWARAN" white + "S" red, …
 * Any colour (picker + HEX/RGB input, with brand quick picks), optional font weight per part, reorder, delete and a
 * live preview. Stored as plain data ([{ text, color, weight }]) and always rendered as plain text on the site.
 */

const QUICK = [
  { label: "White", value: "#FFFFFF" },
  { label: "Brand red", value: "#E50914" },
  { label: "Muted", value: "#B8B2B5" },
];
const WEIGHT_LABELS: Record<string, string> = { "": "Default weight", "400": "Regular", "500": "Medium", "600": "Semibold", "700": "Bold", "800": "Extra bold", "900": "Black" };

export function SegmentEditor({
  label,
  help,
  value,
  onChange,
  preview = "display",
  max = 12,
  error,
}: {
  label: string;
  help?: string;
  value: TextSegment[];
  onChange: (next: TextSegment[]) => void;
  /** how the preview is set: display = the condensed title face in capitals, body = normal text */
  preview?: "display" | "body";
  max?: number;
  error?: string;
}) {
  const rows = value.length ? value : [{ text: "", color: "", weight: "" as const }];
  const set = (i: number, patch: Partial<TextSegment>) => onChange(rows.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const remove = (i: number) => onChange(rows.filter((_, j) => j !== i));

  return (
    <div className="space-y-3 rounded-2xl bg-white/[0.02] p-4 ring-1 ring-white/[0.08] ring-inset">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[0.82rem] font-semibold text-white/90">{label}</p>
          {help ? <p className="mt-0.5 text-[0.75rem] text-white/50">{help}</p> : null}
        </div>
        <Button size="sm" variant="secondary" icon={<Plus className="size-3.5" />} disabled={rows.length >= max} onClick={() => onChange([...rows, { text: "", color: "#E50914", weight: "" }])}>
          Add part
        </Button>
      </div>

      <ol className="space-y-2.5">
        {rows.map((seg, i) => (
          <li key={i} className="space-y-2 rounded-xl bg-black/35 p-2.5 ring-1 ring-white/[0.06]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-5 text-right text-[0.72rem] font-bold text-white/30 tabular-nums">{i + 1}</span>
              <input
                value={seg.text}
                onChange={(e) => set(i, { text: e.target.value })}
                placeholder={`Part ${i + 1}`}
                aria-label={`${label} — part ${i + 1} text`}
                maxLength={120}
                className={cn(inputClass, "min-w-[10rem] flex-1")}
              />
              <select
                value={seg.weight}
                onChange={(e) => set(i, { weight: e.target.value as TextSegment["weight"] })}
                aria-label={`${label} — part ${i + 1} weight`}
                className={cn(inputClass, "w-auto py-2 text-[0.82rem]")}
              >
                {SEGMENT_WEIGHTS.map((w) => (
                  <option key={w} value={w} className="bg-[#111]">
                    {WEIGHT_LABELS[w]}
                  </option>
                ))}
              </select>
              <div className="flex items-center">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move part ${i + 1} up`} className="rounded p-1.5 text-white/45 hover:text-white disabled:opacity-25">
                  <ArrowUp className="size-3.5" />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move part ${i + 1} down`} className="rounded p-1.5 text-white/45 hover:text-white disabled:opacity-25">
                  <ArrowDown className="size-3.5" />
                </button>
                <button type="button" onClick={() => remove(i)} disabled={rows.length <= 1} aria-label={`Delete part ${i + 1}`} className="rounded-lg p-1.5 text-white/40 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-25">
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pl-7">
              <div className="min-w-[14rem] flex-1">
                <ColorInput id={`seg-${label}-${i}`} value={seg.color} onChange={(c) => set(i, { color: c })} invalid={Boolean(seg.color) && !isSafeColorValue(seg.color)} placeholder="Empty = inherit" />
              </div>
              {QUICK.map((q) => (
                <button
                  key={q.value}
                  type="button"
                  onClick={() => set(i, { color: q.value })}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.72rem] font-semibold ring-1 ring-inset",
                    seg.color.toUpperCase() === q.value ? "bg-white/12 text-white ring-white/30" : "bg-white/[0.03] text-white/60 ring-white/10 hover:text-white",
                  )}
                >
                  <span aria-hidden="true" className="size-3 rounded-full ring-1 ring-white/30" style={{ background: q.value }} />
                  {q.label}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>

      <div className="rounded-xl bg-[#050505] p-4 ring-1 ring-white/[0.08]">
        <p className="mb-1.5 text-[0.66rem] font-bold tracking-[0.2em] text-white/40 uppercase">Live preview</p>
        <p className={preview === "display" ? "font-display text-[clamp(1.7rem,3.6vw,2.6rem)] leading-[0.95] tracking-[0.02em] text-white uppercase" : "text-[1rem] text-white"}>
          {rows.map((s, i) => (
            <span key={i} style={{ ...(s.color && isSafeColorValue(s.color) ? { color: s.color } : {}), ...(s.weight ? { fontWeight: Number(s.weight) } : {}) }}>
              {i > 0 ? " " : null}
              {s.text || "…"}
            </span>
          ))}
        </p>
      </div>
      {error ? (
        <p className="text-[0.8rem] text-red-300" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
