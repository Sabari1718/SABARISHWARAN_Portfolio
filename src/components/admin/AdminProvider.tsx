"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { api, setCsrfToken } from "./api";
import { Button, Modal } from "./ui";
import { cn } from "@/lib/utils";

export interface PublishStatus {
  hasContent: boolean;
  hasChanges: boolean;
  latest: { version: number; publishedAt: string; note: string; publishedBy: string | null } | null;
}

type Toast = { id: number; tone: "success" | "error" | "info"; title: string; message?: string };
type ConfirmOptions = { title: string; message: ReactNode; confirmLabel?: string; tone?: "danger" | "default" };

interface AdminContext {
  user: { name: string; email: string };
  toast: (t: Omit<Toast, "id">) => void;
  /** shows the error's message as a toast (for catch blocks) */
  fail: (title: string, error: unknown) => void;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
  status: PublishStatus | null;
  /** re-checks whether there are unpublished changes (call after every successful save) */
  refreshStatus: () => void;
}

const Ctx = createContext<AdminContext | null>(null);

export function useAdmin(): AdminContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAdmin() must be used inside <AdminProvider>.");
  return ctx;
}

export function AdminProvider({ user, csrfToken, children }: { user: { name: string; email: string }; csrfToken: string; children: ReactNode }) {
  setCsrfToken(csrfToken);
  useEffect(() => setCsrfToken(csrfToken), [csrfToken]);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const dismiss = useCallback((id: number) => setToasts((ts) => ts.filter((t) => t.id !== id)), []);
  const toast = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = nextId.current++;
      setToasts((ts) => [...ts.slice(-3), { ...t, id }]);
      window.setTimeout(() => dismiss(id), t.tone === "error" ? 9000 : 4500);
    },
    [dismiss],
  );
  const fail = useCallback((title: string, error: unknown) => toast({ tone: "error", title, message: error instanceof Error ? error.message : String(error) }), [toast]);

  const [dialog, setDialog] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback((opts: ConfirmOptions) => new Promise<boolean>((resolve) => setDialog({ ...opts, resolve })), []);
  const close = (value: boolean) => {
    dialog?.resolve(value);
    setDialog(null);
  };

  const [status, setStatus] = useState<PublishStatus | null>(null);
  const timer = useRef<number | undefined>(undefined);
  /* a failed check leaves the status pill as it was */
  const load = useCallback(() => api<PublishStatus>("GET", "/api/admin/publish").then(setStatus, () => undefined), []);
  const refreshStatus = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(load, 350);
  }, [load]);
  useEffect(() => {
    void load();
    window.addEventListener("focus", load);
    return () => {
      window.removeEventListener("focus", load);
      window.clearTimeout(timer.current);
    };
  }, [load]);

  const value = useMemo(() => ({ user, toast, fail, confirm, status, refreshStatus }), [user, toast, fail, confirm, status, refreshStatus]);

  return (
    <Ctx.Provider value={value}>
      {children}

      {/* toasts */}
      <div aria-live="polite" className="pointer-events-none fixed right-3 bottom-3 z-[100] flex w-[min(24rem,calc(100vw-1.5rem))] flex-col gap-2 sm:right-5 sm:bottom-5">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.22 }}
              role={t.tone === "error" ? "alert" : "status"}
              className={cn(
                "pointer-events-auto flex items-start gap-3 rounded-2xl bg-[#121012]/95 p-3.5 shadow-2xl ring-1 backdrop-blur-xl ring-inset",
                t.tone === "success" && "ring-emerald-500/30",
                t.tone === "error" && "ring-red-500/40",
                t.tone === "info" && "ring-white/15",
              )}
            >
              {t.tone === "success" ? (
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-400" aria-hidden="true" />
              ) : t.tone === "error" ? (
                <XCircle className="mt-0.5 size-5 shrink-0 text-red-400" aria-hidden="true" />
              ) : (
                <Info className="mt-0.5 size-5 shrink-0 text-white/70" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[0.88rem] font-bold text-white">{t.title}</p>
                {t.message ? <p className="mt-0.5 text-[0.8rem] leading-relaxed text-white/70">{t.message}</p> : null}
              </div>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="rounded-md p-0.5 text-white/50 hover:text-white">
                <X className="size-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* confirmation dialog */}
      <Modal
        open={dialog !== null}
        onClose={() => close(false)}
        title={dialog?.title ?? ""}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button variant={dialog?.tone === "danger" ? "danger" : "primary"} onClick={() => close(true)} data-autofocus>
              {dialog?.confirmLabel ?? "Confirm"}
            </Button>
          </>
        }
      >
        <div className="flex gap-3">
          {dialog?.tone === "danger" ? <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-400" aria-hidden="true" /> : null}
          <div className="text-[0.9rem] leading-relaxed text-white/80">{dialog?.message}</div>
        </div>
      </Modal>
    </Ctx.Provider>
  );
}

type ResourceState<T> = { url: string | null; data: T | null; error: string | null };
const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * Loads a JSON resource from the admin API. `data` belongs to the current `url` only (never a previous one);
 * `reload()` refetches in the background and keeps showing the current data meanwhile.
 */
export function useResource<T>(url: string | null) {
  const [state, setState] = useState<ResourceState<T>>({ url: null, data: null, error: null });
  const [refreshing, setRefreshing] = useState(false);
  const reqId = useRef(0);

  const settle = useCallback((id: number, forUrl: string, result: { data: T } | { error: string }) => {
    if (id !== reqId.current) return; // a newer request has started
    setRefreshing(false);
    setState((s) => ("data" in result ? { url: forUrl, data: result.data, error: null } : { url: forUrl, data: s.url === forUrl ? s.data : null, error: result.error }));
  }, []);

  useEffect(() => {
    if (!url) return;
    const id = ++reqId.current;
    api<T>("GET", url).then(
      (data) => settle(id, url, { data }),
      (e: unknown) => settle(id, url, { error: messageOf(e) }),
    );
  }, [url, settle]);

  const reload = useCallback(async () => {
    if (!url) return;
    const id = ++reqId.current;
    setRefreshing(true);
    try {
      settle(id, url, { data: await api<T>("GET", url) });
    } catch (e) {
      settle(id, url, { error: messageOf(e) });
    }
  }, [url, settle]);

  const setData = useCallback((update: T | null | ((d: T | null) => T | null)) => {
    setState((s) => ({ ...s, data: typeof update === "function" ? (update as (d: T | null) => T | null)(s.data) : update }));
  }, []);

  const current = url !== null && state.url === url;
  return { data: current ? state.data : null, setData, error: current ? state.error : null, loading: url !== null && (!current || refreshing), reload };
}
