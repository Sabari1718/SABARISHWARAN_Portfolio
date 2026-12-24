"use client";

import { usePathname, useRouter } from "next/navigation";
import { Clapperboard, UserRound } from "lucide-react";
import { useContent } from "@/lib/content/context";
import { replayIntro, showOpening } from "@/lib/intro";
import { openGate } from "@/lib/viewer";

const btn =
  "inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-muted ring-1 ring-white/10 transition-colors ring-inset hover:bg-white/[0.06] hover:text-white";

/** Footer controls: reopen the profile screen, or replay the series opening ("SABARISHWARAN — THE SERIES"). */
export function FooterActions() {
  const { gate, text } = useContent();
  const pathname = usePathname();
  const router = useRouter();

  const replay = () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (pathname === "/") {
      replayIntro(); // new history entry for the opening, so Back returns to where you were
      return;
    }
    // the opening covers the screen while the home page loads underneath; SeriesOpening tags the new entry
    showOpening("intro");
    router.push("/");
  };

  return (
    <div className="mt-5 flex flex-wrap gap-2">
      {gate.profiles.length ? (
        <button type="button" onClick={() => openGate()} className={btn} data-testid="footer-change-profile">
          <UserRound className="size-4" aria-hidden="true" />
          {text["footer.changeProfile"]}
        </button>
      ) : null}
      <button type="button" onClick={replay} className={btn} data-testid="replay-intro">
        <Clapperboard className="size-4" aria-hidden="true" />
        {text["footer.replay"]}
      </button>
    </div>
  );
}
