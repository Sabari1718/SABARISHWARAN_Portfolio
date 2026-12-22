"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Copy, DatabaseZap, GripVertical, Pencil, Plus, Save, Search, Trash2, Undo2 } from "lucide-react";
import { getModule, type ModuleDef } from "@/lib/admin/modules";
import { api, ApiError } from "./api";
import { useAdmin, useResource } from "./AdminProvider";
import type { Values } from "./fields";
import { ModuleFields, serverFieldErrors, slugify, useModuleForm, useUnsavedWarning, type ModuleFormState } from "./form";
import { MediaThumb, type MediaPreview } from "./media";
import { Button, Card, EmptyState, ErrorBlock, inputClass, LoadingBlock, Modal, Switch } from "./ui";
import { cn } from "@/lib/utils";

/*
 * Generic editors for every CMS module (src/lib/admin/modules.ts):
 *   SingletonEditor   — one row (Hero, SEO, …): edit, Cancel, Save draft
 *   CollectionManager — many rows (experience, skills, …): search / filter / sort, drag or arrow reordering,
 *                       on/off switch, add / edit (modal), duplicate, delete (confirmed)
 * Every write goes to the admin API; the screen changes only after the server has saved (or rolls back).
 */

export function requireDef(key: string): ModuleDef {
  const def = getModule(key);
  if (!def) throw new Error(`Unknown CMS module “${key}”.`);
  return def;
}

const base = (def: ModuleDef) => `/api/admin/content/${def.key}`;
export const idOf = (def: ModuleDef, row: Values) => String(row[def.idField ?? "id"] ?? "");
const itemUrl = (def: ModuleDef, id: string) => `${base(def)}/${encodeURIComponent(id)}`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const formatMonth = (v: string) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? `${MONTHS[Number(v.slice(5)) - 1]} ${v.slice(0, 4)}` : v);

export const labelOf = (def: ModuleDef, row: Values) => {
  const v = row[def.primary];
  const s = typeof v === "string" ? v : v == null ? "" : String(v);
  if (def.key === "projectMedia") return def.fields.find((f) => f.name === "role")?.options?.find((o) => o.value === s)?.label ?? s;
  return s;
};

function secondaryText(def: ModuleDef, row: Values): string {
  return (def.secondary ?? [])
    .map((name) => {
      const f = def.fields.find((x) => x.name === name);
      const v = row[name];
      if (Array.isArray(v)) return v.join(", ");
      if (typeof v !== "string" || !v) return "";
      if (f?.type === "month") return formatMonth(v);
      if (f?.type === "select") return f.options?.find((o) => o.value === v)?.label ?? v;
      return v.length > 120 ? `${v.slice(0, 117)}…` : v;
    })
    .filter(Boolean)
    .join(" · ");
}

const toggleWords = (def: ModuleDef) => (def.toggleLabel === "Published" ? (["Published", "Unpublished"] as const) : (["Shown", "Hidden"] as const));

/* ---------------------------------------------------------------- shared pieces */

export function ImportNotice() {
  return (
    <Card className="mb-6 flex flex-col items-start gap-4 p-5 ring-amber-500/30 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3">
        <DatabaseZap className="mt-0.5 size-5 shrink-0 text-amber-300" aria-hidden="true" />
        <div>
          <p className="font-bold text-white">No content in the database yet</p>
          <p className="mt-1 text-sm text-muted">Import your current portfolio from the Dashboard first — every text, image and link moves into the CMS unchanged.</p>
        </div>
      </div>
      <Link href="/admin" className="inline-flex h-9 shrink-0 items-center rounded-xl bg-accent px-4 text-[0.85rem] font-semibold text-white hover:bg-[#ff1f3a]">
        Go to the Dashboard
      </Link>
    </Card>
  );
}

