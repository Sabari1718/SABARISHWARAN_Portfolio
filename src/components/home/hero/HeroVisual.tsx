"use client";

import { useEffect } from "react";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/use-reduced-motion";

/*
 * Original cinematic hero artwork — a "planet-rise" digital environment.
 * A dark sphere lit by a red rim light, a slowly turning wireframe, orbit rings whose nodes pass
 * in front of and behind the sphere, and a few network arcs pulsing between surface points.
 * Pure SVG, no photos or stock imagery. Motion is transform/opacity/SMIL only, and switches off with
 * prefers-reduced-motion.
 */

const CX = 520;
const CY = 600;
const R = 330;
const TILT = -16;

/** Deterministic star field (same on server and client, so no hydration mismatch). */
const stars = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: 70 }, (_, i) => {
    const x = rnd() * 1000;
    const y = rnd() * 1000;
    const r = 0.6 + rnd() * 1.4;
    const o = 0.12 + rnd() * 0.5;
    return { x: +x.toFixed(1), y: +y.toFixed(1), r: +r.toFixed(2), o: +o.toFixed(2), twinkle: i % 9 === 0 };
  }).filter((s) => Math.hypot(s.x - CX, s.y - CY) > R + 12);
})();

/** rx of a meridian as the globe turns: R·|sin φ| sampled every 15°. */
const meridianValues = Array.from({ length: 13 }, (_, i) => (R * Math.abs(Math.sin((i * 15 * Math.PI) / 180))).toFixed(1)).join(";");
const MERIDIANS = 6;
const SPIN_S = 60;

const parallels = [-0.62, -0.32, 0, 0.32, 0.62].map((t) => {
  const y = CY + R * t;
  const half = R * Math.sqrt(1 - t * t);
  return { y, rx: half, ry: half * 0.16 };
});

const orbits = [
  { rx: 470, ry: 118, dur: 22, width: 1.2, opacity: 0.32, nodes: [0, 11] },
  { rx: 395, ry: 90, dur: 30, width: 1, opacity: 0.2, nodes: [6] },
  { rx: 575, ry: 160, dur: 44, width: 1, opacity: 0.12, nodes: [20], dashed: true },
];

const ellipsePath = (rx: number, ry: number) =>
  `M ${CX - rx} ${CY} a ${rx} ${ry} 0 1 0 ${2 * rx} 0 a ${rx} ${ry} 0 1 0 ${-2 * rx} 0`;

/** Surface points (angles on the sphere disc) joined by glowing arcs. */
const surface = [
  { x: CX - 170, y: CY - 200 },
  { x: CX + 40, y: CY - 285 },
  { x: CX - 255, y: CY - 40 },
  { x: CX + 175, y: CY - 165 },
  { x: CX - 60, y: CY - 120 },
];
const arcs = [
  { from: 0, to: 1, lift: 90, delay: 0 },
  { from: 2, to: 0, lift: 70, delay: 1.6 },
  { from: 4, to: 3, lift: 80, delay: 3.1 },
];
const arcPath = (a: (typeof arcs)[number]) => {
  const p = surface[a.from];
  const q = surface[a.to];
  const mx = (p.x + q.x) / 2;
  const my = (p.y + q.y) / 2 - a.lift;
  return `M ${p.x} ${p.y} Q ${mx} ${my} ${q.x} ${q.y}`;
};

function useDepth(source: MotionValue<number>, amount: number) {
  return useTransform(source, [-1, 1], [-amount, amount]);
}

