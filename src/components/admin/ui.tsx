"use client";

import { useEffect, useId, useRef, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* Building blocks of the admin panel: black, crimson and glass. */

export const inputClass =
  "w-full rounded-xl bg-black/40 px-3.5 py-2.5 text-[0.92rem] text-white placeholder:text-white/30 ring-1 ring-white/10 ring-inset transition outline-none focus:bg-black/60 focus:ring-2 focus:ring-accent/70 disabled:opacity-50 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-500/80";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  loading?: boolean;
  icon?: ReactNode;
};

export function Button({ variant = "secondary", size = "md", loading = false, icon, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-[0.8rem]" : "h-10 px-4 text-[0.88rem]",
        variant === "primary" && "bg-accent text-white shadow-[0_10px_30px_-12px_rgba(229,9,36,0.9)] hover:bg-[#ff1f3a] active:scale-[0.98]",
        variant === "secondary" && "bg-white/[0.06] text-white ring-1 ring-white/10 ring-inset hover:bg-white/[0.11] active:scale-[0.98]",
        variant === "ghost" && "text-white/75 hover:bg-white/[0.07] hover:text-white",
        variant === "danger" && "bg-red-500/10 text-red-300 ring-1 ring-red-500/30 ring-inset hover:bg-red-500/20 hover:text-red-200",
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-2xl bg-[linear-gradient(160deg,rgba(255,255,255,0.055),rgba(255,255,255,0.015))] ring-1 ring-white/[0.08] backdrop-blur-xl ring-inset", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, description, actions, icon }: { title: string; description?: ReactNode; actions?: ReactNode; icon?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="flex items-center gap-3 text-[1.65rem] font-extrabold tracking-tight text-white sm:text-[1.9rem]">
          {icon ? <span className="flex size-10 items-center justify-center rounded-xl bg-accent/15 text-accent-2 ring-1 ring-accent/30 ring-inset">{icon}</span> : null}
          {title}
        </h1>
        {description ? <p className="mt-2 max-w-2xl text-[0.92rem] leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-[0.74rem] font-extrabold tracking-[0.2em] text-accent-2 uppercase">{children}</h2>
      {aside}
    </div>
  );
}

export function Badge({ tone = "neutral", children, className }: { tone?: "neutral" | "success" | "warning" | "danger" | "accent"; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.7rem] font-bold tracking-wide ring-1 ring-inset",
        tone === "neutral" && "bg-white/[0.06] text-white/75 ring-white/10",
        tone === "success" && "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30",
        tone === "warning" && "bg-amber-500/10 text-amber-300 ring-amber-500/30",
        tone === "danger" && "bg-red-500/10 text-red-300 ring-red-500/30",
        tone === "accent" && "bg-accent/15 text-accent-2 ring-accent/30",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Switch({ checked, onChange, label, disabled, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; id?: string }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50",
        checked ? "bg-accent shadow-[0_0_16px_rgba(229,9,36,0.55)]" : "bg-white/15",
      )}
    >
      <span className={cn("inline-block size-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-5 animate-spin text-accent-2", className)} aria-label="Loading" />;
}

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-muted" role="status">
      <Spinner />
      {label}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card className="flex flex-col items-start gap-3 p-5 ring-red-500/30">
      <p className="text-sm text-red-200" role="alert">
        {message}
      </p>
      {onRetry ? (
        <Button size="sm" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </Card>
  );
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/12 px-6 py-12 text-center">
      {icon ? <span className="flex size-12 items-center justify-center rounded-2xl bg-white/[0.05] text-white/60">{icon}</span> : null}
      <p className="font-bold text-white">{title}</p>
      {children ? <div className="max-w-md text-sm text-muted">{children}</div> : null}
      {action}
    </div>
  );
}

/** Label + control + help/error, wired for screen readers. */
export function Field({ label, help, error, children, htmlFor, required, aside }: { label: string; help?: ReactNode; error?: string; children: ReactNode; htmlFor?: string; required?: boolean; aside?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="text-[0.8rem] font-semibold text-white/85">
          {label}
          {required ? <span className="ml-0.5 text-accent-2"> *</span> : null}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p className="text-[0.78rem] text-red-300" role="alert">
          {error}
        </p>
      ) : help ? (
        <p className="text-[0.76rem] leading-relaxed text-white/45">{help}</p>
      ) : null}
    </div>
  );
}

/* Open dialogs, innermost last: only the top one answers Esc and traps Tab (a confirm can open over an editor). */
const modalStack: symbol[] = [];
const subscribeNothing = () => () => {};

/** True only in the browser after hydration (modals render into <body>, which the server does not have). */
function useIsClient() {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
}

/**
 * Accessible dialog: Esc closes, focus moves in and returns, the page behind does not scroll. Rendered into <body>
 * so no ancestor (a glass card's backdrop-filter, a transform) can trap its fixed positioning.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  onExitComplete,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  /** called after the closing animation has finished */
  onExitComplete?: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const isClient = useIsClient();
  // the latest onClose, without re-running the open/focus effect when a parent re-renders
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const me = Symbol("modal");
    modalStack.push(me);
    const isTop = () => modalStack[modalStack.length - 1] === me;
    const previous = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => {
      const first = panelRef.current?.querySelector<HTMLElement>("[data-autofocus], input:not([type=hidden]), textarea, select, button:not([data-close])");
      (first ?? panelRef.current)?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (!isTop()) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
      }
      if (e.key === "Tab" && panelRef.current) {
        const items = [...panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex='-1'])")].filter((el) => el.offsetParent !== null);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      modalStack.splice(modalStack.indexOf(me), 1);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!isClient) return null;
  return createPortal(
    <AnimatePresence onExitComplete={onExitComplete}>
      {open ? (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-[#0d0b0d]/95 shadow-[0_40px_120px_-30px_rgba(229,9,36,0.45)] ring-1 ring-white/10 outline-none sm:rounded-3xl",
              size === "sm" && "sm:max-w-md",
              size === "md" && "sm:max-w-2xl",
              size === "lg" && "sm:max-w-4xl",
              size === "xl" && "sm:max-w-6xl",
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <h2 id={titleId} className="text-[1.05rem] font-bold text-white">
                  {title}
                </h2>
                {description ? <p className="mt-1 text-[0.83rem] text-muted">{description}</p> : null}
              </div>
              <button type="button" data-close onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white">
                <X className="size-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
            {footer ? <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.07] bg-black/30 px-5 py-3.5 sm:px-6">{footer}</div> : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
