import type { Education, Role } from "@/lib/types";

// Source: resume (public/resume/Sabarishwaran-S-Resume.pdf)
export const roles: Role[] = [
  {
    title: "Flutter Developer",
    company: "Circuit Point",
    location: "Coimbatore",
    period: "Apr 2026 – Present",
    current: true,
    type: "Full-time",
    highlights: [
      "Developed and integrated complete REST API flows (GET, POST, PUT, DELETE) for production mobile modules, with structured error handling and loading-state management.",
      "Implemented JWT-based authentication with secure token storage, session management and automatic token refresh.",
      "Built reactive Flutter UI components using GetX and BLoC, connecting backend data with responsive mobile interfaces.",
      "Independently handled feature development, API integration, debugging and production issue resolution in a live application.",
    ],
  },
  {
    title: "Flutter Developer",
    company: "Rabbit QR",
    location: "Coimbatore",
    period: "Feb 2026 – Mar 2026",
    type: "Full-time",
    highlights: [
      "Contributed to production Flutter applications with a strong focus on REST API integration and dynamic, data-driven UI.",
      "Implemented JSON parsing, API error handling, loading states and dynamic UI updates for reliable backend-to-mobile data flow.",
      "Fixed application bugs and enhanced existing features in a fast-paced live project environment.",
    ],
  },
  {
    title: "Flutter Developer Intern",
    company: "Glacier Technology",
    location: "Coimbatore",
    period: "Jun 2025 – Jan 2026",
    type: "Internship",
    highlights: [
      "Built cross-platform mobile applications using Flutter and Dart with responsive, reusable UI components.",
      "Integrated REST APIs and Firebase Authentication for secure login flows and dynamic application data.",
      "Recreated production-style UIs to sharpen Flutter UI development skills.",
      "Collaborated with the team to improve UI/UX, application performance and overall code quality.",
    ],
  },
];

/** Capability highlights shown alongside the timeline. */
export const capabilities = [
  "Flutter application development",
  "REST API integration",
  "Authentication & JWT",
  "State management — Riverpod, GetX, BLoC",
  "Database integration",
  "Bug fixing & production debugging",
  "Application testing",
  "Android publishing on Google Play",
];

export const education: Education[] = [
  {
    degree: "Master of Computer Applications (MCA)",
    institution: "Karpagam Academy of Higher Education",
    period: "Jun 2023 – May 2025",
    location: "Coimbatore",
    score: "CGPA 8.0",
  },
  {
    degree: "B.Sc. Computer Science",
    institution: "SNMV College of Arts & Science",
    period: "Jun 2020 – May 2023",
    location: "Coimbatore",
    score: "CGPA 7.6",
  },
];
