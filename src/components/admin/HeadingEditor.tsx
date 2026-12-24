"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import { HeadingSegments } from "@/components/ui/HeadingSegments";
import { isHeadingHex, parseHeadingSegments, serializeHeadingSegments, type HeadingSegment, type HeadingWeight } from "@/lib/content/text";
import { ColorInput } from "./fields";
import { Button, inputClass } from "./ui";
import { cn } from "@/lib/utils";

/*
 * The one editor for every segmented heading (section headings, hero, contact, about, Special Episode titles, What I
 * Bring cards…). Stored as `text` + `accent` (JSON parts, see parseHeadingSegments), so older values keep working.
 * Plain mode = the whole heading in one colour; coloured parts = any number of parts, each white, brand red or an
 * exact HEX colour, with an optional weight. The live preview uses the site's own renderer.
 */

interface HeadingEditorProps {
  label?: string;
  text: string;
  accent: string;
  onChange: (nextText: string, nextAccent: string) => void;
  help?: string;
  error?: string;
  /** accent words used when nothing is stored (e.g. the last word, for headings whose design colours it) */
  fallbackAccent?: string;
  /** "Reset to default" restores these exact values (shown only when given) */
  defaultText?: string;
  defaultAccent?: string;
  /** classes of the live preview text (e.g. to look like a poster title) */
  previewClassName?: string;
}

const MAX_PARTS = 12;
const WEIGHTS: { value: HeadingWeight; label: string }[] = [
  { value: "", label: "Default weight" },
  { value: "400", label: "Regular (400)" },
  { value: "500", label: "Medium (500)" },
  { value: "600", label: "Semibold (600)" },
  { value: "700", label: "Bold (700)" },
  { value: "800", label: "Extra bold (800)" },
  { value: "900", label: "Black (900)" },
];
type Tone = "white" | "red" | "custom";
// a part being given a custom colour stays "custom" while its HEX is half typed (only a valid HEX is saved)
const toneOf = (s: HeadingSegment): Tone => (typeof s.hex === "string" ? "custom" : s.color);
const isPlain = (segs: HeadingSegment[]) => segs.length === 1 && segs[0].color === "white" && segs[0].hex === undefined && !segs[0].weight;
const keyOf = (text: string, accent: string) => `${text}\u0000${accent}`;

