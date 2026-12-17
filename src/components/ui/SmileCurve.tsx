"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/*
 * The SABARI smile: an original tapered crescent (pointed at both ends, fullest just past the middle,
 * the right tip sitting slightly higher for a sense of forward motion). No arrowhead.
 *
 * It "draws" itself left to right: a thick stroke along the crescent's centre line is used as a mask
 * and its stroke-dashoffset is animated, so the filled, tapered shape is revealed like a pen stroke.
 */
const shapes = {
  /** Under the SABARI wordmark: bolder, compact. */
  mark: {
    viewBox: "0 0 300 48",
    fill: "M6 14 Q150 42 294 6 Q150 66 6 14 Z",
    guide: "M6 14 Q150 54 294 6",
    guideWidth: 36,
  },
  /** Under the hero name: long and hairline-thin. */
  line: {
    viewBox: "0 0 1000 72",
    fill: "M8 12 Q500 62 992 4 Q500 76 8 12 Z",
    guide: "M8 12 Q500 69 992 4",
    guideWidth: 26,
  },
} as const;

type Draw =
  /** CSS keyframe draw on first paint (works before hydration). Paused while the intro overlay shows when inside .wm-deferred. */
  | { mode: "intro" }
  /** Transition-driven draw: starts when `drawn` flips to true. */
  | { mode: "state"; drawn: boolean; delay?: number; duration?: number }
  | { mode: "static" };

interface SmileCurveProps {
  variant?: keyof typeof shapes;
  draw?: Draw;
  className?: string;
}

export function SmileCurve({ variant = "mark", draw = { mode: "intro" }, className }: SmileCurveProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const s = shapes[variant];
  const gradId = `smile-g-${id}`;
  const maskId = `smile-m-${id}`;
  const [, , w, h] = s.viewBox.split(" ").map(Number);

  const guideStyle =
    draw.mode === "state"
      ? {
          strokeDasharray: 1,
          strokeDashoffset: draw.drawn ? 0 : 1,
          transition: `stroke-dashoffset ${draw.duration ?? 1.1}s cubic-bezier(0.65, 0, 0.35, 1) ${draw.delay ?? 0}s`,
        }
      : undefined;

  return (
    <svg aria-hidden="true" viewBox={s.viewBox} preserveAspectRatio="none" fill="none" className={cn("overflow-visible", className)}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2={w} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8E0516" />
          <stop offset="0.55" stopColor="#E50924" />
          <stop offset="1" stopColor="#FF5566" />
        </linearGradient>
        <mask id={maskId} maskUnits="userSpaceOnUse" x={-20} y={-40} width={w + 40} height={h + 80}>
          <path
            d={s.guide}
            pathLength={1}
            stroke="#fff"
            strokeWidth={s.guideWidth}
            strokeLinecap="butt"
            className={draw.mode === "intro" ? "smile-draw" : undefined}
            style={guideStyle}
          />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <path
          d={s.fill}
          fill={`url(#${gradId})`}
          stroke={`url(#${gradId})`}
          strokeWidth={1.4}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}
