import { palette } from "@/data/theme";
import { isLite } from "@/lib/cinema/shot";

type Grid = NonNullable<Awaited<ReturnType<typeof import("./TheatreGrid").createGrid>>>;

// Match the shader's 60° camera and two parallel planes on browsers without WebGL2.
function drawFlat(ctx: CanvasRenderingContext2D, travel: number, pitch: number) {
  const { width, height } = ctx.canvas;
  const focal = 0.866 * height;
  const near = 1.25 * focal / (height / 2);
  const spacing = focal * pitch / near;
  const count = Math.ceil(width / (2 * spacing));
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  for (const side of [-1, 1]) {
    const edge = side * height / 2;
    const gradient = ctx.createLinearGradient(0, 0, 0, edge);
    gradient.addColorStop(0.28, "transparent");
    gradient.addColorStop(1, palette.red);
    ctx.globalAlpha = side < 0 ? 0.64 : 0.86;
    ctx.lineWidth = 1.24;
    ctx.strokeStyle = gradient;
    ctx.fillStyle = palette.red;
    ctx.beginPath();
    for (let i = -count * 4; i <= count * 4; i++) {
      ctx.moveTo(0, 0);
      ctx.lineTo(i * spacing, edge);
    }
    for (let z = Math.ceil((near + travel) / 0.52) * 0.52 - travel; z < 7.9; z += 0.52) {
      const t = near / z;
      const y = t * edge;
      ctx.moveTo(-width / 2, y);
      ctx.lineTo(width / 2, y);
      const radius = 2.2 * t;
      for (let i = -Math.ceil(count / t); i <= count / t; i++) {
        ctx.fillRect(i * t * spacing - radius, y - radius, radius * 2, radius * 2);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function theatreRenderer(host: HTMLElement) {
  const lite = isLite();
  const gpu = document.createElement("canvas");
  const fallback = document.createElement("canvas");
  const ctx = fallback.getContext("2d");
  host.append(fallback);
  let renderer: Grid | null = null;
  let disposed = false;
  let lost = false;
  let running = false;
  let width = 1, height = 1;
  const measure = () => {
    const w = host.clientWidth, h = host.clientHeight;
    const scale = Math.min(devicePixelRatio, lite ? 1.25 : 1.5, (lite ? 960 : 1280) / Math.max(w, h));
    width = Math.max(1, Math.round(w * scale));
    height = Math.max(1, Math.round(h * scale));
    fallback.width = width;
    fallback.height = height;
  };
  measure();
  const resize = new ResizeObserver(measure);
  resize.observe(host);
  const switchToCanvas = () => {
    lost = true;
    if (!disposed) host.replaceChildren(fallback);
  };
  gpu.addEventListener("webglcontextlost", switchToCanvas);

  // Compile one frame behind the profile page. A fast tap can start on canvas
  // before the chunk arrives, in which case keep the same look for the whole trip.
  if (typeof WebGL2RenderingContext !== "undefined") {
    void import("./TheatreGrid").then(async ({ createGrid }) => {
      if (disposed || running) return;
      const grid = await createGrid(gpu, width, height, lite);
      if (!grid) return;
      if (disposed || running || lost) return grid.dispose();
      renderer = grid;
      grid.draw(0, 0, width, height);
      host.replaceChildren(gpu);
    }).catch(switchToCanvas);
  }
  return {
    draw(time: number, travel: number) {
      running = true;
      if (renderer && !lost) {
        try {
          renderer.draw(time, travel, width, height);
          return;
        } catch { switchToCanvas(); }
      }
      if (ctx) drawFlat(ctx, travel, Math.min(0.56, Math.max(0.18, 0.39 * width / height)));
    },
    dispose() {
      disposed = true;
      resize.disconnect();
      gpu.removeEventListener("webglcontextlost", switchToCanvas);
      renderer?.dispose();
      host.replaceChildren();
      fallback.width = fallback.height = 1;
    },
  };
}
