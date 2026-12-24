"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { isEmail, isMonth, isSafeColor, isSafeUrl, isSlug, type FieldDef, type ModuleDef } from "@/lib/admin/modules";
import { ApiError } from "./api";
import { FieldControl, type Values } from "./fields";
import { HeadingEditor } from "./HeadingEditor";
import { JSON_FIELD_EDITORS } from "./json-editors";
import type { MediaPreview } from "./media";
import { isPlayListingUrl, PLAY_URL_MESSAGE } from "@/lib/content/project-config";
import { lastWord } from "@/lib/content/text";
import { cn } from "@/lib/utils";

/* Form state for one module item: values, dirty tracking, client-side checks (the server checks again). */

export const defaultFor = (f: FieldDef): unknown =>
  f.default !== undefined ? structuredClone(f.default) : f.type === "boolean" ? false : f.type === "number" ? (f.min ?? 0) : f.type === "list" || f.type === "tags" ? [] : f.type === "media" ? null : f.type === "select" ? (f.options?.[0]?.value ?? "") : "";

export function valuesFrom(def: ModuleDef, row: Values | null | undefined): Values {
  const out: Values = {};
  for (const f of def.fields) out[f.name] = row && row[f.name] !== undefined && row[f.name] !== null ? row[f.name] : f.type === "media" ? null : defaultFor(f);
  return out;
}

export function previewsFrom(row: Values | null | undefined): Record<string, MediaPreview | null> {
  return ((row?._media as Record<string, MediaPreview | null> | undefined) ?? {}) as Record<string, MediaPreview | null>;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function changedValues(def: ModuleDef, values: Values, initial: Values): Values {
  const out: Values = {};
  for (const f of def.fields) if (!same(values[f.name], initial[f.name])) out[f.name] = values[f.name];
  return out;
}

/** The same rules as the server (src/lib/server/content.ts), so most mistakes show before saving. */
export function validateClient(def: ModuleDef, values: Values): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of def.fields) {
    const v = values[f.name];
    const s = typeof v === "string" ? v.trim() : "";
    if (f.type === "json") continue; // checked by its own editor and on the server
    if (f.type === "boolean" || f.type === "list" || f.type === "tags") {
      if ((f.type === "list" || f.type === "tags") && Array.isArray(v) && v.filter((x) => String(x).trim()).length > (f.max ?? 50)) errors[f.name] = `At most ${f.max} entries.`;
      continue;
    }
    if (f.type === "media") {
      if (f.required && !v) errors[f.name] = `${f.label} is required.`;
      continue;
    }
    if (f.type === "number") {
      const n = Number(v);
      if (!Number.isFinite(n)) errors[f.name] = "Enter a number.";
      else if (f.min !== undefined && n < f.min) errors[f.name] = `At least ${f.min}.`;
      else if (f.maxValue !== undefined && n > f.maxValue) errors[f.name] = `At most ${f.maxValue}.`;
      continue;
    }
    if (f.required && !s && f.type !== "select") {
      errors[f.name] = `${f.label} is required.`;
      continue;
    }
    if (f.max && s.length > f.max) errors[f.name] = `At most ${f.max} characters (now ${s.length}).`;
    else if (s && f.type === "url" && !isSafeUrl(s)) errors[f.name] = "Enter a full https:// address, a site path such as /#projects, or mailto:.";
    else if (s && def.key === "projects" && f.name === "playStoreUrl" && !isPlayListingUrl(s)) errors[f.name] = PLAY_URL_MESSAGE;
    else if (s && f.type === "email" && !isEmail(s)) errors[f.name] = "Enter a valid email address.";
    else if (s && f.type === "color" && !isSafeColor(s)) errors[f.name] = "Use a colour such as #E50924 or rgba(229, 9, 36, 0.5).";
    else if (s && f.type === "month" && !isMonth(s)) errors[f.name] = "Choose a month.";
    else if (f.type === "slug" && !isSlug(s)) errors[f.name] = "Use lower-case letters, digits and single dashes.";
  }
  return errors;
}

export function useModuleForm(def: ModuleDef, row: Values | null) {
  const [initial, setInitial] = useState<Values>(() => valuesFrom(def, row));
  const [values, setValues] = useState<Values>(initial);
  const [previews, setPreviews] = useState<Record<string, MediaPreview | null>>(() => previewsFrom(row));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const load = useCallback(
    (r: Values | null) => {
      const v = valuesFrom(def, r);
      setInitial(v);
      setValues(v);
      setPreviews(previewsFrom(r));
      setErrors({});
    },
    [def],
  );

  const setField = useCallback((name: string, v: unknown) => {
    setValues((s) => ({ ...s, [name]: v }));
    setErrors((e) => {
      if (!e[name]) return e;
      const next = { ...e };
      delete next[name];
      return next;
    });
  }, []);

  const changes = useMemo(() => changedValues(def, values, initial), [def, values, initial]);
  const dirty = Object.keys(changes).length > 0;
  const reset = useCallback(() => {
    setValues(initial);
    setErrors({});
  }, [initial]);

  /** Validates; on problems shows them and moves focus to the first one. */
  const check = useCallback((): boolean => {
    const found = validateClient(def, values);
    setErrors(found);
    const first = def.fields.find((f) => found[f.name]);
    if (first) window.setTimeout(() => document.querySelector<HTMLElement>(`[data-field="${first.name}"] input, [data-field="${first.name}"] textarea, [data-field="${first.name}"] select, [data-field="${first.name}"] button`)?.focus(), 30);
    return !first;
  }, [def, values]);

  return { values, setField, previews, setPreviews, errors, setErrors, initial, load, changes, dirty, reset, check };
}