export function SaveBar({ dirty, saving, onCancel, formId, saveLabel = "Save draft" }: { dirty: boolean; saving: boolean; onCancel: () => void; formId: string; saveLabel?: string }) {
  return (
    <div className="sticky bottom-3 z-20 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0d0b0d]/90 px-4 py-3 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/10 backdrop-blur-xl">
      <p className={cn("flex items-center gap-2 text-[0.82rem] font-semibold", dirty ? "text-amber-300" : "text-white/50")} aria-live="polite">
        <span aria-hidden="true" className={cn("size-2 rounded-full", dirty ? "animate-pulse bg-amber-300" : "bg-emerald-400/70")} />
        {saving ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved"}
      </p>
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" icon={<Undo2 className="size-4" />} disabled={!dirty || saving} onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" size="sm" type="submit" form={formId} icon={<Save className="size-4" />} loading={saving} disabled={!dirty}>
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}

function IconButton({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "flex size-8 items-center justify-center rounded-lg text-white/50 transition disabled:pointer-events-none disabled:opacity-25",
        danger ? "hover:bg-red-500/15 hover:text-red-300" : "hover:bg-white/10 hover:text-white",
      )}
    >
      {children}
    </button>
  );
}

/* ---------------------------------------------------------------- singleton */

type SingletonProps = {
  title?: string;
  description?: ReactNode;
  hide?: string[];
  /** fields without the glass card (when the page provides its own) */
  bare?: boolean;
  /** shown under the fields with the form's live values (e.g. a share preview) */
  extra?: (form: ModuleFormState) => ReactNode;
};

export function SingletonEditor({ moduleKey, ...props }: { moduleKey: string } & SingletonProps) {
  const def = requireDef(moduleKey);
  const { data, error, reload } = useResource<{ item: Values | null }>(base(def));
  if (!data) return error ? <ErrorBlock message={error} onRetry={reload} /> : <LoadingBlock />;
  if (!data.item) return <ImportNotice />;
  // a fresh form whenever the stored row changes underneath (after "Load latest")
  return <SingletonForm key={String(data.item.updatedAt)} def={def} row={data.item} onReload={reload} {...props} />;
}

/**
 * The form of one row with Cancel / Save draft. Singletons are saved with PUT; with `itemId` it edits one item of a
 * collection on a page of its own (PATCH), e.g. a project. `onSaved` receives the stored row.
 */
export function SingletonForm({
  def,
  row,
  itemId,
  title,
  description,
  hide,
  bare = false,
  extra,
  onReload,
  onSaved,
}: { def: ModuleDef; row: Values; itemId?: string; onReload: () => void; onSaved?: (row: Values) => void } & SingletonProps) {
  const { toast, fail, refreshStatus } = useAdmin();
  const form = useModuleForm(def, row);
  const [updatedAt, setUpdatedAt] = useState(String(row.updatedAt ?? ""));
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const formId = useId();
  useUnsavedWarning(form.dirty);

  const save = async () => {
    if (saving || !form.dirty) return;
    if (!form.check()) {
      toast({ tone: "error", title: "Check the highlighted fields", message: "Nothing was saved." });
      return;
    }
    setSaving(true);
    try {
      const body = { data: form.changes, updatedAt };
      const { item } = itemId ? await api<{ item: Values }>("PATCH", itemUrl(def, itemId), body) : await api<{ item: Values }>("PUT", base(def), body);
      const saved = { ...form.values, ...item, _media: form.previews };
      form.load(saved);
      setUpdatedAt(String(item.updatedAt ?? ""));
      setConflict(false);
      toast({ tone: "success", title: `${itemId ? `“${labelOf(def, saved)}”` : (title ?? def.title)} saved`, message: "Saved as a draft — publish when you want it live." });
      refreshStatus();
      onSaved?.(saved);
    } catch (e) {
      const fields = serverFieldErrors(e);
      if (fields) form.setErrors(fields);
      if (e instanceof ApiError && e.status === 409 && !fields) setConflict(true);
      fail("Couldn’t save — nothing was changed", e);
    } finally {
      setSaving(false);
    }
  };

  // Ctrl/⌘ + S saves
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div>
      {conflict ? (
        <Card className="mb-4 flex flex-col items-start gap-3 p-4 ring-amber-500/40 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-amber-200">This was changed in another tab or session. Load the latest version, then make your change again.</p>
          <Button size="sm" onClick={onReload}>
            Load latest
          </Button>
        </Card>
      ) : null}
      <form
        id={formId}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <fieldset disabled={saving} className="min-w-0">
          {bare ? (
            <ModuleFields def={def} form={form} hide={hide} />
          ) : (
            <Card className="p-5 sm:p-6">
              {title || description ? (
                <div className="mb-5">
                  {title ? <h2 className="text-[1.02rem] font-bold text-white">{title}</h2> : null}
                  {description ? <p className="mt-1 text-[0.85rem] text-muted">{description}</p> : null}
                </div>
              ) : null}
              <ModuleFields def={def} form={form} hide={hide} />
            </Card>
          )}
        </fieldset>
      </form>
      {extra ? <div className="mt-5">{extra(form)}</div> : null}
      <SaveBar dirty={form.dirty} saving={saving} onCancel={form.reset} formId={formId} />
    </div>
  );
}

