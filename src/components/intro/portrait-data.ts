import { pictureBox } from "@/lib/cinema/morph";

export type Region = { x: number; y: number; w: number; h: number };

export function relativeBox(el: Element, frame: DOMRect): Region {
  const r = el.getBoundingClientRect();
  return {
    x: (r.left - frame.left) / frame.width,
    y: (r.top - frame.top) / frame.height,
    w: r.width / frame.width,
    h: r.height / frame.height,
  };
}

// Bake the *current* image and its CMS focal point exactly once. Never change
// the original element: it takes over again at the end, at native resolution.
export function samplePortrait(image: HTMLImageElement, mobile: boolean, seeds: Float32Array) {
  const raster = document.createElement("canvas");
  const size = mobile ? 640 : 1024;
  raster.width = raster.height = size;
  const ctx = raster.getContext("2d", { willReadFrequently: true })!;
  const b = pictureBox(image, { x: 0, y: 0, w: size, h: size });
  ctx.drawImage(image, b.x, b.y, b.w, b.h);
  const pixels = ctx.getImageData(0, 0, size, size).data;
  const step = 4;
  const positions: number[] = [], colors: number[] = [], origins: number[] = [];
  for (let x = 0; x < size; x += step) {
    for (let y = 0; y < size; y += step) {
      const u = x + Math.floor(Math.random() * step);
      const v = y + Math.floor(Math.random() * step);
      const i = 4 * (v * size + u);
      if (pixels[i + 3] < 64 || v > size * 0.97) continue;
      const depth = Math.random();
      positions.push(u / size, v / size, depth);
      colors.push(pixels[i], pixels[i+1], pixels[i+2], pixels[i+3]);
      // Follow the glyph's horizontal order without turning the flow into columns.
      const glyph = Math.min(seeds.length / 2 - 1, Math.floor((0.72 * u / size + 0.28 * Math.random()) * seeds.length / 2));
      origins.push(seeds[glyph * 2] + 0.5, seeds[glyph * 2 + 1] + 0.5);
    }
  }
  // A directional, feathered light made from the photograph's actual alpha.
  const light = document.createElement("canvas");
  light.width = light.height = size;
  const rim = light.getContext("2d")!;
  rim.drawImage(raster, -size * 0.004, -size * 0.002);
  rim.globalCompositeOperation = "source-in";
  rim.fillStyle = "#b81424";
  rim.fillRect(0, 0, size, size);
  rim.globalCompositeOperation = "destination-out";
  rim.drawImage(raster, 0, 0);
  return {
    raster, light, step,
    positions: new Float32Array(positions),
    origins: new Float32Array(origins),
    colors: new Uint8Array(colors),
  };
}

export type Portrait = ReturnType<typeof samplePortrait>;

export type Scene = { actor: Region; title: Region; width: number; height: number };
export interface Painter {
  draw(time: number, scene: Scene): void;
  dispose(): void;
}
