import { palette, redLight } from "@/data/theme";
import { Shot, isLite } from "./shot";

// Feathered bands share a vanishing point. The near strips accelerate past
// the lens while the distant reflections lag behind the portrait.
export function ribbons(shot: Shot, at: number, duration: number, reverse = false) {
  const field = shot.layer("cine-ribbons");
  field.style.cssText = "position:absolute;inset:0;overflow:hidden;perspective:900px;pointer-events:none";
  const lite = isLite();
  const count = lite ? 9 : 23;
  const direction = reverse ? -1 : 1;
  for (let i = 0; i < count; i++) {
    const band = document.createElement("div");
    const depth = ((i * 7) % count) / count;
    const side = i % 2 ? -1 : 1;
    const lane = side * (5 + 44 * depth);
    const wide = i % 3 === 0;
    const width = wide ? 14 + 16 * depth : 1 + depth * 5;
    const intensity = wide ? 0.45 : 1;
    band.style.cssText = `position:absolute;top:-48%;height:196%;left:${50+lane}%;width:${width}vw;
      background:linear-gradient(90deg,transparent,${redLight(0.055)} 16%,${redLight(0.6 * intensity)} 45%,${palette.red} 49%,${redLight(0.67 * intensity)} 51%,${redLight(0.12)} 69%,transparent);
      mask-image:${lite ? "none" : `linear-gradient(180deg,transparent 5%,black ${30+depth*26}%,transparent 96%)`};`;
    field.append(band);
    const pose = (x: number, y: number, tilt: number, z: number, scale: number) =>
      `translate3d(${x}vw,${y}vh,${z}px) skewX(${tilt}deg) scaleX(${scale})`;
    const bend = direction * (3 + depth * 12);
    const peak = (wide ? .26 : .66) * (reverse ? .65 : 1);
    shot.play(band, [
      { transform: pose(-lane*.8,-26*side,0,-420,.12), opacity: 0 },
      { transform: pose(-lane*.52,-8*side,bend*.24,-140,1), opacity: peak, offset: .36 },
      { transform: pose(direction*6,10*side,bend,80,1.35), opacity: peak*.8, offset: .65 },
      { transform: pose(side*36+direction*12,28*side,bend*1.6,380,2.6), opacity: 0 },
    ], { at: at + duration*.18*depth, for: duration*(.82-depth*.1), ease: "cubic-bezier(.32,0,.48,1)" });
  }
}
