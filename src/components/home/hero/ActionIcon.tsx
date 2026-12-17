import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ActionIconProps {
  href: string;
  label: string;
  children: ReactNode;
  external?: boolean;
  download?: string;
  className?: string;
}

/** Circular action button with a hover/focus tooltip and an expanding ring. */
export function ActionIcon({ href, label, children, external, download, className }: ActionIconProps) {
  const classes = cn(
    "group/act relative inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-white ring-1 ring-white/20 ring-inset",
    "transition-[transform,background-color] duration-300 hover:bg-white/[0.16] active:scale-90",
    className,
  );
  const inner = (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-white/40 opacity-0 transition-[transform,opacity] duration-300 group-hover/act:scale-[1.22] group-hover/act:opacity-100 group-focus-visible/act:scale-[1.22] group-focus-visible/act:opacity-100"
      />
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 translate-y-1 rounded-md bg-white px-2.5 py-1 text-xs font-bold whitespace-nowrap text-ink opacity-0 shadow-lg transition-[opacity,transform] duration-200 group-hover/act:translate-y-0 group-hover/act:opacity-100 group-focus-visible/act:translate-y-0 group-focus-visible/act:opacity-100"
      >
        {label}
      </span>
    </>
  );

  if (external || download || href.startsWith("http")) {
    return (
      <a
        href={href}
        aria-label={external ? `${label} (opens in a new tab)` : label}
        className={classes}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...(download ? { download } : {})}
      >
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} aria-label={label} className={classes}>
      {inner}
    </Link>
  );
}
