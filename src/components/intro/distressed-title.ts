import { redChannels, redLight } from "@/data/theme";
import { smooth } from "./blood-droplet";

// Preview.html source coordinates. The separate initial starts at x=1944.
// Include the hairline drips below the face of the letters in the fit.
const ART = { left: 87, right: 1923, top: 166, bottom: 636 };
const I = { left: 842, right: 905, foot: 470 };
export const INK = { width: 1778, top: 210, mid: 345, bottom: 610 };

export type Frame = {
  x: number;
  y: number;
  width: number;
  height: number;
  settledY: number;
  settledScale: number;
};

// Use the original PNG at native resolution. Key out its charcoal background
// once so shadows, scratches and the gaps between letters admit the moving mist.
export function prepareArtwork(image: HTMLImageElement) {
  const source = document.createElement("canvas");
  source.width = ART.right - ART.left;
  source.height = ART.bottom - ART.top;
  const c = source.getContext("2d")!;
  c.drawImage(image, ART.left, ART.top, source.width, source.height, 0, 0, source.width, source.height);
  const pixels = c.getImageData(0, 0, source.width, source.height);
  const p = pixels.data;
  for (let i = 0; i < p.length; i += 4) {
    const red = p[i];
    const ink = red - Math.min(p[i + 1], p[i + 2]);
    const intensity = red / 255;
    p[i] = redChannels[0] * intensity;
    p[i + 1] = redChannels[1] * intensity;
    p[i + 2] = redChannels[2] * intensity;
    p[i + 3] = (ink - 4) * 3.1;
  }
  c.putImageData(pixels, 0, 0);
  return source;
}

// Feather the front of the wet ink with uneven strands. The same small
// transparency map works in all three directions by rotating the brush.
export function makeFeather() {
  const mask = document.createElement("canvas");
  mask.width = 48;
  mask.height = 512;
  const c = mask.getContext("2d")!;
  const pixels = c.createImageData(mask.width, mask.height);
  for (let y = 0; y < mask.height; y++) {
    const offset = 18 + 6 * Math.sin(y * 0.083) + 3 * Math.sin(y * 0.193) + 2 * Math.sin(y * 0.94);
    for (let x = 0; x < mask.width; x++) {
      pixels.data[(y * mask.width + x) * 4 + 3] = 255 * (1 - smooth((x - offset + 6) / 20));
    }
  }
  c.putImageData(pixels, 0, 0);
  return mask;
}

export function initialScale(frame: Frame) {
  return Math.min(frame.width * 0.81 / 485, frame.height * 0.00169);
}

export function impactLine(frame: Frame) {
  return frame.y + (I.foot - INK.mid) * initialScale(frame);
}

export function drawTitle(
  c: CanvasRenderingContext2D, source: HTMLCanvasElement, feather: HTMLCanvasElement,
  frame: Frame, time: number, rise: number,
) {
  const stem = smooth((time - 2.5) / 0.98);
  const left = smooth((time - 3.5) / 1.8);
  const right = smooth((time - 5.3) / 2);
  const hold = smooth((time - 7.3) / 0.78);
  const a = I.left + (ART.left - I.left) * left;
  const b = I.right + (ART.right - I.right) * right;
  const top = I.foot - (I.foot - ART.top) * stem;
  const bottom = I.foot + (ART.bottom - I.foot) * smooth((time - 2.75) / 0.71);

  // Fit the entire growing span, not just the newest letter. Round the
  // change of zoom velocity where the height limit meets the width limit.
  const room = frame.width * (0.81 + 0.119 * hold);
  const minimum = room / initialScale(frame);
  const span = b - a;
  const rounding = Math.max(0, minimum * 0.22 - Math.abs(span - minimum));
  const fit = room / (Math.max(minimum, span) + rounding ** 2 / (0.88 * minimum));
  const zoom = fit + (frame.settledScale - fit) * rise;
  const y = frame.y + (frame.settledY - frame.y) * rise;
  c.save();
  c.translate(frame.x - (a + b) * zoom / 2, y - INK.mid * zoom);
  c.scale(zoom, zoom);
  c.beginPath();
  c.rect(a, top, span, bottom - top);
  c.clip();
  // Restrict texture sampling to the revealed portion, even during close-ups.
  c.drawImage(source, a - ART.left, top - ART.top, span, bottom - top, a, top, span, bottom - top);

  if (time < 7.3) {
    c.save();
    c.globalCompositeOperation = "destination-out";
    if (time < 3.5) {
      c.translate(a, top);
      c.transform(0, 1, 1, 0, 0, 0);
      c.drawImage(feather, 0, 0);
    } else {
      const reverse = time >= 5.3;
      c.translate(reverse ? b : a, top);
      // Keep the feather outside the I when the reveal changes direction.
      const reach = reverse ? b - I.right : I.left - a;
      c.scale((reverse ? -1 : 1) * Math.min(1, reach / feather.width), 1);
      const phase = reverse ? right : left;
      c.globalAlpha = smooth(phase * 35) * smooth((1 - phase) * 35);
      c.drawImage(feather, 0, 0);
    }
    c.restore();
  }

  // A narrow travelling reflection follows the reveal, then crosses the
  // completed name once. Source-atop confines it to the distressed ink.
  if (time < 8.34) {
    c.globalCompositeOperation = "source-atop";
    const boundary = Math.min(Math.abs(time - 3.5), Math.abs(time - 5.3), Math.abs(time - 7.3));
    c.globalAlpha = smooth(boundary / 0.18);
    const vertical = time < 3.5;
    const edge = vertical ? top + 42 : time < 5.3 ? a + 48 : time < 7.3 ? b - 48
      : ART.right + 280 - 2380 * smooth((time - 7.3) / 1.04);
    const radius = time < 7.3 ? 78 : 230;
    const light = vertical ? c.createLinearGradient(0, edge - radius, 0, edge + radius)
      : c.createLinearGradient(edge - radius, 330, edge + radius, 330 + radius * 0.44);
    light.addColorStop(0, redLight(0));
    light.addColorStop(0.46, redLight(0.11));
    light.addColorStop(0.53, redLight(0.18));
    light.addColorStop(1, redLight(0));
    c.fillStyle = light;
    c.fillRect(a, top, span, bottom - top);
  }
  c.restore();
  return y + (INK.bottom - INK.mid) * zoom;
}
