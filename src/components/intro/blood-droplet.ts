import { palette, redLight, redShade } from "@/data/theme";

type Brush = CanvasRenderingContext2D;

const tau = Math.PI * 2;
export function smooth(t: number) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

function oval(c: Brush, x: number, y: number, rx: number, ry: number, paint: string | CanvasGradient, angle = 0) {
  c.fillStyle = paint;
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, tau);
  c.fill();
}

// All distances are expressed in drop radii. Let the body narrow as the neck
// stretches, then flatten it against the surface in the last few milliseconds.
function fall(c: Brush, t: number, distance: number) {
  const u = t / 2;
  const squash = smooth((u - 0.982) / 0.018);
  const stretch = 1.13 + 0.31 * u + 0.068 * Math.sin(14 * u) - 0.46 * squash;
  const neck = 2.32 + 0.98 * u + 0.16 * Math.sin(9 * u) - 1.56 * squash;
  const drift = 0.075 * Math.sin(7.5 * u);
  const bottom = distance * (u * u - 1);
  const shape = new Path2D();
  shape.moveTo(drift, -neck);
  shape.bezierCurveTo(drift - 0.085, -1.25, -1.04, -0.89, -0.97, 0.05);
  shape.bezierCurveTo(-0.9, 1.34, 0.94, 1.3, 0.97, 0.04);
  shape.bezierCurveTo(1, -0.88, drift + 0.1, -1.36, drift, -neck);
  c.save();
  c.translate(0, bottom - stretch);
  c.scale(1 / Math.sqrt(stretch), stretch);

  // Short shutter trail, kept behind the moving silhouette.
  for (let k = 4; k > 0; k--) {
    c.save();
    c.translate(0, -k * u * distance * 0.003 / stretch);
    c.fillStyle = redLight(0.046);
    c.fill(shape);
    c.restore();
  }
  const body = c.createRadialGradient(-0.45, -0.44, 0, 0.04, -0.08, 1.13);
  body.addColorStop(0, redShade(0.79));
  body.addColorStop(0.26, redShade(0.45));
  body.addColorStop(0.65, redShade(0.10));
  body.addColorStop(0.8, redShade(0.24));
  body.addColorStop(0.93, redShade(0.84));
  body.addColorStop(1, redShade(0.51));
  c.fillStyle = body;
  c.fill(shape);
  c.clip(shape);

  const tail = c.createLinearGradient(0, -neck, 0, -0.44);
  tail.addColorStop(0, redShade(0.10));
  tail.addColorStop(0.53, redShade(0.38));
  tail.addColorStop(1, redLight(0));
  c.fillStyle = tail;
  c.fillRect(-1, -neck, 2, neck);
  c.lineWidth = 0.08;
  c.strokeStyle = redLight(0.55);
  c.stroke(shape);

  // Reflections of a long softbox and the narrow rim light across the bulb.
  const glint = c.createRadialGradient(-0.54, -0.47, 0, -0.54, -0.47, 0.42);
  glint.addColorStop(0, redLight(0.61));
  glint.addColorStop(1, redLight(0));
  oval(c, -0.54, -0.47, 0.43, 0.44, glint);
  oval(c, -0.54, -0.47, 0.065, 0.226, palette.text + "de", 0.41);
  oval(c, -0.67, -0.16, 0.032, 0.065, palette.text + "cf", 0.25);
  oval(c, 0.76, 0.12, 0.036, 0.23, palette.text + "85", 0.24);
  c.beginPath();
  c.moveTo(-0.63, 0.52);
  c.bezierCurveTo(-0.36, 0.91, 0.23, 0.98, 0.6, 0.63);
  c.bezierCurveTo(0.22, 0.84, -0.19, 0.7, -0.63, 0.52);
  c.fillStyle = redLight(0.77);
  c.fill();
  c.restore();
}

