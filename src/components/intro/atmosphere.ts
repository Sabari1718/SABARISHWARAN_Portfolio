import { paintMist } from "@/lib/cinema/mist";
import { pictureBox } from "@/lib/cinema/morph";
import { relativeBox, samplePortrait, type Painter, type Portrait, type Scene } from "./portrait-data";

const clamp = (x: number) => Math.max(0, Math.min(1, x));

// Canvas uses the same photo samples and a small moving alpha matte. If an
// external host blocks pixel reads, draw the image without trying to read it.
function software(canvas: HTMLCanvasElement, field: HTMLCanvasElement, image: HTMLImageElement, data?: Portrait): Painter {
  const ctx = canvas.getContext("2d")!;
  const matte = document.createElement("canvas");
  matte.width = matte.height = 128;
  const mask = matte.getContext("2d")!;
  const pixels = mask.createImageData(128,128);
  const noise = field.getContext("2d")!.getImageData(0,0,512,512).data;
  const stride = data ? Math.ceil(data.positions.length / 18000) || 1 : 1;
  const ink: string[] = [];
  if (data) {
    for (let i = 0; i < data.colors.length; i += 4 * stride) {
      ink.push("rgb(" + data.colors[i] + "," + data.colors[i+1] + "," + data.colors[i+2] + ")");
    }
  }
  return {
    draw(time, { actor, title, width, height }) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.clearRect(0,0,width,height);
      const size = actor.w * width, left = actor.x * width, top = actor.y * height;
      if (time > 3.7) {
        const wind = Math.floor(time * 53);
        for (let y = 0; y < 128; y++) {
          for (let x = 0; x < 128; x++) {
            const n = noise[4*(((4*y+wind)%512)*512+x*4)] / 255;
            const distance = Math.sqrt(((x-64)*1.16)**2 + (y-36)**2) / 128;
            const alpha = clamp(.5 + 5*((time-4.02)*1.1 - distance + (n-.5)*1.35));
            pixels.data[4*(y*128+x)+3] = 255 * alpha * clamp((.97-y/128)/.35);
          }
        }
        mask.putImageData(pixels,0,0);
        if (data) ctx.drawImage(data.raster,left,top,size,size);
        else {
          const box = pictureBox(image, {x:left,y:top,w:size,h:size});
          ctx.drawImage(image,box.x,box.y,box.w,box.h);
        }
        ctx.globalCompositeOperation = "destination-in";
        ctx.drawImage(matte,left,top,size,size);
        ctx.globalCompositeOperation = "source-over";
      }
      if (!data || time > 5.2) return;
      const pitch = Math.max(1, size * data.step * Math.sqrt(stride) / data.raster.width);
      const baseline = (title.y + title.h) * height;
      for (let k = 0; k < ink.length; k++) {
        const i = k*stride;
        const x = data.positions[i*3], y = data.positions[i*3+1], z = data.positions[i*3+2];
        const t = clamp((time - 2.94 - z*.33) / (.74 + y*.41 - z*.06));
        if (!t) continue;
        const out = clamp((time - 4.12 - y*.55) / .55);
        const drift = (t*(1-t)*.54 + out*out*.13)*size;
        const ox = (title.x + data.origins[i*2]*title.w)*width;
        const oy = (title.y + data.origins[i*2+1]*title.h)*height;
        const py = oy + (top+y*size-oy)*t + Math.cos(z*61+4*t)*drift;
        if (py <= baseline) continue;
        ctx.fillStyle = ink[k];
        ctx.globalAlpha = t*(1-out)*clamp((.96-y)/.36)*clamp((py-baseline)/(.07*size));
        ctx.fillRect(ox + (left+x*size-ox)*t + Math.sin(z*51+4*t)*drift, py, pitch, pitch);
      }
      ctx.globalAlpha = 1;
    },
    dispose() { canvas.width = canvas.height = 1; },
  };
}

export function atmosphere(stage: HTMLElement, image: HTMLImageElement, name: HTMLElement, seeds: Float32Array) {
  const holder = stage.querySelector<HTMLElement>(".so-exposure")!;
  const actor = stage.querySelector<HTMLElement>(".so-actor")!;
  const edge = stage.querySelector<HTMLCanvasElement>(".so-edge")!;
  const field = paintMist(...stage.querySelectorAll<HTMLCanvasElement>(".so-mist, .so-veil, .so-haze"));
  let painter: Painter | undefined, data: Portrait | undefined, frame: Scene | undefined;
  let stopped = false;
  let accelerated = typeof WebGL2RenderingContext !== "undefined";
  let render: typeof import("./portrait-gpu").renderPortrait | undefined;
  if (accelerated) {
    void import("./portrait-gpu").then(module => {
      if (!stopped) render = module.renderPortrait;
    }).catch(() => { accelerated = false; });
  }

  const surface = () => {
    const canvas = document.createElement("canvas");
    holder.replaceChildren(canvas);
    return canvas;
  };
  function fallback() {
    painter?.dispose();
    accelerated = false;
    frame = undefined;
    stage.dataset.software = "";
    painter = software(surface(),field,image,data);
  }
  function prepare() {
    stage.removeAttribute("data-software");
    try {
      data = samplePortrait(image,stage.clientWidth < 700,seeds);
      edge.width = edge.height = 384;
      edge.getContext("2d")?.drawImage(data.light,0,0,384,384);
      if (accelerated && render) {
        const canvas = surface();
        if (canvas.getContext("webgl2",{alpha:true,antialias:false,depth:false,powerPreference:"low-power"})) {
          painter = render(canvas,data,field);
          return;
        }
      }
    } catch { /* Restricted pixels or an unsuitable GPU: use the masked Canvas path. */ }
    fallback();
  }
  const observer = new ResizeObserver(() => { frame = undefined; });
  observer.observe(stage);
  observer.observe(actor);
  observer.observe(name);
  return {
    draw(time: number) {
      if (time >= 5.4 || !image.complete || !image.naturalWidth) return;
      // Compile during the name formation. If the lazy chunk takes longer,
      // let the title play through and fall back before the first particles.
      if (time < 1.4 || (time < 2.9 && !render)) return;
      if (!painter) prepare();
      if (time < 3 || !painter) return;
      if (!frame || time < 4.4) {
        const bounds = stage.getBoundingClientRect();
        const ratio = Math.min(devicePixelRatio, accelerated ? 1.5 : 1, (accelerated ? 1536 : 960) / Math.max(stage.clientWidth,stage.clientHeight));
        frame = {
          width: Math.round(stage.clientWidth * ratio), height: Math.round(stage.clientHeight * ratio),
          actor: relativeBox(actor,bounds), title: relativeBox(name,bounds),
        };
      }
      try { painter.draw(time,frame); }
      catch { if (accelerated) fallback(); }
    },
    dispose() {
      stopped = true;
      observer.disconnect();
      painter?.dispose();
      painter = undefined;
      data = undefined;
      holder.replaceChildren();
    },
  };
}
