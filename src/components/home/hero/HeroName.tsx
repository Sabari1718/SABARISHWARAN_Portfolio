"use client";

import { useId, useRef } from "react";
import { redChannels } from "@/data/theme";
import { CINE, gsap, useGSAP } from "@/lib/gsap";

// Pixel coordinates of the cropped artwork. The black letters are part of the image.
const WIDTH = 1346;
const HEIGHT = 259;
const BLOCK_X = 564;
// The wordmark contains three inks. Red has a high R channel, white has both
// R and G, and black has neither. Preserve the source alpha and edge coverage.
const titleInks = redChannels.map(channel => `${channel / 255} ${1 - channel / 255} 0 0 0`).join(" ") + " 0 0 0 1 0";
export const NAME_LETTERS_DONE = 1.22;
export const SHARED_TITLE_DURATION = 0.78;

type Props = { ready: boolean; reduce: boolean; lead?: number; shared?: boolean };

export function HeroName({ ready, reduce, lead = 0, shared = false }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const clip = useId();
  useGSAP(() => {
    if (reduce) {
      gsap.set(".hero-ink", { attr: { width: WIDTH } });
      return;
    }
    const entrance = gsap.timeline({ paused: true, delay: lead });
    entrance
      .fromTo(".hero-art", { scale: 1.032, filter: "blur(3px)" }, {
        scale: 1, filter: "blur(0px)", duration: NAME_LETTERS_DONE, ease: CINE.move, clearProps: "transform,filter",
      }, 0)
      .fromTo(".hero-ink", { attr: { width: 0 } }, {
        attr: { width: BLOCK_X }, duration: 0.62, ease: CINE.move,
      }, 0)
      .fromTo(".hero-block", { attr: { width: 0 } }, {
        attr: { width: WIDTH - BLOCK_X }, duration: 0.58, ease: CINE.move,
      }, 0.38)
      .to(".hero-ink", { attr: { width: WIDTH }, duration: 0.6, ease: CINE.move }, 0.62)
      .set(".hero-block", { opacity: 0 })
      .fromTo("[data-testid=name-bar]", { scaleX: 0 }, { scaleX: 1, duration: 0.55, ease: CINE.land }, 1.02);
    if (shared) entrance.timeScale(NAME_LETTERS_DONE / SHARED_TITLE_DURATION);
    if (ready) entrance.play();
  }, { scope: root, dependencies: [ready, reduce, shared, lead], revertOnUpdate: true });

  return (
    <div ref={root}>
      <h1 id="hero-title" data-testid="hero-name" className="relative w-full max-w-[48rem]">
        <span className="sr-only">SABARISHWARAN</span>
        <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="hero-art block w-full origin-left">
          <defs>
            <filter id={`${clip}-inks`} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feComponentTransfer>
                <feFuncR type="linear" slope="1.45" intercept="-0.055" />
                <feFuncG type="linear" slope="1.28" intercept="-0.055" />
              </feComponentTransfer>
              <feColorMatrix type="matrix" values={titleInks} />
            </filter>
            <clipPath id={clip}>
              <rect className="hero-ink" width="0" height={HEIGHT} />
            </clipPath>
          </defs>
          <rect className="hero-block" x={BLOCK_X} width="0" height={HEIGHT} fill="var(--brand-red)" />
          <image
            href="/cinema/sabarishwaran-home.webp"
            width={WIDTH}
            height={HEIGHT}
            filter={`url(#${clip}-inks)`}
            clipPath={`url(#${clip})`}
          />
        </svg>
      </h1>
      <span
        aria-hidden="true"
        data-testid="name-bar"
        className="mt-3 block h-1 w-[clamp(3.5rem,8vw,5.5rem)] origin-left rounded-full bg-name-accent shadow-[0_0_18px_var(--name-accent-glow)] sm:mt-4"
      />
    </div>
  );
}
