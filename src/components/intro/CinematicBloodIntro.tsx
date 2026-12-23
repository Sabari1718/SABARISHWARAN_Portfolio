import { CINE, gsap } from "@/lib/gsap";
import { OPENING_WORDMARK_SRC } from "@/lib/intro";
import { drawDroplet, smooth } from "./blood-droplet";
import { drawTitle, impactLine, INK, makeFeather, prepareArtwork, type Frame } from "./distressed-title";

export function CinematicBloodIntro() {
  return (
    <>
      <div className="so-atmosphere pointer-events-none absolute inset-0" aria-hidden="true">
        <canvas className="so-vapour" />
        <div className="grain absolute inset-0" />
      </div>
      <h2 id="opening-title" className="so-name-layer pointer-events-none absolute inset-0">
        <span className="sr-only">SABARISHWARAN</span>
        <canvas aria-hidden="true" className="so-blood block size-full" />
      </h2>
    </>
  );
}

// Append to the PORTFOLIO clock. Neither the canvas nor the photograph
// schedules a second frame loop, so seeking and resizing share the same pose.
export function addBloodIntro(stage: HTMLElement, timeline: gsap.core.Timeline, start: number) {
  const el = (selector: string) => stage.querySelector<HTMLElement>(selector)!;
  // The title artwork (a lossless WebP of the original PNG: identical pixels inside the ART box, the only part read).
  // Loaded here, only when the opening shows; on a first visit the boot script has already preloaded it (src/lib/intro.ts).
  const image = new window.Image();
  image.decoding = "async";
  image.setAttribute("fetchpriority", "high");
  image.src = OPENING_WORDMARK_SRC;
  const canvas = stage.querySelector<HTMLCanvasElement>(".so-blood")!;
  const c = canvas.getContext("2d")!;
  const actor = el(".so-photo");
  const credits = el(".so-credits");
  const play = el(".so-play-wrap");
  const feather = makeFeather();
  let disposed = false;
  let art: HTMLCanvasElement | undefined;
  let frame: Frame;
  let actorTop = 0;
  let time = -1;
  const camera = { rise: 0 };

  function draw(t: number) {
    time = t;
    if (!frame || t < 0) return;
    c.clearRect(0, 0, canvas.width, canvas.height);
    const radius = Math.min(frame.width * 0.031, frame.height * 0.027);
    const age = Math.max(0, t - 2);
    const shake = Math.sin(age * 85) * (1 - smooth(age / 0.24)) * radius * 0.075;
    if (t > 2.5 && art) {
      const baseline = drawTitle(c, art, feather, frame, time, camera.rise);
      if (t >= 8.5) {
        const cut = Math.max(0, baseline + 2 - actorTop);
        actor.style.clipPath = cut > 0 ? `inset(${cut}px 0 0)` : "none";
      }
    }
    // Composite the pool last so the rising ink's eraser cannot cut into it.
    if (t < 3) drawDroplet(c, t, frame.x, impactLine(frame) + shake, radius);
  }

  function measure() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const css = getComputedStyle(stage);
    const top = parseFloat(css.paddingTop);
    const height = h - top - parseFloat(css.paddingBottom);
    const width = w - 2 * Math.max(parseFloat(css.paddingLeft), parseFloat(css.paddingRight));
    const gap = Math.min(18, height * 0.018);
    const inkHeight = INK.bottom - INK.top;
    const settledScale = Math.min(width * 0.8 / INK.width, height * 0.18 / inkHeight, 0.9);
    const remaining = height - inkHeight * settledScale - credits.offsetHeight - play.offsetHeight - 6 * gap;
    const size = Math.max(1, Math.min(width, remaining, Math.max(960, height * 0.55)));
    const nameTop = top + 2 * gap + (remaining - size) / 2;
    const creditTop = nameTop + inkHeight * settledScale + 0.55 * gap;
    actorTop = creditTop + credits.offsetHeight + 0.45 * gap;
    stage.style.setProperty("--credits", `${creditTop}px`);
    stage.style.setProperty("--pt", `${actorTop}px`);
    stage.style.setProperty("--ps", `${size}px`);
    stage.style.setProperty("--play-top", `${actorTop + size + gap}px`);
    // the actors are placed now: they may be shown (opening.css keeps them hidden until here, so the first
    // placement after hydration is not a layout shift)
    stage.closest("#series-opening")?.setAttribute("data-measured", "");
    frame = {
      x: w / 2, y: top + height / 2, width, height, settledScale,
      settledY: nameTop + (INK.mid - INK.top) * settledScale,
    };
    const dpr = Math.min(devicePixelRatio, 3, 4096 / Math.max(w, h));
    const bufferWidth = Math.round(w * dpr), bufferHeight = Math.round(h * dpr);
    if (canvas.width !== bufferWidth) canvas.width = bufferWidth;
    if (canvas.height !== bufferHeight) canvas.height = bufferHeight;
    c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    c.imageSmoothingQuality = "high";
    draw(time);
  }

  // Its response can still be in flight when PORTFOLIO ends, especially on a
  // first mobile visit or a replay over a slow connection.
  async function decodeArtwork() {
    let source = image;
    try {
      await image.decode();
    } catch {
      if (disposed) return;
      // Retry a failed request once. Some browsers also reject decode()
      // for an already usable image when the document changes visibility.
      if (!image.naturalWidth) {
        source = new window.Image();
        source.src = image.currentSrc || image.src;
        await source.decode();
      }
    }
    if (disposed) return;
    art = prepareArtwork(source);
    draw(time);
  }
  measure();
  const resize = new ResizeObserver(measure);
  for (const node of [stage, credits, play]) resize.observe(node);

  timeline
    .to(".so-cloud", { opacity: 0, duration: 0.23, ease: "power1.inOut" }, start)
    .to(".so-far, .so-haze", { opacity: 0, duration: 0.25 }, start)
    .to(".so-name-layer", { opacity: 1, duration: 0.23, ease: "power1.inOut" }, start)
    .to(".so-atmosphere", { opacity: 1, duration: 0.65 }, start)
    .fromTo(".so-vapour", { xPercent: -6, yPercent: 4, scale: 1 },
      { xPercent: 7, yPercent: -3, scale: 1.18, duration: 10.5, ease: "none" }, start)
    .to(camera, { rise: 1, duration: 2, ease: CINE.move }, start + 8.5)
    .to(".so-atmosphere", { opacity: 0, duration: 1.8, ease: "sine.inOut" }, start + 8.5)
    .to(".so-far", { opacity: 1, duration: 1.75, ease: "sine.inOut" }, start + 8.5)
    .fromTo(".so-portrait-in", { autoAlpha: 0, yPercent: 13, scale: 1.05 }, {
      autoAlpha: 1, yPercent: 0, scale: 1, duration: 1.78, ease: CINE.move,
    }, start + 8.72)
    .fromTo(".so-portrait-mask", { "--so-reveal": "-30%" }, {
      "--so-reveal": "100%", duration: 1.65, ease: "sine.inOut",
    }, start + 8.76)
    .fromTo(".so-portrait-glow", { autoAlpha: 0 }, {
      autoAlpha: 1, duration: 1.45, ease: "sine.inOut",
    }, start + 8.96)
    .fromTo(credits, { autoAlpha: 0, y: 9, clipPath: "inset(0 49% 0 49%)" }, {
      autoAlpha: 1, y: 0, clipPath: "inset(0 0% 0 0%)", duration: 0.42, ease: CINE.move,
    }, start + 10.5)
    .fromTo(play, { opacity: 0, y: 20, scale: 0.95 }, {
      opacity: 1, y: 0, scale: 1, duration: 0.38, ease: CINE.land,
    }, start + 10.62)
    .set(play, { pointerEvents: "auto" }, start + 10.82);

  return {
    ready: decodeArtwork(),
    draw,
    dispose() {
      disposed = true;
      resize.disconnect();
      actor.style.removeProperty("clip-path");
      canvas.width = canvas.height = feather.width = feather.height = 1;
      if (art) art.width = art.height = 1;
    },
  };
}
