import type { Metadata } from "next";

/* The admin panel (/admin): sign-in page and the protected panel ((panel)/layout.tsx). Never indexed. */

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · SABARI CMS" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "same-origin",
};

export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