// Project the front and back lips of the same expanding sheet. A few
// unequal crests stretch into beads before the sheet folds into the pool.
function crown(c: Brush, age: number, spread: number) {
  if (age <= 0 || age >= 0.29) return;
  const lift = Math.sin(Math.PI * (age / 0.29) ** 0.73);
  const wet = c.createLinearGradient(0, -1.75 * lift, 0, 0.32);
  wet.addColorStop(0, palette.red);
  wet.addColorStop(0.39, redShade(0.57));
  wet.addColorStop(0.78, redShade(0.21));
  wet.addColorStop(1, redShade(0.65));
  for (const face of [-1, 1]) {
    const lip = new Path2D();
    const base = spread * 0.8;
    for (let k = 0; k <= 96; k++) {
      const a = face * k * Math.PI / 96;
      const ridge = 0.5 + 0.5 * Math.cos(9 * a + 1.2 * Math.sin(5 * a) + age * 3);
      const peak = ridge ** 6 * (0.87 + 0.38 * Math.sin(4 * a + 0.5));
      const h = lift * (0.36 + 0.19 * Math.cos(3 * a) + 0.12 * ridge + peak);
      const x = (base + 0.79 * h) * Math.cos(a);
      const y = base * 0.14 * Math.sin(a) - h;
      lip.lineTo(x, y);
    }
    c.lineWidth = 0.048;
    c.strokeStyle = face < 0 ? redShade(0.82) : redLight(0.7);
    c.stroke(lip);
    lip.lineTo(-base, 0);
    lip.bezierCurveTo(-base, face * 0.31, base, face * 0.31, base, 0);
    c.fillStyle = wet;
    c.fill(lip);
  }
}

function impact(c: Brush, age: number) {
  c.save();
  c.globalAlpha = 1 - smooth((age - 0.56) / 0.42);
  // Concentric capillary waves lose contrast as they spread.
  for (const delay of [0, 0.085]) {
    const v = age - delay;
    if (v <= 0 || v >= 0.68) continue;
    const r = Math.sqrt(v) * 12;
    c.lineWidth = 0.055;
    c.strokeStyle = redLight(0.59 * (1 - smooth(v / 0.68)));
    c.beginPath();
    c.ellipse(0, 0.05, r, r * 0.135, 0, 0, tau);
    c.stroke();
  }

  const spread = 1 + 2.1 * Math.sin(Math.PI * Math.min(1, age / 0.46)) ** 0.72;
  const height = 0.57 + 0.45 * Math.exp(-age * 21) - 0.22 * (spread - 1);
  const wet = c.createLinearGradient(0, -height, 0, height);
  wet.addColorStop(0, palette.red);
  wet.addColorStop(0.24, redShade(0.51));
  wet.addColorStop(0.72, redShade(0.23));
  wet.addColorStop(1, redShade(0.67));
  oval(c, 0, -height * 0.22, spread, height, wet);
  oval(c, -spread * 0.38, -height * 0.88, spread * 0.22, 0.035, palette.text + "cc", -0.044);

  crown(c, age, spread);
  for (let i = 1; i <= 16; i++) {
    const direction = Math.cos(i * 2.4);
    const v = age - 0.006 * (i % 5);
    const vx = direction * (11 + 8 * Math.abs(Math.cos(i * 4.65)));
    const vy = 9 + 12 * Math.abs(Math.sin(i * 7.7));
    const y = v * (46 * v - vy);
    if (v <= 0 || y > 0) continue;
    const x = direction * 1.05 + v * vx;
    const radius = 0.032 + (i % 4) * 0.019;
    oval(c, x, y, radius, radius * 1.8, redShade(0.75), Math.atan2(-vx, 92 * v - vy));
    oval(c, x - radius * 0.25, y - radius * 0.42, radius * 0.34, radius * 0.34, palette.text + "9c");
  }
  c.restore();
}

export function drawDroplet(c: Brush, t: number, x: number, floor: number, radius: number) {
  c.save();
  c.translate(x, floor);
  c.scale(radius, radius);
  const light = smooth((t - 1.46) / 0.54) * (1 - smooth((t - 2.3) / 0.66));
  if (light > 0) {
    c.save();
    c.globalAlpha = light;
    c.scale(1, 0.17);
    const reflection = c.createRadialGradient(0, 0, 0, 0, 0, 9);
    reflection.addColorStop(0, redLight(0.4));
    reflection.addColorStop(0.34, redLight(0.15));
    reflection.addColorStop(1, redLight(0));
    oval(c, 0, 0, 9, 9, reflection);
    c.restore();
  }
  if (t < 2) fall(c, t, floor / radius);
  else impact(c, t - 2);
  c.restore();
}
