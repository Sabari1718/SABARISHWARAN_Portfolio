import { hasExplicitSegments, parseHeadingSegments, type HeadingSegment } from "./text";

/*
 * WHAT I BRING cards. A card's words come from its row (admin → Skills → What I Bring): the title (with coloured
 * parts), the supporting line (description, with tokens), and `details` — the small label, the main paragraph, the app
 * badges and the words inside its animated picture. Anything not set keeps the original wording below. No zod here:
 * this file is part of the visitor's bundle (the schema is in strength-config.ts).
 */

/** The animated picture a card shows when none is chosen: guessed from its title. */
export function strengthVisual(text: string): string {
  if (/flutter/i.test(text)) return "app";
  if (/\brest\b|\bapi\b/i.test(text)) return "api";
  if (/jwt|authentication/i.test(text)) return "jwt";
  if (/state/i.test(text)) return "state";
  if (/database/i.test(text)) return "db";
  if (/bug|debug/i.test(text)) return "debug";
  if (/test/i.test(text)) return "testing";
  if (/google play|publish/i.test(text)) return "play";
  return "other";
}

export type StrengthBadgeMode = "auto" | "manual" | "none";

/** Card details as stored ({} = the original card). An absent text = the original; "" = left out on purpose. */
export interface StrengthDetails {
  label?: string;
  main?: string;
  showSupporting?: boolean;
  badges?: StrengthBadgeMode;
  apps?: StrengthBadge[];
  /** words inside the animated picture, by key (see PICTURE_TEXT); empty = the original */
  picture?: Record<string, string>;
}

/** The words inside each animated picture that the owner can change: [key, what it is, original text]. */
export const PICTURE_TEXT: Record<string, readonly (readonly [string, string, string])[]> = {
  play: [
    ["stage1", "Step 1", "Build"],
    ["log1", "Step 1 — status line", "flutter build appbundle --release"],
    ["stage2", "Step 2", "Sign"],
    ["log2", "Step 2 — status line", "Signing the bundle with the upload key"],
    ["stage3", "Step 3", "Upload"],
    ["log3", "Step 3 — status line", "Uploading app-release.aab to Play Console"],
    ["stage4", "Step 4", "Review"],
    ["log4", "Step 4 — status line", "Google Play review in progress"],
    ["stage5", "Step 5", "Live"],
    ["log5", "Step 5 — status line", "Live on Google Play"],
    ["install", "Store button once live", "Install"],
    ["pending", "Store button before", "Pending"],
  ],
  testing: [
    ["head", "Title", "Test run"],
    ["t1", "Check 1", "App functionality"],
    ["s1", "Check 1 — detail", "Core flows work end to end"],
    ["t2", "Check 2", "API responses"],
    ["s2", "Check 2 — detail", "Status codes and payloads verified"],
    ["t3", "Check 3", "UI behaviour"],
    ["s3", "Check 3 — detail", "Loading, error and empty states"],
    ["passed", "State: passed", "Passed"],
    ["running", "State: running", "Running"],
    ["queued", "State: queued", "Queued"],
    ["done", "Closing line", "All checks passed"],
  ],
};

/** The words of one picture: the owner's text where given, otherwise the original. */
export function pictureText(kind: string, picture: Record<string, string> | undefined): (key: string) => string {
  const defaults = Object.fromEntries((PICTURE_TEXT[kind] ?? []).map(([k, , text]) => [k, text]));
  return (key) => picture?.[key]?.trim() || defaults[key] || "";
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);

/** Stored details (any JSON) → clean details; unknown or broken values are left out (= the original). */
export function readStrengthDetails(raw: unknown): StrengthDetails {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const r = raw as Record<string, unknown>;
  const out: StrengthDetails = {};
  const label = str(r.label, 60);
  if (label !== undefined) out.label = label;
  const main = str(r.main, 600);
  if (main !== undefined) out.main = main;
  if (typeof r.showSupporting === "boolean") out.showSupporting = r.showSupporting;
  if (r.badges === "auto" || r.badges === "manual" || r.badges === "none") out.badges = r.badges;
  if (Array.isArray(r.apps))
    out.apps = r.apps
      .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === "object" && typeof (a as { title?: unknown }).title === "string"))
      .slice(0, 12)
      .map((a, i) => ({ id: str(a.id, 40) || `app-${i}`, title: String(a.title).slice(0, 60), status: str(a.status, 80) ?? "" }))
      .filter((a) => a.title.trim());
  if (r.picture && typeof r.picture === "object" && !Array.isArray(r.picture)) {
    const picture: Record<string, string> = {};
    for (const [k, v] of Object.entries(r.picture as Record<string, unknown>)) if (typeof v === "string" && v.trim() && k.length <= 20) picture[k] = v.slice(0, 120);
    if (Object.keys(picture).length) out.picture = picture;
  }
  return out;
}

export interface StrengthBadge {
  id: string;
  title: string;
  status: string;
}

