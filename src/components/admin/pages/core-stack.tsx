"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Cpu, Eye, EyeOff, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { useAdmin } from "../AdminProvider";
import { api } from "../api";
import { Button, Card, PageHeader, SectionTitle, inputClass } from "../ui";
import { TechIcon } from "@/components/ui/TechIcon";
import {
  coreStackColorClass,
  type CoreStackConfig,
  type CoreStackHeadingColor,
  type CoreStackTextColor,
} from "@/lib/content/core-stack";
import { cn } from "@/lib/utils";

const DEFAULT_CONFIG: CoreStackConfig = {
  enabled: true,
  label: "Core stack",
  labelColor: "white",
  headingSegments: [
    { text: "FLUTTER", color: "white" },
    { text: "&", color: "red" },
    { text: "DART", color: "white" },
  ],
  description: "The heart of my work: the stack behind every role on my resume and my mobile applications.",
  descriptionColor: "muted",
  technologies: [
    { id: "t1", name: "Flutter", icon: "Flutter" },
    { id: "t2", name: "Dart", icon: "Dart" },
  ],
  innerOrbit: ["Riverpod", "GetX", "BLoC", "Firebase"],
  outerOrbit: ["Google Maps", "REST APIs", "WebSockets", "Push Notifications", "Git"],
  stats: [
    { id: "s1", value: "3", label: "Flutter roles", valueColor: "white", labelColor: "muted", enabled: true },
    { id: "s2", value: "5", label: "Flutter projects", valueColor: "white", labelColor: "muted", enabled: true },
    { id: "s3", value: "3", label: "On Google Play", valueColor: "red", labelColor: "muted", enabled: true },
  ],
  projects: [
    { id: "p1", title: "RoadBuddy", status: "Live on Google Play", enabled: true },
    { id: "p2", title: "RoadBuddy Partner", status: "Live on Google Play", enabled: true },
    { id: "p3", title: "SVA Business User", status: "Live on Google Play", enabled: true },
  ],
};