export type ModuleFormState = ReturnType<typeof useModuleForm>;

/** Warns before leaving the page with unsaved edits. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);
}

/** The server's complaint about specific fields (422 validation, 409 duplicate key), keyed by field name. */
export function serverFieldErrors(e: unknown): Record<string, string> | null {
  if (!(e instanceof ApiError)) return null;
  if (e.fields) return Object.fromEntries(Object.entries(e.fields).map(([k, v]) => [k.split(".")[0], v]));
  const field = (e.details as { field?: string } | undefined)?.field;
  return field ? { [field]: e.message } : null;
}

export const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

/** Renders a module's fields in a responsive grid, with the module's group headings. */
export function ModuleFields({
  def,
  form,
  hide = [],
  disabledFixed = false,
  onFieldChange,
}: {
  def: ModuleDef;
  form: ModuleFormState;
  hide?: string[];
  disabledFixed?: boolean;
  /** replaces the default `form.setField` (e.g. to fill a slug from the title) */
  onFieldChange?: (name: string, value: unknown) => void;
}) {
  const hasHeadingPair = def.fields.some((f) => f.name === "heading") && def.fields.some((f) => f.name === "headingAccent");
  const hasTitlePair = def.fields.some((f) => f.name === "title") && def.fields.some((f) => f.name === "accent");
  const skipAccent = hasHeadingPair ? "headingAccent" : hasTitlePair ? "accent" : null;
  const headingField = hasHeadingPair ? "heading" : hasTitlePair ? "title" : null;

  return (
    <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
      {def.fields
        .filter((f) => !hide.includes(f.name) && f.name !== skipAccent && (f.type !== "json" || JSON_FIELD_EDITORS[`${def.key}.${f.name}`]))
        .map((f) => (
          <Fragment key={f.name}>
            {f.group ? <h3 className="border-t border-white/[0.06] pt-5 text-[0.7rem] font-extrabold tracking-[0.2em] text-white/45 uppercase first:border-t-0 first:pt-0 md:col-span-2">{f.group}</h3> : null}
            {headingField && f.name === headingField ? (
              <div data-field={f.name} className="min-w-0 md:col-span-2">
                <HeadingEditor
                  label={f.label}
                  help={f.help}
                  text={String(form.values[f.name] ?? "")}
                  accent={String(form.values[skipAccent!] ?? "")}
                  fallbackAccent={
                    f.accentFallback === "lastWord"
                      ? lastWord(String(form.values[f.name] ?? ""))
                      : f.accentFallback
                        ? String(form.values[f.accentFallback.field] ?? "")
                        : undefined
                  }
                  defaultText={typeof f.default === "string" ? f.default : undefined}
                  defaultAccent={f.defaultAccent}
                  previewClassName={f.headingPreview}
                  error={form.errors[f.name] || form.errors[skipAccent!]}
                  onChange={(nextText, nextAccent) => {
                    form.setField(f.name, nextText);
                    form.setField(skipAccent!, nextAccent);
                  }}
                />
              </div>
            ) : f.type === "json" ? (
              <div data-field={f.name} className="min-w-0 md:col-span-2">
                {JSON_FIELD_EDITORS[`${def.key}.${f.name}`]!({
                  value: form.values[f.name],
                  values: form.values,
                  error: form.errors[f.name],
                  onChange: (v) => form.setField(f.name, v),
                })}
              </div>
            ) : (
              <div data-field={f.name} className={cn("min-w-0", (f.wide || f.type === "media" || f.type === "list") && "md:col-span-2")}>
                <FieldControl
                  field={f}
                  value={form.values[f.name]}
                  onChange={(v) => (onFieldChange ? onFieldChange(f.name, v) : form.setField(f.name, v))}
                  error={form.errors[f.name]}
                  preview={form.previews[f.name] ?? null}
                  onPreview={(p) => form.setPreviews((s) => ({ ...s, [f.name]: p }))}
                  disabled={disabledFixed && f.fixed}
                />
              </div>
            )}
          </Fragment>
        ))}
    </div>
  );
}