export interface StrengthCardData {
  mainDescription: string;
  supportingDescription: string;
  showSupporting: boolean;
  label: string;
  headingSegments: HeadingSegment[];
  badges: StrengthBadge[];
}

export const DEFAULT_STRENGTH_COPY: Record<string, { title: string; main: string; supporting: string }> = {
  app: {
    title: "Flutter Application Development",
    main: "Developing cross-platform mobile applications using Flutter and Dart, with scalable architecture, reusable components, and responsive interfaces.",
    supporting: "Hands-on experience building and publishing production-ready Flutter applications.",
  },
  api: {
    title: "REST API Integration",
    main: "Integrating RESTful APIs with efficient data handling, secure communication, and structured error management.",
    supporting: "Experienced in GET, POST, PUT, and DELETE operations with dynamic data integration.",
  },
  jwt: {
    title: "Authentication & JWT",
    main: "Implementing secure authentication, JWT-based authorization, session management, and automatic token refresh.",
    supporting: "Experience with biometric authentication, secure token storage, and two-factor authentication.",
  },
  state: {
    title: "State Management — Riverpod, GetX, BLoC",
    main: "Building scalable and maintainable applications using Riverpod, GetX, and BLoC.",
    supporting: "Reactive UI updates, efficient state handling, and separation of business logic.",
  },
  db: {
    title: "Database Integration",
    main: "Integrating databases to support reliable data storage, retrieval, and synchronization.",
    supporting: "Hands-on experience with MongoDB, Firebase, PostgreSQL, and SQLite.",
  },
  debug: {
    title: "Bug Fixing & Production Debugging",
    main: "Identifying and resolving complex application issues through systematic debugging, performance optimization, and root cause analysis.",
    supporting: "Hands-on experience resolving production issues and improving application stability at Circuit Point and Rabbit QR.",
  },
  testing: {
    title: "Application Testing",
    main: "Validating application functionality, API integrations, and user interface behavior to ensure reliable and consistent performance.",
    supporting: "Testing authentication flows, API responses, edge cases, loading states, and error handling.",
  },
  play: {
    title: "Android Publishing on Google Play",
    main: "Managing Android application releases, including production builds, app signing, Play Console configuration, and Google Play publishing.",
    supporting: "Hands-on experience publishing and maintaining production applications on Google Play.",
  },
};

export function parseStrengthCard(
  title: string,
  description: string,
  visual: string,
  category?: string,
  defaultFeatureLabel = false,
  accent = "",
  details: StrengthDetails = {},
): StrengthCardData {
  const card = parseStoredCard(title, description, visual, category, defaultFeatureLabel);
  // the newer fields win over the older ways of storing the same thing
  if (hasExplicitSegments(accent)) card.headingSegments = parseHeadingSegments(title, accent);
  if (details.label !== undefined) card.label = details.label;
  if (details.main !== undefined) card.mainDescription = details.main;
  if (details.showSupporting !== undefined) card.showSupporting = details.showSupporting;
  if (details.badges === "manual") card.badges = details.apps ?? [];
  return card;
}

/** The card as stored before `details` existed: plain text (the supporting line) or the JSON of the earlier editor. */
function parseStoredCard(title: string, description: string, visual: string, category: string | undefined, defaultFeatureLabel: boolean): StrengthCardData {
  const defaults = DEFAULT_STRENGTH_COPY[visual];
  const fallbackMain = defaults?.main ?? "";
  const fallbackSupporting = defaults?.supporting ?? "";
  const fallbackLabel = defaultFeatureLabel ? "Core strength" : "";

  const raw = (description ?? "").trim();
  if (raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as Partial<StrengthCardData> & { headingAccent?: string };
      const segments =
        Array.isArray(parsed.headingSegments) && parsed.headingSegments.length > 0
          ? parsed.headingSegments
          : parseHeadingSegments(title, category);
      return {
        mainDescription: typeof parsed.mainDescription === "string" ? parsed.mainDescription : fallbackMain,
        supportingDescription: typeof parsed.supportingDescription === "string" ? parsed.supportingDescription : fallbackSupporting,
        showSupporting: typeof parsed.showSupporting === "boolean" ? parsed.showSupporting : true,
        label: typeof parsed.label === "string" ? parsed.label : fallbackLabel,
        headingSegments: segments,
        badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      };
    } catch {
      /* fall back to plain-text parsing */
    }
  }

  return {
    mainDescription: fallbackMain,
    supportingDescription: raw || fallbackSupporting,
    showSupporting: Boolean(raw || fallbackSupporting),
    label: fallbackLabel,
    headingSegments: parseHeadingSegments(title, category),
    badges: [],
  };
}

export function serializeStrengthCard(data: StrengthCardData): string {
  return JSON.stringify({
    mainDescription: data.mainDescription,
    supportingDescription: data.supportingDescription,
    showSupporting: data.showSupporting,
    label: data.label,
    headingSegments: data.headingSegments,
    badges: data.badges,
  });
}
