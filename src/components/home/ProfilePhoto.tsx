import Image from "next/image";
import { profile } from "@/data/profile";

/**
 * Dedicated frame for the personal photo in the About section.
 * Shows an abstract placeholder until `profile.photo` is set in src/data/profile.ts.
 */
export function ProfilePhoto() {
  if (profile.photo) {
    return (
      <Image
        src={profile.photo}
        alt={`Portrait of ${profile.name}`}
        fill
        sizes="(max-width: 1024px) 384px, 40vw"
        className="object-cover object-top transition-transform duration-[1200ms] ease-[var(--ease-cinema)] group-hover:scale-[1.04]"
      />
    );
  }

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[radial-gradient(90%_70%_at_70%_20%,#10284a_0%,#0b1322_50%,#070b14_100%)]">
      {/* fine grid */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
          maskImage: "radial-gradient(ellipse at 60% 35%, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 60% 35%, black 20%, transparent 75%)",
        }}
      />
      {/* rings + glow */}
      <div className="absolute top-[34%] left-1/2 aspect-square w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.06]" />
      <div className="absolute top-[34%] left-1/2 aspect-square w-[54%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.08]" />
      <div className="animate-drift absolute top-[34%] left-1/2 aspect-square w-[44%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/20 blur-3xl" />
      {/* monogram */}
      <div className="absolute top-[34%] left-1/2 flex aspect-square w-[30%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-accent/30 bg-[#0b1526]">
        <span className="text-[clamp(1.6rem,5vw,2.6rem)] font-extrabold tracking-[0.06em] text-white/90">SS</span>
      </div>
      {/* light sweep */}
      <div className="absolute -top-1/4 left-[55%] h-[150%] w-1/3 rotate-[20deg] bg-gradient-to-b from-white/[0.05] to-transparent blur-xl" />
    </div>
  );
}
