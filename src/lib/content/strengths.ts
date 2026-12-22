import { parseHeadingSegments, type HeadingSegment } from "./text";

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
): StrengthCardData {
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