function ColorPicker({
  value,
  onChange,
  includeMuted = false,
}: {
  value: CoreStackTextColor;
  onChange: (c: CoreStackTextColor) => void;
  includeMuted?: boolean;
}) {
  const options: { value: CoreStackTextColor; label: string; dot: string }[] = [
    { value: "white", label: "White", dot: "bg-white ring-white/30" },
    { value: "red", label: "Brand Red", dot: "bg-accent ring-accent/50" },
    ...(includeMuted ? [{ value: "muted" as const, label: "Muted", dot: "bg-white/45 ring-white/20" }] : []),
  ];
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.74rem] font-semibold transition ring-1 ring-inset",
            value === o.value ? "bg-white/12 text-white ring-white/30" : "bg-white/[0.03] text-white/60 ring-white/10 hover:text-white",
          )}
        >
          <span aria-hidden="true" className={cn("size-2.5 rounded-full ring-1", o.dot)} />
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function CoreStackPage() {
  const { toast, fail } = useAdmin();
  const [saved, setSaved] = useState<CoreStackConfig>(DEFAULT_CONFIG);
  const [config, setConfig] = useState<CoreStackConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newInner, setNewInner] = useState("");
  const [newOuter, setNewOuter] = useState("");

  /* state is set in the promise callbacks (`loading` starts true and this only runs on mount) */
  const load = useCallback(
    () =>
      api<{ config: CoreStackConfig | null }>("GET", "/api/admin/core-stack")
        .then((res) => {
          if (res.config) {
            setSaved(res.config);
            setConfig(res.config);
          }
        })
        .catch((e) => {
          fail("Failed to load Core Stack", e);
        })
        .finally(() => setLoading(false)),
    [fail],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    setSaving(true);
    try {
      const res = await api<{ config: CoreStackConfig }>("PUT", "/api/admin/core-stack", config);
      setSaved(res.config);
      setConfig(res.config);
      toast({ tone: "success", title: "Core Stack saved! Click Publish to push live." });
    } catch (e) {
      fail("Save failed", e);
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    setConfig(saved);
    toast({ tone: "info", title: "Reset to saved values" });
  }

  function moveItem<T>(arr: T[], idx: number, dir: -1 | 1): T[] {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    return copy;
  }

  if (loading) {
    return <p className="text-sm text-white/50">Loading Core Stack settings...</p>;
  }

  return (
    <>
      <PageHeader
        icon={<Cpu className="size-5" aria-hidden="true" />}
        title="Core Stack Management"
        description="Manage the Flutter & Dart Core Stack spotlight: heading segments, colors, technologies, orbital icons, statistics, and projects."
      />

      <div className="space-y-6 pb-20">
        {/* Live Preview */}
        <Card className="overflow-hidden border-white/10 bg-[#050505] p-6">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[0.68rem] font-extrabold tracking-[0.22em] text-white/45 uppercase">Live Preview</span>
            <span className="text-xs text-white/50">{config.enabled ? "Visible on site" : "Hidden on site"}</span>
          </div>
          <div className={cn("rounded-2xl border border-white/[0.08] bg-[radial-gradient(60%_70%_at_15%_15%,rgba(var(--brand-rgb),0.14),transparent_65%),#09090b] p-6", !config.enabled && "opacity-40")}>
            <p className={cn("flex items-center gap-2 text-[0.68rem] font-extrabold tracking-[0.3em] uppercase", coreStackColorClass(config.labelColor, "text-[#7fd4fa]"))}>
              <span className="size-2 rounded-full bg-accent" />
              {config.label || "Core stack"}
            </p>
            <h4 className="font-display mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[clamp(2rem,4.5vw,3.4rem)] leading-[0.9] tracking-[0.01em] uppercase">
              {config.headingSegments.map((seg, i) => (
                <span key={i} className={seg.color === "red" ? "text-accent-2" : "text-white"}>
                  {seg.text}
                </span>
              ))}
            </h4>
            <p className={cn("mt-3 max-w-xl text-sm leading-relaxed", coreStackColorClass(config.descriptionColor, "text-muted"))}>
              {config.description}
            </p>
            <div className="mt-5 grid max-w-md grid-cols-3 gap-2.5">
              {config.stats.filter((s) => s.enabled).map((s) => (
                <div key={s.id} className="rounded-xl bg-white/[0.03] p-3 ring-1 ring-white/[0.06]">
                  <p className={cn("font-display text-2xl leading-none", s.valueColor === "red" ? "text-accent-2" : "text-white")}>{s.value}</p>
                  <p className={cn("mt-1 text-[0.65rem] font-bold tracking-[0.14em] uppercase", coreStackColorClass(s.labelColor, "text-subtle"))}>{s.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {config.projects.filter((p) => p.enabled).map((p) => (
                <span key={p.id} className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] px-3 py-1 text-xs text-white/80 ring-1 ring-white/10">
                  <span className={cn("size-1.5 rounded-full", p.status === "Live on Google Play" ? "bg-emerald-400" : "bg-amber-300")} />
                  {p.title}
                </span>
              ))}
            </div>
          </div>
        </Card>

        {/* Visibility & Label */}
        <Card className="space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionTitle>Section Visibility &amp; Label</SectionTitle>
            <Button
              type="button"
              variant={config.enabled ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setConfig((c) => ({ ...c, enabled: !c.enabled }))}
            >
              {config.enabled ? <Eye className="size-4 text-emerald-400" /> : <EyeOff className="size-4 text-white/50" />}
              {config.enabled ? "Enabled" : "Disabled"}
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/75">Section Label</label>
              <input
                type="text"
                value={config.label}
                onChange={(e) => setConfig((c) => ({ ...c, label: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/75">Label Color</label>
              <ColorPicker value={config.labelColor} onChange={(labelColor) => setConfig((c) => ({ ...c, labelColor }))} includeMuted />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-white/75">Description</label>
            <textarea
              rows={2}
              value={config.description}
              onChange={(e) => setConfig((c) => ({ ...c, description: e.target.value }))}
              className={inputClass}
            />
            <div className="mt-2">
              <ColorPicker value={config.descriptionColor} onChange={(descriptionColor) => setConfig((c) => ({ ...c, descriptionColor }))} includeMuted />
            </div>
          </div>
        </Card>

        {/* Heading Segments */}
        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <SectionTitle>Heading Segments &amp; Colors</SectionTitle>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setConfig((c) => ({ ...c, headingSegments: [...c.headingSegments, { text: "NEW", color: "red" }] }))}
            >
              <Plus className="size-3.5" /> Add segment
            </Button>
          </div>
          <div className="space-y-2.5">
            {config.headingSegments.map((seg, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl bg-black/35 p-2.5 ring-1 ring-white/[0.06]">
                <input
                  type="text"
                  value={seg.text}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      headingSegments: c.headingSegments.map((s, idx) => (idx === i ? { ...s, text: e.target.value } : s)),
                    }))
                  }
                  className={cn(inputClass, "min-w-[160px] flex-1")}
                />
                <ColorPicker
                  value={seg.color}
                  onChange={(color) =>
                    setConfig((c) => ({
                      ...c,
                      headingSegments: c.headingSegments.map((s, idx) => (idx === i ? { ...s, color: color as CoreStackHeadingColor } : s)),
                    }))
                  }
                />
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfig((c) => ({ ...c, headingSegments: moveItem(c.headingSegments, i, -1) }))} disabled={i === 0}>
                  <ArrowUp className="size-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfig((c) => ({ ...c, headingSegments: moveItem(c.headingSegments, i, 1) }))} disabled={i === config.headingSegments.length - 1}>
                  <ArrowDown className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={config.headingSegments.length <= 1}
                  onClick={() => setConfig((c) => ({ ...c, headingSegments: c.headingSegments.filter((_, idx) => idx !== i) }))}
                >
                  <Trash2 className="size-3.5 text-red-400" />
                </Button>
              </div>
            ))}
          </div>
        </Card>

        {/* Core Technologies */}
        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <SectionTitle>Core Technologies &amp; Logos</SectionTitle>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                setConfig((c) => ({
                  ...c,
                  technologies: [...c.technologies, { id: `t${Date.now()}`, name: "New Tech", icon: "Flutter" }],
                }))
              }
            >
              <Plus className="size-3.5" /> Add technology
            </Button>
          </div>
          <div className="space-y-2.5">
            {config.technologies.map((tech, i) => (
              <div key={tech.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-black/35 p-2.5 ring-1 ring-white/[0.06]">
                <span className="flex size-9 items-center justify-center rounded-lg bg-white/[0.05]">
                  <TechIcon name={tech.icon || tech.name} size={20} />
                </span>
                <input
                  type="text"
                  value={tech.name}
                  placeholder="Technology name"
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      technologies: c.technologies.map((t, idx) => (idx === i ? { ...t, name: e.target.value } : t)),
                    }))
                  }
                  className={cn(inputClass, "min-w-[140px] flex-1")}
                />
                <input
                  type="text"
                  value={tech.icon}
                  placeholder="Icon key (e.g. Flutter, Dart)"
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      technologies: c.technologies.map((t, idx) => (idx === i ? { ...t, icon: e.target.value } : t)),
                    }))
                  }
                  className={cn(inputClass, "min-w-[140px] flex-1")}
                />
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfig((c) => ({ ...c, technologies: moveItem(c.technologies, i, -1) }))} disabled={i === 0}>
                  <ArrowUp className="size-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfig((c) => ({ ...c, technologies: moveItem(c.technologies, i, 1) }))} disabled={i === config.technologies.length - 1}>
                  <ArrowDown className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={config.technologies.length <= 1}
                  onClick={() => setConfig((c) => ({ ...c, technologies: c.technologies.filter((_, idx) => idx !== i) }))}
                >
                  <Trash2 className="size-3.5 text-red-400" />
                </Button>
              </div>
            ))}
          </div>
        </Card>

        {/* Orbital Icons */}
        <Card className="grid gap-6 p-5 md:grid-cols-2">
          <div className="space-y-3">
            <SectionTitle>Inner Orbit Icons</SectionTitle>
            <div className="flex gap-2">
              <input
                type="text"
                value={newInner}
                onChange={(e) => setNewInner(e.target.value)}
                placeholder="Add icon (e.g. Riverpod)"
                className={inputClass}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  if (!newInner.trim()) return;
                  setConfig((c) => ({ ...c, innerOrbit: [...c.innerOrbit, newInner.trim()] }));
                  setNewInner("");
                }}
              >
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {config.innerOrbit.map((name, i) => (
                <span key={`${name}-${i}`} className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-3 py-1.5 text-xs text-white ring-1 ring-white/10">
                  <TechIcon name={name} size={14} />
                  {name}
                  <button
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, innerOrbit: c.innerOrbit.filter((_, idx) => idx !== i) }))}
                    className="text-white/50 hover:text-red-400"
                    aria-label={`Remove ${name}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <SectionTitle>Outer Orbit Icons</SectionTitle>
            <div className="flex gap-2">
              <input
                type="text"
                value={newOuter}
                onChange={(e) => setNewOuter(e.target.value)}
                placeholder="Add icon (e.g. Firebase)"
                className={inputClass}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  if (!newOuter.trim()) return;
                  setConfig((c) => ({ ...c, outerOrbit: [...c.outerOrbit, newOuter.trim()] }));
                  setNewOuter("");
                }}
              >
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {config.outerOrbit.map((name, i) => (
                <span key={`${name}-${i}`} className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-3 py-1.5 text-xs text-white ring-1 ring-white/10">
                  <TechIcon name={name} size={14} />
                  {name}
                  <button
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, outerOrbit: c.outerOrbit.filter((_, idx) => idx !== i) }))}
                    className="text-white/50 hover:text-red-400"
                    aria-label={`Remove ${name}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </Card>

        {/* Statistics Cards */}
        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <SectionTitle>Statistics Cards</SectionTitle>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                setConfig((c) => ({
                  ...c,
                  stats: [...c.stats, { id: `s${Date.now()}`, value: "0", label: "New Stat", valueColor: "white", labelColor: "muted", enabled: true }],
                }))
              }
            >
              <Plus className="size-3.5" /> Add stat
            </Button>
          </div>
          <div className="space-y-3">
            {config.stats.map((st, i) => (
              <div key={st.id} className="space-y-2 rounded-xl bg-black/35 p-3 ring-1 ring-white/[0.06]">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={st.value}
                    placeholder="Value"
                    onChange={(e) => setConfig((c) => ({ ...c, stats: c.stats.map((s, idx) => (idx === i ? { ...s, value: e.target.value } : s)) }))}
                    className={cn(inputClass, "w-24")}
                  />
                  <input
                    type="text"
                    value={st.label}
                    placeholder="Label"
                    onChange={(e) => setConfig((c) => ({ ...c, stats: c.stats.map((s, idx) => (idx === i ? { ...s, label: e.target.value } : s)) }))}
                    className={cn(inputClass, "min-w-[160px] flex-1")}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfig((c) => ({ ...c, stats: c.stats.map((s, idx) => (idx === i ? { ...s, enabled: !s.enabled } : s)) }))}
                  >
                    {st.enabled ? <Eye className="size-3.5 text-emerald-400" /> : <EyeOff className="size-3.5 text-white/40" />}
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setConfig((c) => ({ ...c, stats: moveItem(c.stats, i, -1) }))} disabled={i === 0}>
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setConfig((c) => ({ ...c, stats: moveItem(c.stats, i, 1) }))} disabled={i === config.stats.length - 1}>
                    <ArrowDown className="size-3.5" />
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setConfig((c) => ({ ...c, stats: c.stats.filter((_, idx) => idx !== i) }))}>
                    <Trash2 className="size-3.5 text-red-400" />
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-white/60">
                  <div className="flex items-center gap-2">
                    <span>Value:</span>
                    <ColorPicker
                      value={st.valueColor}
                      onChange={(val) =>
                        setConfig((c) => ({
                          ...c,
                          stats: c.stats.map((s, idx) => (idx === i ? { ...s, valueColor: val as CoreStackHeadingColor } : s)),
                        }))
                      }
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span>Label:</span>
                    <ColorPicker
                      value={st.labelColor}
                      includeMuted
                      onChange={(val) =>
                        setConfig((c) => ({
                          ...c,
                          stats: c.stats.map((s, idx) => (idx === i ? { ...s, labelColor: val } : s)),
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Associated Projects */}
        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <SectionTitle>Associated Projects</SectionTitle>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                setConfig((c) => ({
                  ...c,
                  projects: [...c.projects, { id: `p${Date.now()}`, title: "New Project", status: "Live on Google Play", enabled: true }],
                }))
              }
            >
              <Plus className="size-3.5" /> Add project
            </Button>
          </div>
          <div className="space-y-2.5">
            {config.projects.map((p, i) => (
              <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-black/35 p-2.5 ring-1 ring-white/[0.06]">
                <input
                  type="text"
                  value={p.title}
                  placeholder="Project name"
                  onChange={(e) => setConfig((c) => ({ ...c, projects: c.projects.map((pr, idx) => (idx === i ? { ...pr, title: e.target.value } : pr)) }))}
                  className={cn(inputClass, "min-w-[160px] flex-1")}
                />
                <input
                  type="text"
                  value={p.status}
                  placeholder="Status"
                  onChange={(e) => setConfig((c) => ({ ...c, projects: c.projects.map((pr, idx) => (idx === i ? { ...pr, status: e.target.value } : pr)) }))}
                  className={cn(inputClass, "min-w-[160px] flex-1")}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfig((c) => ({ ...c, projects: c.projects.map((pr, idx) => (idx === i ? { ...pr, enabled: !pr.enabled } : pr)) }))}
                >
                  {p.enabled ? <Eye className="size-3.5 text-emerald-400" /> : <EyeOff className="size-3.5 text-white/40" />}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfig((c) => ({ ...c, projects: moveItem(c.projects, i, -1) }))} disabled={i === 0}>
                  <ArrowUp className="size-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfig((c) => ({ ...c, projects: moveItem(c.projects, i, 1) }))} disabled={i === config.projects.length - 1}>
                  <ArrowDown className="size-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfig((c) => ({ ...c, projects: c.projects.filter((_, idx) => idx !== i) }))}>
                  <Trash2 className="size-3.5 text-red-400" />
                </Button>
              </div>
            ))}
          </div>
        </Card>

        {/* Save / Reset Bar */}
        <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-end gap-3 rounded-2xl bg-[#0b0b0d]/90 p-3.5 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl">
          <Button type="button" variant="ghost" onClick={reset} disabled={saving}>
            <RotateCcw className="size-4" /> Reset to Saved Values
          </Button>
          <Button type="button" onClick={save} disabled={saving}>
            <Save className="size-4" /> {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    </>
  );
}
