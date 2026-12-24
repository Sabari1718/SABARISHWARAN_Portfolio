"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CineTitle } from "@/components/ui/CineTitle";
import { HeadingSegments } from "@/components/ui/HeadingSegments";
import { Reveal } from "@/components/ui/Reveal";
import { episodeStory } from "@/lib/content/special";
import { hasExplicitSegments, lastWord, parseHeadingSegments } from "@/lib/content/text";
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

/**
 * An episode title in its coloured parts (admin → Special Episode → the episode's title colours). Without parts it is
 * the plain title, exactly as designed; with parts, white means pure white and red the brand red.
 */
function EpisodeTitle({ card }: { card: Card }) {
  const accent = card.accent ?? "";
  if (!hasExplicitSegments(accent)) return <>{card.title}</>;
  return <HeadingSegments segments={parseHeadingSegments(card.title, accent)} />;
}

function Photograph({ card, large = false }: { card: Card; large?: boolean }) {
  const custom = (large && card.detail) || card.poster;
  // Centre the built-in landscape crops on the batter, floodlights and supporters.
  // Uploaded photos always use the exact focal coordinates chosen in the editor.
  const center = !large && !custom && card.posterX === 50;
  const crop = center ? ({ field: 85, red: 86, match: 47 } as Record<string, number>)[card.artwork] : undefined;
  const y = !custom && card.artwork === "king" && card.posterY === 50 ? 17 : card.posterY;
  // The two stadium photos are panoramas. Keep the pitch and the red stand
  // in view without changing either the poster crops or a custom focal point.
  const detailX = !custom && card.artwork === "red" && card.detailX === 50 ? 76 : card.detailX;
  const detailY = !custom && card.artwork === "king" && card.detailY === 50 ? 0 : card.detailY;
  const position = large ? [detailX, detailY] : [crop ?? card.posterX, y];
  const wide = !custom && ["match","red"].includes(card.artwork);
  const subject = card.artwork === "king" ? "Virat Kohli" : wide ? "Chinnaswamy Stadium, Bengaluru" : "";
  return <Image fill alt={custom?.alt ?? (large && !custom ? subject : "")} src={custom?.src ?? "/cricket/"+card.artwork+".webp"}
    unoptimized={wide} loading={large ? "eager" : "lazy"} quality={large ? 90 : 75}
    sizes={large ? "(min-width: 1100px) 1100px, 100vw" : "(max-width: 640px) 84vw, (max-width: 959px) 55vw, 33vw"}
    style={{ objectFit: large && custom ? "contain" : "cover", objectPosition: position.join("% ")+"%" }} data-art={custom ? "custom" : card.artwork} />;
}

