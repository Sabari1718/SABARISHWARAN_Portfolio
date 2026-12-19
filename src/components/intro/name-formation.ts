import { CINE, type gsap } from "@/lib/gsap";

// Keep the real glyphs in their final layout. Only their painted positions
// change, so the pivot and the two fans scale with the word on resize.
export function formName(tl: gsap.core.Timeline, stage: HTMLElement, name: HTMLElement, at: number) {
  const letters = Array.from(name.querySelectorAll<HTMLElement>(".so-ch"));
  const pivot = letters.findIndex(letter => letter.dataset.letter === "I");
  const index = pivot < 0 ? Math.floor(letters.length / 2) : pivot;
  const stem = letters[index];
  if (!stem) return;

  const frame = stage.getBoundingClientRect();
  const word = name.getBoundingClientRect();
  const anchor = stem.getBoundingClientRect();
  const x = frame.left + frame.width / 2 - anchor.left - anchor.width / 2;
  const y = frame.top + frame.height / 2 - anchor.top - anchor.height * 1.1;
  const dot = stage.querySelector(".so-stop");
  const sparks = stage.querySelectorAll(".so-spark");

  // Gravity, rebound and the smaller second contact all run on the title clock.
  const wave = stage.querySelector(".so-wave");
  const light = stage.querySelector(".so-impact");
  tl.fromTo(dot, { y: "-54dvh", opacity: 1, scaleY: 1 }, {
    y: 0, scaleY: 1.65, duration: 1.2, ease: "power1.in",
  }, at)
    .fromTo(dot, { filter: "blur(0px)" }, { filter: "blur(1.6px)", duration: .44 }, at + .76)
    .set(dot, { filter: "none" }, at + 1.2)
    .to(dot, { scaleY: .64, scaleX: 1.38, duration: .045 }, at + 1.2)
    .to(dot, { y: "-5dvh", scaleY: 1, scaleX: 1, duration: .23, ease: "power1.out" }, at + 1.245)
    .to(dot, { y: 0, duration: .225, ease: "power1.in" }, at + 1.475)
    .to(dot, { scaleY: .8, scaleX: 1.15, duration: .065, repeat: 1, yoyo: true }, at + 1.7)
    .fromTo(wave, { scale: .04, opacity: .65 }, {
      scale: 1, opacity: 0, duration: .68, ease: "power2.out", immediateRender: false,
    }, at + 1.2)
    .to(light, { opacity: .92, duration: .07 }, at + 1.18)
    .to(light, { opacity: .14, duration: .62 }, at + 1.25)
    .to(light, { opacity: .58, duration: .13 }, at + 2.35)
    .to(light, { opacity: 0, duration: .88 }, at + 2.48)
    .to(stage, { y: 3, duration: .045 }, at + 1.2)
    .to(stage, { y: -2, duration: .065 }, at + 1.245)
    .to(stage, { y: 0, duration: .2, ease: "back.out(2)" }, at + 1.31)
    // The rotation origin extends past the curved baseline to the dot itself.
    .set(name, { xPercent: 100 * x / word.width, yPercent: 100 * y / word.height }, at + 1.9)
    .fromTo(stem, {
      transformOrigin: "50% 110%", yPercent: -125, rotationX: -62, transformPerspective: 700,
      zIndex: 1, clipPath: "inset(0% 0% 100% 0%)",
    }, {
      yPercent: 0, rotationX: 0, clipPath: "inset(0% 0% 0% 0%)", duration: .56, ease: "power1.in",
    }, at + 1.9)
    .to(stem, { scaleY: .91, duration: .08 }, at + 2.46)
    .to(stem, { scaleY: 1, duration: .16, ease: "back.out(2)" }, at + 2.54)
    .to(stem, { rotation: -66, duration: .55, ease: CINE.move }, at + 2.7)
    .to(stem, { rotation: -56, duration: .65, ease: "sine.inOut" }, at + 3.25)
    .to(stem, { rotation: 65, duration: .6, ease: "power2.inOut" }, at + 3.9)
    .to(stem, { rotation: 0, duration: .64, ease: "back.out(1.1)" }, at + 4.86)
    .to(dot, { opacity: 0, scale: .12, duration: .28 }, at + 4.65)
    .to(name, { yPercent: 0, xPercent: 0, duration: .64, ease: CINE.move }, at + 4.86);

  sparks.forEach((spark, i) => {
    const angle = i * 2.4;
    const radius = 3 + i % 5;
    tl.fromTo(spark, { opacity: .88, scale: 1 }, {
      x: Math.cos(angle) * radius + "em", y: Math.sin(angle) * radius + "em",
      opacity: 0, scale: .25, duration: .48 + i % 4 * .09, ease: "power2.out",
      immediateRender: false,
    }, at + 1.2);
  });

  letters.forEach((letter, i) => {
    if (i === index || letter.dataset.letter === " ") return;
    const left = i < index;
    const side = left ? -1 : 1;
    const count = left ? index : letters.length - index - 1;
    const depth = (Math.abs(i - index) - 1) / Math.max(1, count - 1);
    const start = left ? 3.1 + depth * .5 : 4.35 + depth * .66;
    const box = letter.getBoundingClientRect();
    const offset = (anchor.left + anchor.width / 2 - box.left - box.width / 2) / box.width;
    tl.fromTo(letter, {
      transformOrigin: left ? "92% 90%" : "8% 90%",
      xPercent: offset * 60, yPercent: -62, transformPerspective: 650, rotation: side * 69, rotationY: -side * 54,
      scaleY: .76, opacity: .28, clipPath: left ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)",
    }, {
      xPercent: 0, yPercent: 0, rotation: 0, rotationY: 0, scaleY: 1, opacity: 1,
      clipPath: "inset(0% 0% 0% 0%)", duration: .49, ease: "power2.out",
    }, at + start);
  });
  tl.set([name, ...letters], { clearProps: "transform,transformOrigin,clipPath,zIndex,opacity" }, at + 5.5);
}
