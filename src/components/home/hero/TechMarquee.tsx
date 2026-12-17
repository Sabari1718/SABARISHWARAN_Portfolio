import { marqueeSkills } from "@/data/skills";
import { monogram } from "@/lib/utils";

function Chip({ name }: { name: string }) {
  return (
    <li className="flex h-8 shrink-0 items-center gap-2 rounded-full bg-white/[0.04] pr-3.5 pl-1.5 text-sm font-semibold whitespace-nowrap text-white/75 ring-1 ring-white/[0.08] ring-inset">
      <span
        aria-hidden="true"
        className="flex size-6 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-2 text-[0.6rem] font-extrabold text-white"
      >
        {monogram(name)}
      </span>
      {name}
    </li>
  );
}

/**
 * Slim infinite tech marquee under the hero. Two identical lists slide left; hover pauses it.
 * With reduced motion it becomes a static, horizontally scrollable row (CSS in globals.css).
 */
export function TechMarquee() {
  return (
    <div
      role="region"
      aria-label="Technologies I work with"
      data-testid="tech-marquee"
      className="marquee no-scrollbar relative overflow-hidden border-b border-white/[0.06] py-2 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]"
    >
      <div className="marquee-track flex w-max">
        <ul className="flex shrink-0 gap-3 pr-3 pl-[clamp(1rem,4vw,3.5rem)]">
          {marqueeSkills.map((s) => (
            <Chip key={s} name={s} />
          ))}
        </ul>
        <ul aria-hidden="true" className="marquee-dup flex shrink-0 gap-3 pr-3 pl-[clamp(1rem,4vw,3.5rem)]">
          {marqueeSkills.map((s) => (
            <Chip key={s} name={s} />
          ))}
        </ul>
      </div>
    </div>
  );
}