export function HeadingEditor({ label = "Heading", text, accent, onChange, help, error, fallbackAccent, defaultText, defaultAccent, previewClassName }: HeadingEditorProps) {
  const parse = (t: string, a: string) => {
    const parsed = parseHeadingSegments(t, a.trim() ? a : (fallbackAccent ?? ""));
    return parsed.length > 0 ? parsed : [{ text: "", color: "white" as const }];
  };
  // local parts, so a space typed at the end of a part (or an empty new part) survives until the next keystroke;
  // re-read from the props only when they were changed from outside (cancel, reset, reload)
  const propKey = keyOf(text, accent);
  const [state, setState] = useState(() => ({ key: propKey, segments: parse(text, accent) }));
  const [mode, setMode] = useState<"plain" | "parts">(() => (isPlain(state.segments) ? "plain" : "parts"));
  let segments = state.segments;
  if (propKey !== state.key) {
    const local = serializeHeadingSegments(state.segments);
    const next = keyOf(local.text, local.accent) === propKey ? state.segments : parse(text, accent);
    setState({ key: propKey, segments: next });
    if (next !== state.segments && !isPlain(next) && mode === "plain") setMode("parts");
    segments = next;
  }

  const commit = (next: HeadingSegment[]) => {
    const out = serializeHeadingSegments(next);
    setState({ key: keyOf(out.text, out.accent), segments: next });
    onChange(out.text, out.accent);
  };
  const updateAt = (index: number, patch: Partial<HeadingSegment>) => commit(segments.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  const setTone = (index: number, tone: Tone) => {
    const s = segments[index];
    if (tone === "custom") updateAt(index, { hex: isHeadingHex(s.hex) ? s.hex : s.color === "red" ? "#E50914" : "#FFFFFF" });
    else updateAt(index, { color: tone, hex: undefined });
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
    if (segments.length >= MAX_PARTS) return;
    commit([...segments, { text: "", color: "red" }]);
  };
  const toPlain = () => {
    setMode("plain");
    commit([{ text: segments.map((s) => s.text.trim()).filter(Boolean).join(" "), color: "white" }]);
  };
  const canReset = defaultText !== undefined;
  const reset = () => {
    const next = parse(defaultText ?? "", defaultAccent ?? "");
    setState({ key: keyOf(defaultText ?? "", defaultAccent ?? ""), segments: next });
    setMode(isPlain(next) ? "plain" : "parts");
    onChange(defaultText ?? "", defaultAccent ?? "");
  };

  return (
    <div className="space-y-3 rounded-2xl bg-white/[0.02] p-4 ring-1 ring-white/[0.08] ring-inset sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[0.82rem] font-semibold text-white/90">{label}</p>
          {help ? <p className="text-[0.75rem] text-white/50">{help}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label={`${label}: text mode`} className="inline-flex rounded-lg bg-black/40 p-0.5 ring-1 ring-white/10">
            {(["plain", "parts"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => (m === "plain" ? toPlain() : setMode("parts"))}
                className={cn("rounded-md px-2.5 py-1 text-[0.72rem] font-bold transition", mode === m ? "bg-white/12 text-white" : "text-white/55 hover:text-white")}
              >
                {m === "plain" ? "Plain text" : "Coloured parts"}
              </button>
            ))}
          </div>
          {canReset ? (
            <Button type="button" variant="ghost" size="sm" onClick={reset} title="Restore the original wording and colours">
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset to default
            </Button>
          ) : null}
        </div>
      </div>

      {mode === "plain" ? (
        <input
          type="text"
          value={segments.map((s) => s.text).join(segments.length > 1 ? " " : "")}
          onChange={(e) => commit([{ text: e.target.value, color: "white" }])}
          placeholder="Heading text"
          aria-label={label}
          className={inputClass}
        />
      ) : (
        <>
          <div className="space-y-2.5">
            {segments.map((seg, i) => {
              const tone = toneOf(seg);
              return (
                <div key={i} className="space-y-2 rounded-xl bg-black/35 p-2.5 ring-1 ring-white/[0.06]">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={seg.text}
                      onChange={(e) => updateAt(i, { text: e.target.value })}
                      placeholder={`Part ${i + 1}`}
                      aria-label={`${label}: part ${i + 1} text`}
                      maxLength={120}
                      className={cn(inputClass, "min-w-[160px] flex-1")}
                    />
                    <div className="flex items-center gap-1">
                      <Button type="button" variant="ghost" size="sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move part ${i + 1} up`}>
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button type="button" variant="ghost" size="sm" onClick={() => move(i, 1)} disabled={i === segments.length - 1} aria-label={`Move part ${i + 1} down`}>
                        <ArrowDown className="size-3.5" />
                      </Button>
                      <Button type="button" variant="ghost" size="sm" onClick={() => remove(i)} disabled={segments.length <= 1} aria-label={`Remove part ${i + 1}`}>
                        <Trash2 className="size-3.5 text-red-400" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5" role="group" aria-label={`Colour of part ${i + 1}`}>
                      {(
                        [
                          ["white", "White", "bg-white ring-white/30"],
                          ["red", "Brand red", "bg-accent ring-accent/50"],
                          ["custom", "Custom", "bg-[conic-gradient(#e50914,#f5c518,#1db954,#3b82f6,#e50914)] ring-white/30"],
                        ] as const
                      ).map(([value, name, swatch]) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={tone === value}
                          onClick={() => setTone(i, value)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.75rem] font-semibold ring-1 transition ring-inset",
                            tone === value ? "bg-white/12 text-white ring-white/30" : "bg-white/[0.03] text-white/60 ring-white/10 hover:text-white",
                          )}
                        >
                          <span aria-hidden="true" className={cn("size-3 rounded-full ring-1", swatch)} />
                          {name}
                        </button>
                      ))}
                    </div>
                    {tone === "custom" ? (
                      <div className="w-[13.5rem]">
                        <ColorInput
                          id={`seg-hex-${label.replace(/\W+/g, "-")}-${i}`}
                          value={seg.hex ?? ""}
                          onChange={(v) => updateAt(i, { hex: v.trim() })}
                          invalid={Boolean(seg.hex) && !isHeadingHex(seg.hex)}
                          placeholder="#FFFFFF"
                        />
                      </div>
                    ) : null}
                    <select
                      value={seg.weight ?? ""}
                      onChange={(e) => updateAt(i, { weight: (e.target.value || undefined) as HeadingWeight | undefined })}
                      aria-label={`Weight of part ${i + 1}`}
                      className={cn(inputClass, "w-auto py-1.5 text-[0.78rem]")}
                    >
                      {WEIGHTS.map((w) => (
                        <option key={w.value} value={w.value}>
                          {w.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={add} disabled={segments.length >= MAX_PARTS}>
            <Plus className="size-3.5" aria-hidden="true" />
            Add part
          </Button>
        </>
      )}

      <div className="rounded-xl bg-[#050505] p-4 ring-1 ring-white/[0.08]">
        <p className="mb-1.5 text-[0.68rem] font-bold tracking-[0.2em] text-white/40 uppercase">Live preview</p>
        <p className={previewClassName ?? "font-display text-[clamp(1.6rem,3.5vw,2.5rem)] leading-[0.95] tracking-[0.02em] text-white uppercase"}>
          <HeadingSegments segments={segments.map((s) => ({ ...s, text: s.text || "…" }))} />
        </p>
      </div>

      {error ? <p className="text-[0.8rem] text-red-300">{error}</p> : null}
    </div>
  );
}
