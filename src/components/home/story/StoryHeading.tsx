import type { ReactNode } from "react";
import { CineTitle } from "@/components/ui/CineTitle";
import { Reveal } from "@/components/ui/Reveal";
import type { HeadingSegment } from "@/lib/content/text";
import { cn } from "@/lib/utils";

interface StoryHeadingProps {
  /** chapter number, e.g. "02" (optional: blocks that are no longer numbered chapters leave it out) */
  n?: string;
  kicker: string;
  title: string;
  /** words of the title rendered in red */
  accent?: string[];
  segments?: HeadingSegment[];
  description?: string;
  id: string;
  /** right-hand content (legend, counts…) */
  aside?: ReactNode;
  className?: string;
}

/**
 * The shared heading of every chapter in "The Professional Story": a large outlined chapter number, a red
 * kicker, the title rising word by word (CineTitle) and one line of context.
 */
export function StoryHeading({ n, kicker, title, accent, segments, description, id, aside, className }: StoryHeadingProps) {
  return (
    <div className={cn("relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between", className)}>
      <div className="flex items-start gap-4 sm:gap-7">
        {n ? (
          <span aria-hidden="true" className="st-num font-display">
            {n}
          </span>
        ) : null}
        <div className="min-w-0 pt-1 sm:pt-2">
          <Reveal y={10}>
            <p className="flex items-center gap-3 text-[0.7rem] font-extrabold tracking-[0.32em] text-accent-2 uppercase">
              <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-accent-2 to-transparent" />
              {kicker}
            </p>
          </Reveal>
          <CineTitle as="h3" id={id} text={title} accent={accent} segments={segments} className="mt-2.5 text-[clamp(2.5rem,5.6vw,4.4rem)] uppercase" />
          {description ? (
            <Reveal delay={0.1} y={10}>
              <p className="mt-3 max-w-xl text-[0.98rem] leading-relaxed text-pretty text-muted">{description}</p>
            </Reveal>
          ) : null}
        </div>
      </div>
      {aside ? <div className="lg:pb-2">{aside}</div> : null}
    </div>
  );
}
