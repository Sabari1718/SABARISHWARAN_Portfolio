"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CineTitle } from "@/components/ui/CineTitle";
import { Reveal } from "@/components/ui/Reveal";
import type { SiteContent } from "@/lib/content/types";
import { inertShell, lockScroll, releaseShell, unlockScroll } from "@/lib/smooth-scroll";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import "./special-episode.css";

type Section = SiteContent["special"];
type Card = Section["cards"][number];
const ease = [0.22, 1, 0.36, 1] as const;
const share = "https://creativecommons.org/licenses/by-sa/";
const photos: Record<string, [string, string, string, string]> = {
  news: ["Cricket_ball_at_Church_Times_Cricket_Cup_final_2019.jpg", "Acabashi", "CC BY-SA 4.0", share+"4.0/"],
  match: ["Chinnaswamy_Stadium_panoramic_view2.jpg", "Indrashis", "CC BY-SA 4.0", share+"4.0/"],
  field: ["Cricketer_bowled.jpg", "Lemonlolly", "CC BY-SA 3.0", share+"3.0/"],
  king: ["Virat_Kohli_during_the_India_vs_Aus_4th_Test_match_at_Narendra_Modi_Stadium_on_09_March_2023.jpg", "Prime Minister’s Office, Government of India · 9 March 2023", "GODL India", "https://www.data.gov.in/government-open-data-license-india"],
  red: ["Chinnawamy_Stadium_panorama.jpg", "Indrashis", "CC BY-SA 4.0", share+"4.0/"],
};

function Photograph({ card, large = false }: { card: Card; large?: boolean }) {
  const custom = (large && card.detail) || card.poster;
  // Centre the built-in landscape crops on the batter, floodlights and supporters.
  // Uploaded photos always use the exact focal coordinates chosen in the editor.
  const center = !large && !custom && card.posterX === 50;
  const crop = center ? ({ field: 85, red: 86, match: 47 } as Record<string, number>)[card.artwork] : undefined;
  const y = !custom && card.artwork === "king" && card.posterY === 50 ? 17 : card.posterY;
  const position = large ? [card.detailX, card.detailY] : [crop ?? card.posterX, y];
  const wide = !custom && ["match","red"].includes(card.artwork);
  return <Image fill alt={custom?.alt ?? ""} src={custom?.src ?? "/cricket/"+card.artwork+".webp"}
    unoptimized={wide} loading={large ? "eager" : "lazy"}
    sizes={large ? "100vw" : "(max-width: 640px) 84vw, (max-width: 959px) 55vw, 33vw"}
    style={{ objectFit: "cover", objectPosition: position.join("% ")+"%" }} data-art={custom ? "custom" : card.artwork} />;
}

function Detail({ card, reduce, preview }: { card: Card; reduce: boolean; preview?: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const [file, author, license, url] = photos[card.artwork] ?? photos.match;
  useEffect(() => {
    const previous = document.activeElement;
    lockScroll();
    inertShell();
    panel.current?.querySelector("button")?.focus({ preventScroll: true });
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        if (history.state?.episodeId) history.back();
      }
      if (e.key !== "Tab") return;
      const nodes = panel.current?.querySelectorAll<HTMLElement>("button, a");
      if (!nodes?.length) return;
      const first = nodes[0], last = nodes[nodes.length-1];
      if (document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      releaseShell();
      unlockScroll();
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, []);
  const duration = reduce ? 0 : 0.5;
  return <motion.div layoutRoot className="episode-overlay" data-lenis-prevent
    onClick={e => { if (e.target === e.currentTarget) history.back(); }}
    initial={{ backgroundColor: "rgba(0,0,0,0)" }} animate={{ backgroundColor: "rgba(0,0,0,.88)" }}
    exit={{ backgroundColor: "rgba(0,0,0,0)" }} transition={{ duration }}>
    <motion.div ref={panel} role="dialog" aria-modal="true" aria-labelledby="episode-title"
      layoutId={reduce ? undefined : "poster-"+card.id} transition={{ duration, ease }} className="episode-panel">
      <button aria-label="Close episode" className="episode-control" onClick={() => history.back()}><X /></button>
      <div className="episode-scroll">
        <div className="episode-photo" style={preview ? { backgroundImage: `url("${preview}")` } : undefined}><Photograph card={card} large /></div>
        <motion.div className="episode-story" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration*.6 }}>
          <h3 className="font-display" id="episode-title">{card.title}</h3>
          <p className="max-w-2xl leading-relaxed text-white/85 whitespace-pre-line">{card.description}</p>
          {!card.poster && <p className="mt-5 text-xs text-white/65">
            {card.detail ? "Poster" : "Photo"} · <a href={"https://commons.wikimedia.org/wiki/File:"+file} target="_blank" rel="noreferrer">{author}</a>
            {" · "}<a href={url} target="_blank" rel="noreferrer">{license}</a> · Cropped and graded
          </p>}
        </motion.div>
      </div>
    </motion.div>
  </motion.div>;
}

export function SpecialEpisode({ section }: { section: Section }) {
  const reduce = usePrefersReducedMotion();
  const strip = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<string>();
  const [selected, select] = useState<string | null>(null);
  const current = section.cards.find(c => c.id === selected);
  useEffect(() => {
    const sync = () => select(history.state?.episodeId ?? null);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("popstate", sync);
    };
  }, []);
  return <section id="special-episode" aria-labelledby="special-episode-heading" className="relative isolate py-7 sm:py-9">
    <div className="gutter">
      <CineTitle id="special-episode-heading" text={section.heading} accent={[section.heading.trim().split(/\s+/).at(-1)!]}
        split="chars" className="text-[clamp(2rem,5.2vw,4.55rem)] uppercase" />
      <Reveal delay={.08}><p className="episode-subtitle">{section.subtitle}</p></Reveal>
      <motion.div layoutScroll ref={strip} className="episode-strip" role="group" aria-label={section.heading} data-lenis-prevent-touch>
        {section.cards.map((card, i) => <motion.div key={card.id} className="episode-slot"
          initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: .02 }} transition={{ duration: reduce ? 0 : .5, delay: reduce ? 0 : Math.min(i,4)*.065, ease }}>
          <motion.button className="episode-poster" aria-haspopup="dialog" aria-label={card.title} aria-description={card.description}
            layoutId={reduce ? undefined : "poster-"+card.id} transition={{ duration: .48, ease }}
            onClick={e => {
              setPreview(card.artwork === "king" && !card.poster ? undefined : e.currentTarget.querySelector("img")?.currentSrc);
              e.currentTarget.focus({preventScroll:true});
              history.pushState({ episodeId: card.id }, "", location.href);
              select(card.id);
            }}
            onKeyDown={e => {
              const offset = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
              if (!offset) return;
              e.preventDefault();
              const next = strip.current?.children[i+offset]?.querySelector("button");
              next?.focus({ preventScroll: true });
              next?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: reduce ? "instant" : "smooth" });
            }}
          >
            <Photograph card={card} />
            <span className="episode-copy">
              <span className="episode-name font-display">{card.title}</span>
              <span className="episode-summary"><span>{card.description}</span></span>
            </span>
          </motion.button>
        </motion.div>)}
      </motion.div>
    </div>
    {typeof document !== "undefined" && createPortal(<AnimatePresence>{current && <Detail key={current.id} card={current} reduce={reduce} preview={preview} />}</AnimatePresence>, document.body)}
  </section>;
}
