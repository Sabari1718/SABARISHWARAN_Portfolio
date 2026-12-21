import { CINE, gsap } from "@/lib/gsap";

// Bounds in the decoded 910 × 512 final frame, including the fine drips.
const INK = { left: 84, top: 188, width: 747, height: 163 };
const FRAME = { width: 910, height: 512 };

export function openingPoster(stage: HTMLElement, onComplete: () => void) {
  const el = (selector: string) => stage.querySelector<HTMLElement>(selector)!;
  const film = el(".so-film");
  const actor = el(".so-photo");
  const credits = el(".so-credits");
  const play = el(".so-play-wrap");
  const rise = { progress: 0 };
  let shiftX = 0, shiftY = 0, scale = 1, frameHeight = 0, actorTop = 0, center = 0;

  function position() {
    const t = rise.progress;
    const zoom = 1 + (scale - 1) * t;
    film.style.transform = `translate3d(${t * shiftX}px,${t * shiftY}px,0) scale(${zoom})`;
    // Keep the advancing portrait matte below even the longest drip during a resize.
    const baseline = center + t * shiftY + frameHeight * zoom * ((INK.top + INK.height) / FRAME.height - 0.5);
    actor.style.clipPath = baseline > actorTop ? `inset(${baseline - actorTop}px 0 0)` : "none";
  }

  function measure() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const css = getComputedStyle(stage);
    const top = parseFloat(css.paddingTop), bottom = parseFloat(css.paddingBottom);
    const inner = h - top - bottom;
    const gap = Math.min(18, inner * 0.018);
    const fit = Math.min(w / FRAME.width, h / FRAME.height);
    const settled = Math.min(w * 0.9 / INK.width, inner * 0.18 / INK.height, 1.42);
    const remaining = inner - INK.height * settled - credits.offsetHeight - play.offsetHeight - 6 * gap;
    const size = Math.max(1, Math.min(w, remaining, 960));
    const nameTop = top + gap * 2 + (remaining - size) / 2;
    const creditTop = nameTop + INK.height * settled + gap * 0.55;
    actorTop = creditTop + credits.offsetHeight + gap * 0.45;
    center = h / 2;
    frameHeight = FRAME.height * fit;
    scale = settled / fit;
    shiftX = (FRAME.width / 2 - INK.left - INK.width / 2) * settled;
    shiftY = nameTop + (FRAME.height / 2 - INK.top) * settled - center;
    film.style.width = `${FRAME.width * fit}px`;
    stage.style.setProperty("--credits", `${creditTop}px`);
    stage.style.setProperty("--pt", `${actorTop}px`);
    stage.style.setProperty("--ps", `${size}px`);
    stage.style.setProperty("--play-top", `${actorTop + size + gap}px`);
    position();
  }

  measure();
  const resize = new ResizeObserver(measure);
  [stage, credits, play].forEach(node => resize.observe(node));

  const timeline = gsap.timeline({ paused: true, onComplete });
  timeline
    .to(rise, { progress: 1, duration: 2.6, ease: CINE.move, onUpdate: position }, 0)
    .fromTo(film, { "--edge": "0%" }, { "--edge": "7.75%", duration: 1.6, ease: CINE.move }, 0)
    .fromTo(".so-far", { opacity: 0 }, { opacity: 1, duration: 1.75, ease: "sine.inOut", immediateRender: false }, 0)
    .fromTo(".so-portrait-in", { autoAlpha: 0, yPercent: 13, scale: 1.05 }, {
      autoAlpha: 1, yPercent: 0, scale: 1, duration: 2.15, ease: CINE.move,
    }, 0.38)
    .fromTo(".so-portrait-mask", { "--so-reveal": "-30%" }, { "--so-reveal": "100%", duration: 1.85, ease: "sine.inOut" }, 0.44)
    .fromTo(".so-portrait-glow", { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.5, ease: "sine.inOut" }, 0.72)
    .fromTo(credits, { autoAlpha: 0, y: 9, clipPath: "inset(0 49% 0 49%)" }, {
      autoAlpha: 1, y: 0, clipPath: "inset(0 0% 0 0%)", duration: 0.78, ease: CINE.move,
    }, 2.03)
    .fromTo(play, { opacity: 0, y: 20, scale: 0.95 }, {
      opacity: 1, y: 0, scale: 1, duration: 0.76, ease: CINE.land,
    }, 2.62)
    .set(play, { pointerEvents: "auto" }, 2.86);

  return {
    timeline,
    settle() {
      timeline.pause().progress(1, true);
      position();
      onComplete();
    },
    dispose() { resize.disconnect(); },
  };
}
