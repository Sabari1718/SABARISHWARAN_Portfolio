// Both point clouds use the same indices, sorted left-to-right to keep each
// letter's grains local as they peel off one word and gather into the next.
function sample(name: HTMLElement, count: number, portfolio: boolean) {
  const raster = document.createElement("canvas");
  raster.width = 1440;
  raster.height = 200;
  const ctx = raster.getContext("2d")!;
  if (portfolio) {
    ctx.font = "900 200px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PORTFOLIO", 720, 170, 1400);
  } else {
    const bounds = name.getBoundingClientRect();
    for (const svg of name.querySelectorAll("svg")) {
      const rect = svg.getBoundingClientRect();
      const box = svg.viewBox.baseVal;
      ctx.save();
      ctx.scale(1440 / bounds.width, 200 / bounds.height);
      ctx.translate(rect.left - bounds.left, rect.top - bounds.top);
      ctx.scale(rect.width / box.width, rect.height / box.height);
      ctx.translate(-box.x, -box.y);
      const path = svg.querySelector("path");
      if (path) ctx.fill(new Path2D(path.getAttribute("d")!), "evenodd");
      else {
        ctx.font = "120px Arial";
        ctx.fillText(svg.textContent ?? "", 0, 94, 48);
      }
      ctx.restore();
    }
  }
  const pixels = ctx.getImageData(0, 0, 1440, 200).data;
  const ink: number[] = [];
  for (let x = 0; x < 1440; x++) {
    for (let y = 0; y < 200; y++) {
      const index = y * 1440 + x;
      if (pixels[index * 4 + 3] > 120) ink.push(index);
    }
  }
  const points = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const index = ink[Math.floor((i + Math.random()) * ink.length / count)] ?? 0;
    points[i * 2] = index % 1440 / 1440 - 0.5;
    points[i * 2 + 1] = Math.floor(index / 1440) / 200 - 0.5;
  }
  return points;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function titleCloud(canvas: HTMLCanvasElement, name: HTMLElement, software: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const mobile = canvas.clientWidth < 700;
  const count = software ? (mobile ? 3200 : 6400) : (mobile ? 4800 : 12500);
  const source = sample(name, count, true);
  const target = sample(name, count, false);
  const random = Float32Array.from({ length: count * 3 }, () => Math.random() - 0.5);
  let width = 0, height = 0, wordWidth = 0, wordHeight = 0, centerX = 0, centerY = 0;
  function fit() {
    const dpr = Math.min(devicePixelRatio, software ? 1 : 1.5, (software ? 1080 : 1680) / canvas.clientWidth);
    width = canvas.width = Math.round(canvas.clientWidth * dpr);
    height = canvas.height = Math.round(canvas.clientHeight * dpr);
    const frame = canvas.getBoundingClientRect();
    const rect = name.getBoundingClientRect();
    wordWidth = width * rect.width / frame.width;
    wordHeight = height * rect.height / frame.height;
    centerX = (rect.left + rect.width / 2 - frame.left) * width / frame.width;
    centerY = (rect.top + rect.height / 2 - frame.top) * height / frame.height;
  }
  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(canvas);
  const colors = ["#ffcab0", "#fff1d6", "#fd936d", "#ffd5be", "#ff785a", "#fff4dc"];
  return {
    target,
    draw(time: number) {
      if (time > 2.96) return;
      ctx.clearRect(0, 0, width, height);
      const push = 0.92 + 0.08 * clamp(time / 2.15);
      const mix = clamp((time - 2.08) / 0.62);
      const red = clamp((time - 2.26) / 0.4);
      const d = Math.max(1, wordWidth / Math.sqrt(count) * 0.255);
      ctx.globalAlpha = clamp((time - 0.18) / 0.48);
      for (let k = 0; k < colors.length; k++) {
        ctx.fillStyle = red > k / colors.length ? (k % 2 ? "#ff3531" : "#d60918") : colors[k];
        for (let i = k; i < count; i += colors.length) {
          const a = random[3*i], b = random[3*i+1], z = random[3*i+2];
          const loose = (1 - clamp((time - 0.34 - z * 0.35) / 0.83)) ** 2;
          const t = clamp(mix * 1.4 - 0.2 + z * 0.4);
          const scatter = 4 * t * (1 - t);
          const drift = Math.sin(time * 3 + z * 40);
          const x = source[2*i] * push * (1-t) + target[2*i] * t;
          const y = source[2*i+1] * push * (1-t) + target[2*i+1] * t;
          const sx = centerX + wordWidth * (x + (a + drift * 0.18) * (loose * 1.3 + scatter * 0.18));
          const sy = centerY + wordHeight * (y + b * (loose * 4.8 + scatter * 1.45) + drift * (0.009 + scatter * 0.28));
          const size = d * (0.95 + z + 0.18 * drift);
          const grain = Math.max(1, Math.round(size));
          ctx.fillRect(Math.round(sx), Math.round(sy), grain, grain);
        }
      }
    },
    dispose() { observer.disconnect(); canvas.width = canvas.height = 1; },
  };
}

// Cache the existing glyph samples once the name is settled. No pixel reads
// or extra render loop on the click that starts the camera move.
let prepared: { name: HTMLElement; cloud: Float32Array } | undefined;
export function prepareScatter(name: HTMLElement) {
  prepared = { name, cloud: sample(name, 3400, false) };
  return () => { if (prepared?.name === name) prepared = undefined; };
}

export function scatterTitle(opening: HTMLElement, lite: boolean) {
  const name = opening.querySelector<HTMLElement>(".so-name")!;
  const rect = name.getBoundingClientRect();
  const cloud = prepared?.name === name ? prepared.cloud : sample(name, lite ? 1400 : 3400, false);
  const layer = document.createElement("canvas");
  const ratio = Math.min(devicePixelRatio, lite ? 1 : 1.4, 1920 / innerWidth);
  layer.width = innerWidth * ratio;
  layer.height = innerHeight * .58 * ratio;
  layer.style.cssText = "position:absolute;inset:0;width:100%;height:58%;z-index:6;pointer-events:none";
  const ctx = layer.getContext("2d");
  if (!ctx) return;
  ctx.scale(ratio, ratio);
  opening.append(layer);
  const count = lite ? 1300 : 3200;
  const dust = Array.from({ length: count }, (_, i) => {
    const k = 2 * Math.floor(i / count * cloud.length / 2);
    const u = cloud[k], v = cloud[k+1];
    const depth = Math.random();
    return {
      x: rect.x + (.5 + u) * rect.width, y: rect.y + (.5 + v) * rect.height,
      vx: (u + Math.random() - .5) * Math.min(rect.width * .6, 430),
      vy: v * rect.height + (Math.random() - .65) * 135,
      delay: .25 * (1 - Math.abs(u) * 2) + depth * .14, depth,
    };
  });
  return {
    draw(progress: number) {
      ctx.clearRect(0, 0, layer.width, layer.height);
      ctx.fillStyle = "#ff2438";
      for (const { x, y, vx, vy, delay, depth } of dust) {
        const t = clamp((progress-delay)/(1-delay));
        if (!t || t >= 1) continue;
        const r = .6 + depth * (1 + 2*t*t);
        ctx.globalAlpha = Math.min(1, 6*t) * (1-t) ** 1.6;
        ctx.fillRect(x + vx*t*t + t*12*Math.sin(depth*42+t*4), y + vy*t*t - t*10, r, r);
      }
    },
    dispose() { layer.remove(); layer.width = layer.height = 1; },
  };
}