export function HeroVisual({ ready }: { ready: boolean }) {
  const reduce = usePrefersReducedMotion();
  const fine = useFinePointer();
  const animate = !reduce;

  // Pointer parallax: three depth planes (fine pointers only).
  const nx = useMotionValue(0);
  const ny = useMotionValue(0);
  const sx = useSpring(nx, { stiffness: 40, damping: 18, mass: 0.8 });
  const sy = useSpring(ny, { stiffness: 40, damping: 18, mass: 0.8 });
  const farX = useDepth(sx, -6);
  const farY = useDepth(sy, -4);
  const midX = useDepth(sx, -14);
  const midY = useDepth(sy, -9);
  const nearX = useDepth(sx, -26);
  const nearY = useDepth(sy, -15);

  useEffect(() => {
    if (!fine || reduce) return;
    const onMove = (e: PointerEvent) => {
      nx.set((e.clientX / window.innerWidth) * 2 - 1);
      ny.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [fine, reduce, nx, ny]);

  return (
    <motion.div
      aria-hidden="true"
      data-testid="hero-visual"
      initial={false}
      animate={ready ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.04 }}
      transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
      className="absolute inset-0"
    >
      {/* moving light behind the planet */}
      <div className="animate-drift absolute top-[8%] left-[18%] h-[55%] w-[55%] rounded-full bg-accent/[0.2] blur-[90px]" />
      <div className="animate-drift-slow absolute top-[30%] right-[4%] h-[40%] w-[38%] rounded-full bg-wine/[0.35] blur-[100px]" />

      <div className="hv-stage">
      <svg viewBox="0 0 1000 1000" className="hv-svg">
        <defs>
          <radialGradient id="hv-halo" cx={CX} cy={CY - 60} r={560} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="var(--brand-red)" stopOpacity="0.26" />
            <stop offset="0.55" stopColor="var(--color-wine)" stopOpacity="0.08" />
            <stop offset="1" stopColor="var(--color-wine)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hv-body" cx="0.38" cy="0.22" r="0.85">
            <stop offset="0" stopColor="color-mix(in srgb, var(--brand-red) 25%, black)" />
            <stop offset="0.42" stopColor="color-mix(in srgb, var(--brand-red) 10%, black)" />
            <stop offset="1" stopColor="#050505" />
          </radialGradient>
          <linearGradient id="hv-shade" x1="0.2" y1="0.1" x2="0.8" y2="1">
            <stop offset="0.35" stopColor="#050505" stopOpacity="0" />
            <stop offset="1" stopColor="#050505" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="hv-rim" x1={CX - R} y1={CY - R} x2={CX + R * 0.6} y2={CY + R * 0.4} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="var(--brand-red)" />
            <stop offset="0.35" stopColor="var(--brand-red)" />
            <stop offset="1" stopColor="var(--brand-red)" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="hv-atmo" cx={CX} cy={CY} r={R + 60} gradientUnits="userSpaceOnUse">
            <stop offset={(R - 6) / (R + 60)} stopColor="var(--brand-red)" stopOpacity="0" />
            <stop offset={(R + 2) / (R + 60)} stopColor="var(--brand-red)" stopOpacity="0.42" />
            <stop offset={(R + 22) / (R + 60)} stopColor="var(--brand-red)" stopOpacity="0.08" />
            <stop offset="1" stopColor="var(--brand-red)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hv-dir" x1={CX - R} y1={CY - R} x2={CX + R} y2={CY + R * 0.2} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0.25" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="hv-dir-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">
            <rect width="1000" height="1000" fill="url(#hv-dir)" />
          </mask>
          <linearGradient id="hv-wire" x1={CX - R} y1={CY - R} x2={CX + R} y2={CY + R} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="var(--brand-red)" stopOpacity="0.4" />
            <stop offset="0.55" stopColor="var(--brand-red)" stopOpacity="0.12" />
            <stop offset="1" stopColor="var(--brand-red)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hv-orbit" x1={CX - 600} y1="0" x2={CX + 600} y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="var(--brand-red)" stopOpacity="0" />
            <stop offset="0.3" stopColor="var(--brand-red)" />
            <stop offset="0.7" stopColor="var(--brand-red)" />
            <stop offset="1" stopColor="var(--brand-red)" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="hv-node" r="0.5">
            <stop offset="0" stopColor="var(--brand-white)" />
            <stop offset="0.3" stopColor="var(--brand-red)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--brand-red)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hv-flare" r="0.5">
            <stop offset="0" stopColor="var(--brand-white)" stopOpacity="0.6" />
            <stop offset="0.3" stopColor="var(--brand-red)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--brand-red)" stopOpacity="0" />
          </radialGradient>
          <clipPath id="hv-sphere">
            <circle cx={CX} cy={CY} r={R} />
          </clipPath>
          {/* in the tilted orbit frame: near half (front) and far half (back) */}
          <clipPath id="hv-front">
            <rect x="-1000" y={CY} width="3000" height="2000" />
          </clipPath>
          <clipPath id="hv-back">
            <rect x="-1000" y={CY - 2000} width="3000" height="2000" />
          </clipPath>
        </defs>

        {/* ---------- far plane: halo + stars ---------- */}
        <motion.g style={{ x: farX, y: farY }}>
          <rect width="1000" height="1000" fill="url(#hv-halo)" />
          {stars.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="var(--brand-red)"
              opacity={s.o}
              className={s.twinkle && animate ? "hv-twinkle" : undefined}
              style={s.twinkle ? { animationDelay: `${(i % 5) * 0.9}s` } : undefined}
            />
          ))}
        </motion.g>

        {/* ---------- mid plane: back orbits, sphere, wireframe, network ---------- */}
        <motion.g style={{ x: midX, y: midY }}>
          <g transform={`rotate(${TILT} ${CX} ${CY})`} clipPath="url(#hv-back)">
            <Orbits animate={animate} />
          </g>

          {/* atmosphere glow (directional) */}
          <circle cx={CX} cy={CY} r={R + 60} fill="url(#hv-atmo)" mask="url(#hv-dir-mask)" />

          {/* body */}
          <circle cx={CX} cy={CY} r={R} fill="url(#hv-body)" />

          {/* turning wireframe */}
          <g clipPath="url(#hv-sphere)">
            <g transform={`rotate(${TILT} ${CX} ${CY})`} stroke="url(#hv-wire)" strokeWidth="1" fill="none">
              {Array.from({ length: MERIDIANS }, (_, i) => {
                const phi = (i * 180) / MERIDIANS;
                const rx = R * Math.abs(Math.sin((phi * Math.PI) / 180));
                return (
                  <ellipse key={i} cx={CX} cy={CY} rx={rx.toFixed(1)} ry={R}>
                    {animate ? (
                      <animate
                        attributeName="rx"
                        values={meridianValues}
                        dur={`${SPIN_S}s`}
                        begin={`${-((phi / 180) * SPIN_S).toFixed(2)}s`}
                        repeatCount="indefinite"
                      />
                    ) : null}
                  </ellipse>
                );
              })}
              {parallels.map((p) => (
                <ellipse key={p.y} cx={CX} cy={p.y} rx={p.rx} ry={p.ry} />
              ))}
            </g>
          </g>

          {/* volume shading */}
          <circle cx={CX} cy={CY} r={R} fill="url(#hv-shade)" />

          {/* network arcs between surface points */}
          <g fill="none" strokeLinecap="round">
            {arcs.map((a, i) => (
              <g key={i}>
                <path d={arcPath(a)} stroke="var(--brand-red)" strokeOpacity="0.16" strokeWidth="1" />
                <path
                  d={arcPath(a)}
                  pathLength={1}
                  stroke="var(--brand-red)"
                  strokeWidth="1.6"
                  className={animate ? "hv-pulse" : undefined}
                  style={animate ? { animationDelay: `${a.delay}s` } : { opacity: 0 }}
                />
              </g>
            ))}
            {surface.map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r="2.4" fill="var(--brand-red)" />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="9"
                  fill="none"
                  stroke="var(--brand-red)"
                  strokeOpacity="0.5"
                  className={animate ? "hv-ping" : undefined}
                  style={animate ? { animationDelay: `${i * 0.8}s` } : { opacity: 0 }}
                />
              </g>
            ))}
          </g>

          {/* rim light */}
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="url(#hv-rim)" strokeWidth="2.2" />
          <ellipse
            cx={CX - R * 0.62}
            cy={CY - R * 0.79}
            rx="42"
            ry="13"
            transform={`rotate(-38 ${CX - R * 0.62} ${CY - R * 0.79})`}
            fill="url(#hv-flare)"
            className={animate ? "hv-flare" : undefined}
          />
        </motion.g>

        {/* ---------- near plane: front halves of the orbits ---------- */}
        <motion.g style={{ x: nearX, y: nearY }}>
          <g transform={`rotate(${TILT} ${CX} ${CY})`} clipPath="url(#hv-front)">
            <Orbits animate={animate} />
          </g>
        </motion.g>
      </svg>
      </div>
    </motion.div>
  );
}

function Orbits({ animate }: { animate: boolean }) {
  return (
    <>
      {orbits.map((o, oi) => (
        <g key={oi}>
          <ellipse
            cx={CX}
            cy={CY}
            rx={o.rx}
            ry={o.ry}
            fill="none"
            stroke="url(#hv-orbit)"
            strokeWidth={o.width}
            strokeOpacity={o.opacity}
            strokeDasharray={o.dashed ? "2 7" : undefined}
          />
          {o.nodes.map((offset, ni) => {
            // Static position for reduced motion / before SMIL starts: spread nodes around the ring.
            const t = (offset / o.dur) * Math.PI * 2;
            const sx = CX - o.rx * Math.cos(t);
            const sy = CY + o.ry * Math.sin(t);
            return (
              <g key={ni} transform={animate ? undefined : `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`}>
                <circle r="11" fill="url(#hv-node)" />
                <circle r="2.6" fill="var(--brand-white)" />
                {animate ? (
                  <animateMotion dur={`${o.dur}s`} begin={`${-offset}s`} repeatCount="indefinite" path={ellipsePath(o.rx, o.ry)} />
                ) : null}
              </g>
            );
          })}
        </g>
      ))}
    </>
  );
}
