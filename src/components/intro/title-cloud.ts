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

// Release the same contour samples on PLAY. SplitText already supplies
// measured character boxes for the two much smaller lines of type.
export function scatterTitle(opening: HTMLElement, lite: boolean) {
  const name = opening.querySelector<HTMLElement>(".so-name")!;
  const rect = name.getBoundingClientRect();
  const count = lite ? 1200 : 3400;
  const cloud = sample(name, count, false);
  const chars = Array.from(opening.querySelectorAll(".so-rc"), el => el.getBoundingClientRect());
  const layer = document.createElement("canvas");
  layer.width = innerWidth;
  layer.height = Math.ceil(innerHeight * .56);
  layer.style.cssText = "position:absolute;top:0;left:0;z-index:6;pointer-events:none";
  const ctx = layer.getContext("2d")!;
  const parts = Array.from({length:count + chars.length * 12}, (_, i) => {
    const box = chars[Math.floor((i - count) / 12)];
    return {
      x: box ? box.x + box.width*Math.random() : rect.x + (cloud[2*i]+.5)*rect.width,
      y: box ? box.y + box.height*Math.random() : rect.y + (cloud[2*i+1]+.5)*rect.height,
      seed: Math.random(), delay: Math.random()*.23,
    };
  });
  opening.append(layer);
  let frame = 0;
  const start = performance.now();
  const draw = (now: number) => {
    const time = (now-start)/710;
    ctx.clearRect(0,0,layer.width,layer.height);
    if (time >= 1) return;
    ctx.fillStyle = "#ff2438";
    parts.forEach(({x,y,seed,delay},i) => {
      if (i === count) ctx.fillStyle = "#e6d6c9";
      const t = clamp((time-delay)*1.35);
      if (!t || t >= 1) return;
      ctx.globalAlpha = Math.sin(t*Math.PI)*.85;
      ctx.fillRect(x + t*(Math.sin(17*seed)*42 + 64*t), y - t*t*(38+160*seed), 1+seed, 1+seed);
    });
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(frame); layer.remove(); };
}
