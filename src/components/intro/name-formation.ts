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

  // The foot of the I lands just above the point. The baseline curves
  // upwards near the middle of the word, so hinge at the ink, not the box.
  tl.fromTo(dot, { scale: 0, opacity: 0 }, {
    scale: 1, opacity: 1, duration: .21, ease: "back.out(1.6)",
  }, at + .09)
    .set(name, { xPercent: 100 * x / word.width, yPercent: 100 * y / word.height }, at + .4)
    .fromTo(stem, {
      transformOrigin: "50% 89%", yPercent: -112, scaleY: .68, zIndex: 1, clipPath: "inset(0% 0% 100% 0%)",
    }, {
      yPercent: 0, scaleY: 1, duration: .46, ease: "power2.in",
    }, at + .4)
    .to(stem, { clipPath: "inset(0% 0% 0% 0%)", duration: .35, ease: "power1.in" }, at + .4)
    .to(stem, { scaleY: .91, scaleX: 1.12, duration: .055 }, at + .86)
    .to(stem, { scaleY: 1, scaleX: 1, duration: .105, ease: "power2.out" }, at + .915)
    .to(dot, { scale: 1.16, duration: .07 }, at + .86)
    .to(dot, { scale: 1, duration: .15 }, at + .89)
    .to(dot, { opacity: 0, scale: .15, duration: .25, ease: "power1.in" }, at + 1.52)
    .to(stem, { rotation: -62, duration: .18, ease: CINE.move }, at + 1)
    .to(stem, { rotation: 58, duration: .46, ease: "power2.inOut" }, at + 1.18)
    .to(stem, { rotation: 0, duration: .36, ease: "power3.out" }, at + 1.64)
    .to(name, { yPercent: 0, duration: .54, ease: CINE.move }, at + 1.66)
    .to(name, { xPercent: 0, duration: .59, ease: CINE.move }, at + 1.61);

  sparks.forEach((spark, i) => {
    const direction = i % 2 ? 1 : -1;
    tl.fromTo(spark, { opacity: .72, scale: 1 }, {
      x: direction * (1.4 + (i * 7 % 11) * .42) + "em",
      y: -(.45 + (i * 5 % 13) * .28) + "em",
      opacity: 0, scale: .25, duration: .32 + i % 4 * .065, ease: "power2.out",
      immediateRender: false,
    }, at + .86 + i % 3 * .015);
  });

  letters.forEach((letter, i) => {
    if (i === index || letter.dataset.letter === " ") return;
    const left = i < index;
    const side = left ? -1 : 1;
    const count = left ? index : letters.length - index - 1;
    const depth = (Math.abs(i - index) - 1) / Math.max(1, count - 1);
    const start = left ? 1.17 + depth * .32 : 1.57 + depth * .32;
    const box = letter.getBoundingClientRect();
    const offset = (anchor.left + anchor.width / 2 - box.left - box.width / 2) / box.width;
    tl.fromTo(letter, {
      transformOrigin: left ? "92% 90%" : "8% 90%",
      xPercent: offset * 46, yPercent: -46, rotation: side * 69, rotationY: -side * 54,
      scaleY: .76, opacity: .28, clipPath: left ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)",
    }, {
      xPercent: 0, yPercent: 0, rotation: 0, rotationY: 0, scaleY: 1, opacity: 1,
      clipPath: "inset(0% 0% 0% 0%)", duration: .31, ease: "power2.out",
    }, at + start);
  });
  tl.set([name, ...letters], { clearProps: "transform,transformOrigin,clipPath,zIndex,opacity" }, at + 2.2);
}