function Detail({ card, number, reduce, preview }: { card: Card; number: number; reduce: boolean; preview?: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const story = episodeStory(card);
  const [file, author, license, url] = photos[card.artwork] ?? photos.match;
  const close = useCallback(() => {
    if (closing.current || history.state?.episodeId !== card.id) return;
    closing.current = true;
    history.back();
  }, [card.id]);

  useEffect(() => {
    const previous = document.activeElement;
    lockScroll();
    inertShell();
    panel.current?.querySelector("button")?.focus({ preventScroll: true });
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
      if (e.key !== "Tab") return;
      const nodes = panel.current?.querySelectorAll<HTMLElement>('button, [tabindex="0"], a[href]');
      if (!nodes?.length) return;
      const first = nodes[0], last = nodes[nodes.length-1];
      if (document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus({ preventScroll: !e.shiftKey });
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      releaseShell();
      unlockScroll();
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [close]);

  const duration = reduce ? 0 : 0.42;
  const reveal = (delay: number, y: number | string = 8) => ({
    initial: reduce ? false as const : { opacity: 0, y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduce ? 0 : 0.32, ease, delay: reduce ? 0 : delay },
  });
  const paragraphDelay = (i: number) => 0.17 + Math.min(i, 6) * 0.035;
  const image = card.detail ?? card.poster;
  return (
    <motion.div layoutRoot className="episode-overlay" data-lenis-prevent
      onClick={e => { if (e.target === e.currentTarget) close(); }}
      initial={{ backgroundColor: "rgba(0,0,0,0)" }} animate={{ backgroundColor: "rgba(0,0,0,.86)" }}
      exit={{ backgroundColor: "rgba(0,0,0,0)" }} transition={{ duration }}>
      <motion.div ref={panel} role="dialog" aria-modal="true" aria-labelledby="episode-number episode-title"
        layoutId={reduce ? undefined : "poster-"+card.id} transition={{ duration, ease }} className="episode-panel">
        <button type="button" aria-label="Close episode" className="episode-control" onClick={close}><X aria-hidden="true" /></button>
        <motion.div className="episode-scroll" role="region" aria-labelledby="episode-title" tabIndex={0} data-lenis-prevent
          exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : .16 }}>
          <header className="episode-header" data-art={image ? "custom" : card.artwork}>
            <motion.div className="episode-photo"
              style={preview && !card.detail ? {
                backgroundImage: `url("${preview}")`,
                backgroundPosition: `${card.detailX}% ${card.detailY}%`,
              } : undefined}
              initial={reduce ? false : { opacity: 0, scale: 1.035 }}
              animate={{ opacity: 1, scale: 1 }} transition={{ duration, ease }}>
              <Photograph card={card} large />
            </motion.div>
            <div className="episode-heading">
              <motion.p {...reveal(.04)} id="episode-number">Episode {String(number).padStart(2, "0")}</motion.p>
              <div className="episode-title-mask">
                <motion.h3 {...reveal(.08, "0.75em")} className="font-display" id="episode-title"><EpisodeTitle card={card} /></motion.h3>
              </div>
              {story.subtitle && <motion.p {...reveal(.13)} className="episode-tagline">{story.subtitle}</motion.p>}
            </div>
          </header>
          <div className="episode-story">
            {story.paragraphs.map((paragraph, i) => (
              <motion.p key={i} {...reveal(paragraphDelay(i))}>{paragraph}</motion.p>
            ))}
            {story.quote && (
              <motion.div className="episode-closing" {...reveal(paragraphDelay(story.paragraphs.length))}>
                <blockquote>{story.quote}</blockquote>
                {story.signoff && <p>{story.signoff}</p>}
              </motion.div>
            )}
            {!card.poster && (
              <motion.footer className="episode-credits" {...reveal(.18, 0)}>
                {card.detail ? "Poster" : "Photo"} · <a href={"https://commons.wikimedia.org/wiki/File:"+file} target="_blank" rel="noreferrer">{author}</a>
                {" · "}<a href={url} target="_blank" rel="noreferrer">{license}</a> · Cropped and graded
              </motion.footer>
            )}
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function SpecialEpisode({ section }: { section: Section }) {
  const reduce = usePrefersReducedMotion();
  const strip = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<string>();
  const [selected, select] = useState<string | null>(null);
  const index = section.cards.findIndex(c => c.id === selected);
  const current = section.cards[index];
  useEffect(() => {
    const sync = () => select(history.state?.episodeId ?? null);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("popstate", sync);
    };
  }, []);
  return <section id="special-episode" aria-labelledby="special-episode-heading" className="relative isolate py-7 sm:py-9">
    <div className="gutter">
      <CineTitle id="special-episode-heading" text={section.heading}
        segments={parseHeadingSegments(section.heading, section.headingAccent?.trim() ? section.headingAccent : lastWord(section.heading))}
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
              <span className="episode-name font-display"><EpisodeTitle card={card} /></span>
              <span className="episode-summary"><span>{card.description}</span></span>
            </span>
          </motion.button>
        </motion.div>)}
      </motion.div>
    </div>
    {typeof document !== "undefined" && createPortal(<AnimatePresence>{current && <Detail key={current.id} card={current} number={index + 1} reduce={reduce} preview={preview} />}</AnimatePresence>, document.body)}
  </section>;
}
