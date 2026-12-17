import type { ReactNode } from "react";
import { Reveal } from "./Reveal";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  className?: string;
  id?: string;
}

export function SectionHeading({ eyebrow, title, description, className, id }: SectionHeadingProps) {
  return (
    <Reveal className={cn("max-w-2xl", className)}>
      <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold tracking-[0.22em] text-accent uppercase">
        <span className="h-px w-6 bg-accent" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2 id={id} className="font-heading text-3xl font-extrabold tracking-[-0.03em] text-balance text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]">
        {title}
      </h2>
      {description ? <p className="mt-4 text-base leading-relaxed text-pretty text-muted sm:text-lg">{description}</p> : null}
    </Reveal>
  );
}
