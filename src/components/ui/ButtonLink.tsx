import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "icon";

const base =
  "relative inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap select-none transition-[transform,background-color,box-shadow,color,border-color] duration-200 ease-out active:scale-[0.97] disabled:pointer-events-none";

const variants: Record<Variant, string> = {
  primary:
    "btn-primary h-12 rounded-md bg-accent px-6 text-[0.85rem] font-extrabold uppercase tracking-[0.1em] text-white shadow-[0_14px_34px_-14px_rgba(var(--brand-rgb),0.95)] hover:bg-accent-2 hover:shadow-[0_18px_40px_-14px_rgba(var(--brand-rgb),0.95)] hover:-translate-y-0.5",
  secondary:
    "h-12 rounded-md bg-white/[0.12] px-6 text-[0.85rem] font-bold uppercase tracking-[0.1em] text-white ring-1 ring-inset ring-white/[0.16] backdrop-blur-md hover:bg-white/[0.2] hover:ring-white/30 hover:-translate-y-0.5",
  ghost: "h-10 rounded-md px-3 text-sm text-muted hover:text-white hover:bg-white/5",
  icon: "size-12 rounded-full bg-white/[0.08] text-white ring-1 ring-inset ring-white/[0.16] backdrop-blur-md hover:bg-white/[0.16] hover:ring-white/35 hover:-translate-y-0.5",
};

/** The same classes, for client components that need their own link behaviour (e.g. BackToProjects). */
export function buttonClasses(variant: Variant = "primary", className?: string) {
  return cn(base, variants[variant], className);
}

interface ButtonLinkProps {
  href: string;
  children: ReactNode;
  variant?: Variant;
  className?: string;
  /** Opens in a new tab with safe rel attributes. */
  external?: boolean;
  /** Triggers a file download with the given filename. */
  download?: string | boolean;
  ariaLabel?: string;
  title?: string;
  onClick?: () => void;
  /** e.g. a button colour chosen in the admin */
  style?: CSSProperties;
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className,
  external,
  download,
  ariaLabel,
  title,
  onClick,
  style,
}: ButtonLinkProps) {
  const classes = cn(base, variants[variant], className);
  const isPlainAnchor = external || download || href.startsWith("mailto:") || href.startsWith("http");

  if (isPlainAnchor) {
    return (
      <a
        href={href}
        className={classes}
        style={style}
        aria-label={ariaLabel}
        title={title}
        onClick={onClick}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...(download ? { download: download === true ? "" : download } : {})}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={classes} style={style} aria-label={ariaLabel} title={title} onClick={onClick}>
      {children}
    </Link>
  );
}
