"use client";

import { motion, type Variants } from "framer-motion";
import { profile } from "@/data/profile";
import { NameGlyph, layoutName } from "@/components/ui/NameGlyph";

const ease = [0.22, 1, 0.36, 1] as const;

const STAGGER = 0.045;
const wordsOf = (name: string) => name.toUpperCase().split(/\s+/).filter(Boolean); // ["SABARISHWARAN", "S"]
/** Seconds after the hero starts until the last letter of `name` has landed. */
export const lettersDone = (name: string) => wordsOf(name).join("").length * STAGGER + 0.6;
/** Legacy constant for the previous hero (CinematicHero.tsx); the live hero uses lettersDone(hero name). */
export const NAME_LETTERS_DONE = lettersDone(profile.name);

/** Each letter turns up from below in perspective, like the opening's title. */
const letterVariants: Variants = {
  hidden: { opacity: 0, y: "0.62em", rotateX: -78, transformPerspective: 600 },
  show: { opacity: 1, y: "0em", rotateX: 0, transformPerspective: 600, transition: { duration: 0.75, ease, opacity: { duration: 0.3 } } },
};

export function HeroName({ ready, reduce, name = profile.name, lead = 0, shared = false }: { ready: boolean; reduce: boolean; name?: string; lead?: number; shared?: boolean }) {
  const state = ready || reduce ? "show" : "hidden";
  const letters = layoutName(name);
  const NAME_LETTERS_DONE = shared ? .82 : lettersDone(name) + lead;
  const entrance = shared ? { ...letterVariants, show: { ...letterVariants.show, transition: { duration: .38, ease } } } : letterVariants;
  const lettersVariants: Variants = { hidden: {}, show: { transition: { staggerChildren: shared ? .017 : STAGGER, delayChildren: lead } } };

  return (
    <div>
      <h1
        id="hero-title"
        aria-label={name}
        data-testid="hero-name"
        className="hero-title relative"
      >
        <motion.span aria-hidden="true" variants={lettersVariants} initial={reduce ? false : "hidden"} animate={state} className="flex h-[1em] items-center">
          {letters.map((letter, index) => (
            <motion.span key={index} variants={entrance} className="block origin-bottom" style={{ width: letter.width * 0.008 + "em", height: "0.8em" }}>
              <NameGlyph letter={letter} ribbon />
            </motion.span>
          ))}
        </motion.span>
      </h1>

      {/* short accent bar that grows from the left */}
      <motion.span
        aria-hidden="true"
        data-testid="name-bar"
        className="mt-3 block h-1 w-[clamp(3.5rem,8vw,5.5rem)] origin-left rounded-full bg-name-accent shadow-[0_0_18px_var(--name-accent-glow)] sm:mt-4"
        initial={reduce ? false : { scaleX: 0 }}
        animate={{ scaleX: state === "show" ? 1 : 0 }}
        transition={{ duration: shared ? .35 : 0.8, ease, delay: reduce ? 0 : NAME_LETTERS_DONE - 0.2 }}
      />
    </div>
  );
}
