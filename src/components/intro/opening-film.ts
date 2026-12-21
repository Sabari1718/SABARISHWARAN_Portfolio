// Load during PORTFOLIO. Playback owns its own clock, independent of the GSAP speed setting.
export function openingFilm(video: HTMLVideoElement, onPlaying: () => void, onFinish: (still: boolean) => void) {
  let started = false;
  let playing = false;
  let stopped = false;
  let watchdog = 0;
  const events = new AbortController();
  const { signal } = events;

  function stop() {
    stopped = true;
    events.abort();
    window.clearTimeout(watchdog);
    video.pause();
  }

  function finish(still: boolean) {
    if (!started || stopped) return;
    stop();
    onFinish(still);
  }

  // Bound a failed request or decoder stall. Only the ended event advances a healthy film.
  function watch() {
    window.clearTimeout(watchdog);
    if (started && !document.hidden) watchdog = window.setTimeout(() => finish(true), 8000);
  }

  function resume() {
    if (!started || stopped) return;
    watch();
    if (document.hidden) {
      video.pause();
    } else if (video.error) {
      finish(true);
    } else if (!video.ended && video.paused) {
      void video.play().catch(() => {
        if (!document.hidden && video.paused) finish(true);
      });
    }
  }

  video.addEventListener("playing", () => {
    if (!playing) {
      playing = true;
      onPlaying();
    }
  }, { signal });
  video.addEventListener("timeupdate", watch, { signal });
  video.addEventListener("ended", () => finish(false), { signal });
  video.addEventListener("error", () => finish(true), { signal });
  document.addEventListener("visibilitychange", resume, { signal });
  video.muted = true;
  video.src = "/cinema/sabarishwaran-intro.mp4";

  return {
    start() {
      if (started || stopped) return;
      started = true;
      resume();
    },
    stop,
    dispose() {
      stop();
      video.removeAttribute("src");
      video.load();
    },
  };
}
