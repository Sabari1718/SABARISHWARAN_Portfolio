import type { HeadingSegment } from "./text";

export type CoreStackTextColor = "white" | "red" | "muted";
export type CoreStackHeadingColor = "white" | "red";

/** A heading part: white or brand red, optionally an exact HEX colour and weight (as every segmented heading). */
export type CoreStackSegment = HeadingSegment;

/** "manual" (or absent, as on every stat saved before) = the value as typed, never recalculated. */
export type CoreStackStatSource = "manual" | "roles" | "projects" | "play";

export interface CoreStackStat {
  id: string;
  value: string;
  label: string;
  valueColor: CoreStackHeadingColor;
  labelColor: CoreStackTextColor;
  enabled: boolean;
  /** automatic: counted from the roles and projects that use the first core technology */
  source?: CoreStackStatSource;
}

export const CORE_STAT_SOURCES: { value: CoreStackStatSource; label: string }[] = [
  { value: "manual", label: "My own value" },
  { value: "roles", label: "Automatic — roles using the core stack" },
  { value: "projects", label: "Automatic — projects using the core stack" },
  { value: "play", label: "Automatic — of those, live on Google Play" },
];

export interface CoreStackTech {
  id: string;
  name: string;
  icon: string;
}

export interface CoreStackProject {
  id: string;
  title: string;
  status: string;
  enabled: boolean;
}

export interface CoreStackConfig {
  enabled: boolean;
  label: string;
  labelColor: CoreStackTextColor;
  headingSegments: CoreStackSegment[];
  description: string;
  descriptionColor: CoreStackTextColor;
  technologies: CoreStackTech[];
  innerOrbit: string[];
  outerOrbit: string[];
  stats: CoreStackStat[];
  projects: CoreStackProject[];
}

export function coreStackColorClass(color: CoreStackTextColor | undefined, fallback: string): string {
  if (color === "white") return "text-white";
  if (color === "red") return "text-accent-2";
  if (color === "muted") return "text-muted";
  return fallback;
}

export function parseCoreStackConfig(rawJson: string | undefined | null, fallback: CoreStackConfig): CoreStackConfig {
  if (!rawJson || !rawJson.trim().startsWith("{")) return fallback;
  try {
    const parsed = JSON.parse(rawJson) as Partial<CoreStackConfig>;
    return {
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : fallback.enabled,
      label: typeof parsed.label === "string" ? parsed.label : fallback.label,
      labelColor: parsed.labelColor === "white" || parsed.labelColor === "red" || parsed.labelColor === "muted" ? parsed.labelColor : fallback.labelColor,
      headingSegments: Array.isArray(parsed.headingSegments) && parsed.headingSegments.length > 0 ? parsed.headingSegments : fallback.headingSegments,
      description: typeof parsed.description === "string" ? parsed.description : fallback.description,
      descriptionColor:
        parsed.descriptionColor === "white" || parsed.descriptionColor === "red" || parsed.descriptionColor === "muted"
          ? parsed.descriptionColor
          : fallback.descriptionColor,
      technologies: Array.isArray(parsed.technologies) && parsed.technologies.length > 0 ? parsed.technologies : fallback.technologies,
      innerOrbit: Array.isArray(parsed.innerOrbit) ? parsed.innerOrbit : fallback.innerOrbit,
      outerOrbit: Array.isArray(parsed.outerOrbit) ? parsed.outerOrbit : fallback.outerOrbit,
      stats: Array.isArray(parsed.stats) ? parsed.stats : fallback.stats,
      projects: Array.isArray(parsed.projects) ? parsed.projects : fallback.projects,
    };
  } catch {
    return fallback;
  }
}
