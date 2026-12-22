"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { parseHeadingSegments, serializeHeadingSegments, type HeadingColor, type HeadingSegment } from "@/lib/content/text";
import { Button, inputClass } from "./ui";
import { cn } from "@/lib/utils";

interface HeadingEditorProps {
  label?: string;
  text: string;
  accent: string;
  onChange: (nextText: string, nextAccent: string) => void;
  help?: string;
  error?: string;
}

const COLORS: { value: HeadingColor; label: string; swatchClass: string }[] = [
  { value: "white", label: "Pure White (#FFFFFF)", swatchClass: "bg-white ring-white/30" },
  { value: "red", label: "Brand Red", swatchClass: "bg-accent ring-accent/50" },
];

export function HeadingEditor({ label = "Heading", text, accent, onChange, help, error }: HeadingEditorProps) {
  const parsed = parseHeadingSegments(text, accent);
  const segments: HeadingSegment[] = parsed.length > 0 ? parsed : [{ text: "", color: "white" }];

  const commit = (next: HeadingSegment[]) => {
    const { text: nextText, accent: nextAccent } = serializeHeadingSegments(next);
    onChange(nextText, nextAccent);
  };

  const updateAt = (index: number, patch: Partial<HeadingSegment>) => {
    const next = segments.map((s, i) => (i === index ? { ...s, ...patch } : s));
    commit(next);
  };

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= segments.length) return;
    const next = [...segments];
    [next[index], next[target]] = [next[target], next[index]];
    commit(next);
  };

  const remove = (index: number) => {
    if (segments.length <= 1) return;
    commit(segments.filter((_, i) => i !== index));
  };

  const add = () => {
    commit([...segments, { text: "NEW SEGMENT", color: "red" }]);
  };

  return (
    <div className="space-y-3 rounded-2xl bg-white/[0.02] p-4 ring-1 ring-white/[0.08] ring-inset sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[0.82rem] font-semibold text-white/90">{label}</p>
          {help ? <p className="text-[0.75rem] text-white/50">{help}</p> : null}
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={add}>
          <Plus className="size-3.5" aria-hidden="true" />
          Add segment
        </Button>
      </div>

      <div className="space-y-2.5">
        {segments.map((seg, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl bg-black/35 p-2.5 ring-1 ring-white/[0.06]">
            <input
              type="text"
              value={seg.text}
              onChange={(e) => updateAt(i, { text: e.target.value })}
              placeholder={`Segment ${i + 1}`}
              aria-label={`Heading segment ${i + 1}`}
              className={cn(inputClass, "min-w-[180px] flex-1")}
            />
            <div className="flex items-center gap-1.5" role="group" aria-label={`Color for segment ${i + 1}`}>
              {COLORS.map((c) => {
                const active = seg.color === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => updateAt(i, { color: c.value })}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.75rem] font-semibold transition ring-1 ring-inset",
                      active ? "bg-white/12 text-white ring-white/30" : "bg-white/[0.03] text-white/60 ring-white/10 hover:text-white",
                    )}
                  >
                    <span aria-hidden="true" className={cn("size-3 rounded-full ring-1", c.swatchClass)} />
                    <span>{c.value === "white" ? "White" : "Red"}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                <ArrowUp className="size-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => move(i, 1)} disabled={i === segments.length - 1} aria-label="Move down">
                <ArrowDown className="size-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => remove(i)} disabled={segments.length <= 1} aria-label="Remove segment">
                <Trash2 className="size-3.5 text-red-400" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-[#050505] p-4 ring-1 ring-white/[0.08]">
        <p className="mb-1.5 text-[0.68rem] font-bold tracking-[0.2em] text-white/40 uppercase">Live Preview</p>
        <p className="font-display text-[clamp(1.6rem,3.5vw,2.5rem)] leading-[0.95] tracking-[0.02em] text-white uppercase">
          {segments.map((seg, idx) => (
            <span key={idx} className={seg.color === "red" ? "text-accent-2" : "text-white"}>
              {idx > 0 ? " " : null}
              {seg.text || "..."}
            </span>
          ))}
        </p>
      </div>

      {error ? <p className="text-[0.8rem] text-red-300">{error}</p> : null}
    </div>
  );
}
