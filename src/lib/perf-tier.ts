/*
 * Adaptive effect quality. <html data-perf="lite"> marks a device that should get the lighter version of the
 * decorative effects (globals.css "Performance: lite tier", CustomCursor): fewer drifting embers, a cursor without
 * the particle trail and glow. Everything else — the opening, transitions, layouts, colours — is identical.
 *
 * Decided twice:
 *  1. before first paint (perfBootScript): few CPU threads, little memory or the browser's data saver;
 *  2. after the page settles (watchFrameRate): the frame rate actually measured on this device. A device that
 *     cannot hold ~45 fps while idle on the page is moved to lite for the rest of the visit (sessionStorage).
 */
export const PERF_ATTR = "data-perf";
export const PERF_SESSION_KEY = "sabari-perf-lite";

export const perfBootScript = `(function(){try{var n=navigator,d=document.documentElement;var c=n.connection;if(sessionStorage.getItem("${PERF_SESSION_KEY}")||(n.hardwareConcurrency&&n.hardwareConcurrency<=4)||(n.deviceMemory&&n.deviceMemory<=4)||(c&&c.saveData))d.setAttribute("${PERF_ATTR}","lite");}catch(e){}})();`;

/**
 * Samples frame intervals for a couple of seconds once the page is idle and visible; if the median frame is slower
 * than ~45 fps, switches to lite. Returns a cancel function.
 */
export function watchFrameRate({ delay = 4000, duration = 2500 } = {}) {
  const html = document.documentElement;
  if (html.getAttribute(PERF_ATTR) === "lite") return () => {};
  let raf = 0;
  let timer = 0;
  const frames: number[] = [];
  let last = 0;
  let start = 0;
  const sample = (now: number) => {
    if (document.hidden) return; // a hidden tab throttles frames: not a measurement
    if (last) frames.push(now - last);
    else start = now;
    last = now;
    if (now - start < duration) {
      raf = requestAnimationFrame(sample);
      return;
    }
    frames.sort((a, b) => a - b);
    const median = frames[Math.floor(frames.length / 2)] ?? 0;
    if (frames.length > 20 && median > 22) {
      html.setAttribute(PERF_ATTR, "lite");
      try {
        sessionStorage.setItem(PERF_SESSION_KEY, "1");
      } catch {}
    }
  };
  timer = window.setTimeout(() => {
    raf = requestAnimationFrame(sample);
  }, delay);
  return () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(raf);
  };
}