/* ---------------------------------------------------------------- one item (modal) */

export function ItemEditor({
  def,
  row,
  parentId = null,
  presets,
  hide,
  title,
  onSaved,
  onClosed,
}: {
  def: ModuleDef;
  /** null = a new item */
  row: Values | null;
  parentId?: string | null;
  /** starting values of a new item */
  presets?: Values;
  hide?: string[];
  title?: string;
  onSaved: (item: Values) => void;
  /** after the closing animation */
  onClosed: () => void;
}) {
  const { toast, fail, confirm, refreshStatus } = useAdmin();
  const creating = row === null;
  const form = useModuleForm(def, creating ? (presets ?? null) : row);
  const [open, setOpen] = useState(true);
  const [saving, setSaving] = useState(false);
  // a new item's key / URL slug follows its name until you edit the slug yourself
  const slugField = def.fields.find((f) => f.type === "slug" && f.name !== def.primary && !(hide ?? []).includes(f.name));
  const [slugTouched, setSlugTouched] = useState(!creating);
  const formId = useId();
  useUnsavedWarning(form.dirty && open);

  const onFieldChange = (name: string, v: unknown) => {
    form.setField(name, v);
    if (!slugField) return;
    if (name === slugField.name) setSlugTouched(true);
    else if (name === def.primary && !slugTouched && typeof v === "string") form.setField(slugField.name, slugify(v));
  };

  const close = async () => {
    if (saving) return;
    if (form.dirty && !(await confirm({ title: "Discard your changes?", message: "What you changed in this form hasn’t been saved.", confirmLabel: "Discard changes", tone: "danger" }))) return;
    setOpen(false);
  };

  const save = async () => {
    if (saving) return;
    if (!creating && !form.dirty) {
      setOpen(false);
      return;
    }
    if (!form.check()) {
      toast({ tone: "error", title: "Check the highlighted fields", message: "Nothing was saved." });
      return;
    }
    setSaving(true);
    try {
      const { item } = creating
        ? await api<{ item: Values }>("POST", base(def), { data: form.values, ...(parentId ? { parentId } : {}) })
        : await api<{ item: Values }>("PATCH", itemUrl(def, idOf(def, row)), { data: form.changes, updatedAt: row.updatedAt });
      const saved = { ...(row ?? {}), ...form.values, ...item, _media: form.previews };
      onSaved(saved);
      toast({ tone: "success", title: creating ? `Added “${labelOf(def, saved)}”` : `Saved “${labelOf(def, saved)}”`, message: "Saved as a draft — publish when you want it live." });
      refreshStatus();
      setOpen(false);
    } catch (e) {
      const fields = serverFieldErrors(e);
      if (fields) form.setErrors(fields);
      fail(creating ? "Couldn’t add it — nothing was saved" : "Couldn’t save — nothing was changed", e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      onExitComplete={onClosed}
      title={title ?? (creating ? `Add ${def.singular}` : `Edit ${def.singular}`)}
      description={creating ? undefined : labelOf(def, row) || undefined}
      size={def.fields.length > 8 ? "lg" : "md"}
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={saving} icon={creating ? <Plus className="size-4" /> : <Save className="size-4" />}>
            {creating ? `Add ${def.singular}` : "Save draft"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <fieldset disabled={saving} className="min-w-0">
          <ModuleFields def={def} form={form} hide={hide} disabledFixed={!creating} onFieldChange={onFieldChange} />
        </fieldset>
      </form>
    </Modal>
  );
}

/* ---------------------------------------------------------------- collection */

export type CollectionChange = { type: "create" | "update" | "delete" | "reorder" | "duplicate"; row?: Values };

export function CollectionManager({
  moduleKey,
  parentId = null,
  presets,
  filterRows,
  hideFields,
  title,
  description,
  thumbField,
  renderMeta,
  selectedId,
  onSelect,
  onChanged,
  emptyText,
  addLabel,
  needsParentText,
  listUrl,
  thumbOf,
  thumbClassName,
  editHref,
  addHref,
  createHide,
  onCreated,
  renderToolbar,
}: {
  moduleKey: string;
  /** a richer list endpoint returning { items } (e.g. projects with their preview image) */
  listUrl?: string;
  /** thumbnail from the row itself (instead of a media field) */
  thumbOf?: (row: Values) => Pick<MediaPreview, "kind" | "url" | "fileName"> | null;
  thumbClassName?: string;
  /** edit on a page of its own instead of in a dialog */
  editHref?: (row: Values) => string;
  /** "Add" opens this page instead of a dialog */
  addHref?: string;
  /** fields left out of the “add” dialog (they keep their defaults) */
  createHide?: string[];
  /** after an item was added (e.g. to open its page) */
  onCreated?: (row: Values) => void;
  /** extra controls under the header, with access to the list */
  renderToolbar?: (list: { rows: Values[]; addRow: (row: Values) => void; reload: () => Promise<void> }) => ReactNode;
  /** child collections: the parent row */
  parentId?: string | null;
  presets?: Values;
  /** show only some rows (e.g. one section's categories) */
  filterRows?: (row: Values) => boolean;
  hideFields?: string[];
  title?: string;
  description?: ReactNode;
  /** media field shown as the row's thumbnail */
  thumbField?: string;
  renderMeta?: (row: Values) => ReactNode;
  /** master–detail: the highlighted row, and what a click on a row does */
  selectedId?: string | null;
  onSelect?: (row: Values) => void;
  onChanged?: (change: CollectionChange) => void;
  emptyText?: string;
  addLabel?: string;
  needsParentText?: string;
}) {
  const def = requireDef(moduleKey);
  const { toast, fail, confirm, refreshStatus, status } = useAdmin();
  const url = def.parent && !parentId ? null : (listUrl ?? `${base(def)}${parentId ? `?parent=${encodeURIComponent(parentId)}` : ""}`);
  const { data, setData, error, reload } = useResource<{ items: Values[] }>(url);
  const router = useRouter();
  const rows = data?.items ?? [];
  const setRows = (update: (rows: Values[]) => Values[]) => setData((d) => ({ items: update(d?.items ?? []) }));

  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "on" | "off">("all");
  const [sort, setSort] = useState<"manual" | "az" | "recent">("manual");
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [reordering, setReordering] = useState(false);
  const [drag, setDrag] = useState<{ id: string; over: string | null } | null>(null);
  const [editor, setEditor] = useState<{ key: number; row: Values | null } | null>(null);
  const editorSeq = useRef(0);

  const [onWord, offWord] = toggleWords(def);
  const scoped = filterRows ? rows.filter(filterRows) : rows;
  const search = q.trim().toLowerCase();
  let visible = scoped;
  if (search) visible = visible.filter((r) => `${labelOf(def, r)} ${secondaryText(def, r)}`.toLowerCase().includes(search));
  if (def.toggle && filter !== "all") visible = visible.filter((r) => Boolean(r[def.toggle as string]) === (filter === "on"));
  if (sort === "az") visible = [...visible].sort((a, b) => labelOf(def, a).localeCompare(labelOf(def, b)));
  if (sort === "recent") visible = [...visible].sort((a, b) => String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? "")));
  const canReorder = Boolean(def.orderable) && sort === "manual" && !search && filter === "all" && !reordering;

  const setBusyFor = (id: string, on: boolean) =>
    setBusy((b) => {
      const next = { ...b };
      if (on) next[id] = true;
      else delete next[id];
      return next;
    });

  const openEditor = (row: Values | null) => setEditor({ key: ++editorSeq.current, row });

  /* reorder: the new order of the shown rows, merged back into the full list */
  const persistOrder = async (newScoped: Values[]) => {
    if (reordering) return;
    const before = rows;
    const ids = new Set(newScoped.map((r) => idOf(def, r)));
    let k = 0;
    const full = rows.map((r) => (ids.has(idOf(def, r)) ? newScoped[k++] : r));
    setRows(() => full);
    setReordering(true);
    try {
      await api("POST", `${base(def)}/reorder`, { ids: full.map((r) => idOf(def, r)), ...(parentId ? { parentId } : {}) });
      toast({ tone: "success", title: "New order saved", message: "Saved as a draft." });
      refreshStatus();
      onChanged?.({ type: "reorder" });
      // the saved rows have a new updatedAt: fetch them, or the next switch/edit of a moved row is refused as a conflict
      void reload();
    } catch (e) {
      setRows(() => before);
      fail("Couldn’t save the new order — it was put back", e);
      void reload();
    } finally {
      setReordering(false);
    }
  };
  const move = (id: string, delta: -1 | 1) => {
    const i = scoped.findIndex((r) => idOf(def, r) === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= scoped.length) return;
    const next = [...scoped];
    [next[i], next[j]] = [next[j], next[i]];
    void persistOrder(next);
  };
  const dropOn = (targetId: string) => {
    if (!drag || drag.id === targetId) return;
    const from = scoped.findIndex((r) => idOf(def, r) === drag.id);
    const to = scoped.findIndex((r) => idOf(def, r) === targetId);
    if (from < 0 || to < 0) return;
    const next = [...scoped];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    void persistOrder(next);
  };

  const toggle = async (row: Values) => {
    const field = def.toggle as string;
    const id = idOf(def, row);
    if (busy[id]) return;
    const next = !row[field];
    setBusyFor(id, true);
    setRows((rs) => rs.map((r) => (idOf(def, r) === id ? { ...r, [field]: next } : r)));
    try {
      const { item } = await api<{ item: Values }>("PATCH", itemUrl(def, id), { data: { [field]: next }, updatedAt: row.updatedAt });
      setRows((rs) => rs.map((r) => (idOf(def, r) === id ? { ...r, ...item } : r)));
      toast({ tone: "success", title: `${next ? onWord : offWord}: “${labelOf(def, row)}”`, message: "Saved as a draft." });
      refreshStatus();
      onChanged?.({ type: "update", row: { ...row, ...item } });
    } catch (e) {
      setRows((rs) => rs.map((r) => (idOf(def, r) === id ? { ...r, [field]: !next } : r)));
      fail("Couldn’t change it — nothing was saved", e);
    } finally {
      setBusyFor(id, false);
    }
  };

  const remove = async (row: Values) => {
    const id = idOf(def, row);
    const ok = await confirm({
      title: `Delete this ${def.singular}?`,
      message: (
        <>
          “{labelOf(def, row) || "Untitled"}” will be deleted from the draft{def.key === "skillCategories" ? ", together with its skills" : ""}. The live site changes only when you publish.
        </>
      ),
      confirmLabel: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    setBusyFor(id, true);
    try {
      await api("DELETE", itemUrl(def, id));
      setRows((rs) => rs.filter((r) => idOf(def, r) !== id));
      toast({ tone: "success", title: `Deleted “${labelOf(def, row)}”`, message: "Publish to remove it from the live site." });
      refreshStatus();
      onChanged?.({ type: "delete", row });
    } catch (e) {
      fail("Couldn’t delete — nothing was changed", e);
    } finally {
      setBusyFor(id, false);
    }
  };

  const duplicate = async (row: Values) => {
    const id = idOf(def, row);
    setBusyFor(id, true);
    try {
      const { item } = await api<{ item: Values }>("POST", `${itemUrl(def, id)}/duplicate`);
      // the copy points at the same files and technologies, so the original's preview and counts apply
      setRows((rs) => [...rs, { ...row, ...item, _media: row._media }]);
      toast({ tone: "success", title: `Duplicated “${labelOf(def, row)}”`, message: def.toggle ? `The copy stays ${offWord.toLowerCase()} until you switch it on.` : undefined });
      refreshStatus();
      onChanged?.({ type: "duplicate", row: item });
    } catch (e) {
      fail("Couldn’t duplicate — nothing was changed", e);
    } finally {
      setBusyFor(id, false);
    }
  };

  const header = (
    <div className="flex flex-col gap-3 border-b border-white/[0.06] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="min-w-0">
        <h2 className="text-[1.02rem] font-bold text-white">{title ?? def.title}</h2>
        {description !== null ? <p className="mt-0.5 text-[0.82rem] text-muted">{description ?? def.description}</p> : null}
      </div>
      {def.creatable && url ? (
        <Button variant="primary" size="sm" icon={<Plus className="size-4" />} onClick={() => (addHref ? router.push(addHref) : openEditor(null))}>
          {addLabel ?? `Add ${def.singular}`}
        </Button>
      ) : null}
    </div>
  );
  const toolbar =
    renderToolbar && url && data ? (
      <div className="border-b border-white/[0.06] px-4 py-4 sm:px-5">{renderToolbar({ rows, addRow: (row) => setRows((rs) => [...rs, row]), reload })}</div>
    ) : null;
  const openRow = (row: Values) => {
    if (onSelect) onSelect(row);
    else if (editHref) router.push(editHref(row));
    else openEditor(row);
  };

  let body: ReactNode;
  if (!url) {
    body = <p className="px-5 py-10 text-center text-sm text-muted">{needsParentText ?? "Choose an item on the left first."}</p>;
  } else if (!data) {
    body = error ? (
      <div className="p-4">
        <ErrorBlock message={error} onRetry={reload} />
      </div>
    ) : (
      <LoadingBlock />
    );
  } else if (!scoped.length) {
    body = (
      <div className="p-4">
        <EmptyState
          title={emptyText ?? `No ${def.singular}s yet`}
          action={
            def.creatable ? (
              <Button variant="primary" size="sm" icon={<Plus className="size-4" />} onClick={() => (addHref ? router.push(addHref) : openEditor(null))}>
                {addLabel ?? `Add ${def.singular}`}
              </Button>
            ) : undefined
          }
        />
      </div>
    );
  } else {
    body = (
      <>
        {scoped.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] px-4 py-3 sm:px-5">
            <div className="relative min-w-40 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/35" aria-hidden="true" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label={`Search ${def.title}`} className={cn(inputClass, "h-9 py-1.5 pl-9 text-[0.85rem]")} />
            </div>
            {def.toggle ? (
              <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Filter" className={cn(inputClass, "h-9 w-auto py-1 text-[0.82rem]")}>
                <option value="all" className="bg-[#111]">
                  All
                </option>
                <option value="on" className="bg-[#111]">
                  {onWord}
                </option>
                <option value="off" className="bg-[#111]">
                  {offWord}
                </option>
              </select>
            ) : null}
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort" className={cn(inputClass, "h-9 w-auto py-1 text-[0.82rem]")}>
              {def.orderable ? (
                <option value="manual" className="bg-[#111]">
                  Site order
                </option>
              ) : null}
              <option value="az" className="bg-[#111]">
                A–Z
              </option>
              <option value="recent" className="bg-[#111]">
                Recently edited
              </option>
            </select>
            <span className="text-[0.75rem] text-white/40 tabular-nums">
              {visible.length === scoped.length ? `${scoped.length}` : `${visible.length} of ${scoped.length}`}
            </span>
          </div>
        ) : null}
        {def.orderable && !canReorder && !reordering && scoped.length > 1 ? <p className="px-5 pt-3 text-[0.74rem] text-white/40">Clear the search, filter and sort (“Site order”) to change the order.</p> : null}
        {!visible.length ? (
          <p className="px-5 py-8 text-center text-sm text-muted">Nothing matches.</p>
        ) : (
          <ul className="space-y-1.5 p-3 sm:p-4">
            {visible.map((row, index) => {
              const id = idOf(def, row);
              const secondary = secondaryText(def, row);
              const selected = selectedId !== undefined && selectedId === id;
              const thumb = thumbOf ? thumbOf(row) : thumbField ? ((row._media as Record<string, MediaPreview | null> | undefined)?.[thumbField] ?? null) : undefined;
              return (
                <li
                  key={id}
                  draggable={canReorder}
                  onDragStart={(e) => {
                    setDrag({ id, over: null });
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", id);
                  }}
                  onDragOver={(e) => {
                    if (!drag) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (drag.over !== id) setDrag({ ...drag, over: id });
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    dropOn(id);
                    setDrag(null);
                  }}
                  onDragEnd={() => setDrag(null)}
                  className={cn(
                    "group flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-2.5 py-2 ring-1 transition ring-inset sm:flex-nowrap",
                    selected ? "bg-accent/[0.1] ring-accent/40" : "bg-black/25 ring-white/[0.06] hover:ring-white/15",
                    drag?.id === id && "opacity-40",
                    drag && drag.over === id && drag.id !== id && "ring-2 ring-accent",
                  )}
                >
                  {def.orderable ? <GripVertical className={cn("size-4 shrink-0", canReorder ? "cursor-grab text-white/45" : "text-white/15")} aria-hidden="true" /> : null}
                  {thumb !== undefined ? <MediaThumb media={thumb} className={cn("shrink-0 rounded-lg", thumbClassName ?? "size-10")} fit={thumbClassName ? "cover" : "contain"} /> : null}
                  <button type="button" onClick={() => openRow(row)} className="min-w-0 flex-1 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" aria-current={selected || undefined}>
                    <span className="block truncate text-[0.9rem] font-semibold text-white">{labelOf(def, row) || <em className="text-white/40">Untitled</em>}</span>
                    {secondary ? <span className="block truncate text-[0.76rem] text-white/45">{secondary}</span> : null}
                  </button>
                  {renderMeta ? <div className="flex shrink-0 items-center gap-1.5">{renderMeta(row)}</div> : null}
                  <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:ml-0">
                    {def.toggle ? (
                      <span className="mr-2 flex items-center">
                        <Switch checked={Boolean(row[def.toggle])} onChange={() => void toggle(row)} label={`${def.toggleLabel ?? "Shown"}: ${labelOf(def, row)}`} disabled={busy[id]} />
                      </span>
                    ) : null}
                    {def.orderable ? (
                      <>
                        <IconButton label={`Move “${labelOf(def, row)}” up`} onClick={() => move(id, -1)} disabled={!canReorder || index === 0}>
                          <ArrowUp className="size-4" />
                        </IconButton>
                        <IconButton label={`Move “${labelOf(def, row)}” down`} onClick={() => move(id, 1)} disabled={!canReorder || index === visible.length - 1}>
                          <ArrowDown className="size-4" />
                        </IconButton>
                      </>
                    ) : null}
                    {editHref ? (
                      <Link href={editHref(row)} aria-label={`Edit “${labelOf(def, row)}”`} title={`Edit “${labelOf(def, row)}”`} className="flex size-8 items-center justify-center rounded-lg text-white/50 transition hover:bg-white/10 hover:text-white">
                        <Pencil className="size-4" />
                      </Link>
                    ) : (
                      <IconButton label={`Edit “${labelOf(def, row)}”`} onClick={() => openEditor(row)} disabled={busy[id]}>
                        <Pencil className="size-4" />
                      </IconButton>
                    )}
                    {def.duplicable ? (
                      <IconButton label={`Duplicate “${labelOf(def, row)}”`} onClick={() => void duplicate(row)} disabled={busy[id]}>
                        <Copy className="size-4" />
                      </IconButton>
                    ) : null}
                    {def.deletable ? (
                      <IconButton label={`Delete “${labelOf(def, row)}”`} onClick={() => void remove(row)} disabled={busy[id]} danger>
                        <Trash2 className="size-4" />
                      </IconButton>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </>
    );
  }

  return (
    <>
      {!parentId && status && !status.hasContent ? <ImportNotice /> : null}
      <Card className="overflow-hidden">
        {header}
        {toolbar}
        {body}
      </Card>
      {editor ? (
        <ItemEditor
          key={editor.key}
          def={def}
          row={editor.row}
          parentId={parentId}
          presets={presets}
          hide={editor.row ? hideFields : [...(hideFields ?? []), ...(createHide ?? [])]}
          onClosed={() => setEditor(null)}
          onSaved={(item) => {
            const id = idOf(def, item);
            setRows((rs) => (rs.some((r) => idOf(def, r) === id) ? rs.map((r) => (idOf(def, r) === id ? { ...r, ...item } : r)) : [...rs, item]));
            onChanged?.({ type: editor.row ? "update" : "create", row: item });
            if (!editor.row) onCreated?.(item);
          }}
        />
      ) : null}
    </>
  );
}
