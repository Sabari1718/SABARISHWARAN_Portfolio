import { redChannels } from "@/data/theme";

// A seamless density field shared by the background, the WebGL reveal and
// the Canvas fallback. Generate once per opening, never in the frame loop.
function densityField() {
  const field = document.createElement("canvas");
  field.width = field.height = 512;
  const ctx = field.getContext("2d")!;
  const noise = document.createElement("canvas");
  const src = noise.getContext("2d")!;
  for (let n = 4; n <= 256; n *= 2) {
    noise.width = noise.height = n + 1;
    const pixels = src.createImageData(n + 1, n + 1);
    for (let y = 0; y <= n; y++) {
      for (let x = 0; x <= n; x++) {
        const i = 4 * (y * (n+1) + x);
        const v = x === n || y === n ? pixels.data[4 * ((y%n)*(n+1) + x%n)] : Math.random() * 255;
        pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = v;
        pixels.data[i+3] = 255;
      }
    }
    src.putImageData(pixels, 0, 0);
    ctx.globalAlpha = n === 4 ? 1 : 0.42 * (8/n) ** 0.55;
    ctx.drawImage(noise, 0.5, 0.5, n, n, 0, 0, 512, 512);
  }
  return field;
}


export function paintMist(...layers: HTMLCanvasElement[]) {
  const field = densityField();
  const source = field.getContext("2d")!.getImageData(0,0,512,512).data;
  const sample = (x: number, y: number) => source[((x & 511) + (y & 511) * 512) * 4];
  for (const [index, layer] of layers.entries()) {
    layer.width = layer.height = 512;
    const ctx = layer.getContext("2d")!;
    ctx.drawImage(field,0,0);
    const pixels = ctx.getImageData(0,0,512,512);
    const data = pixels.data;
    // Offset each plane so its turbulence is independent.
    const offset = 83 + index * 118;
    for (let i = 0; i < data.length; i += 4) {
      const x = (i >> 2) & 511, y = i >> 11;
      const u = x + (sample(x+offset,y) - 128) * .34;
      const v = Math.max(0, (sample(u, y + (sample(y,x+offset)-128)*.44)-69) / 115);
      const light = (103 + 75*v) / 255;
      data[i] = redChannels[0] * light;
      data[i+1] = redChannels[1] * light;
      data[i+2] = redChannels[2] * light;
      data[i+3] = 255*v*v;
    }
    ctx.putImageData(pixels,0,0);
  }
  return field;
}
