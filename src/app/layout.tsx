import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Inter } from "next/font/google";
import "./globals.css";
import { palette, themeCssVars } from "@/data/theme";
import { siteUrl } from "@/lib/utils";

/*
 * The document shell shared by the public site (app/(site)/layout.tsx: opening, profile screen, navigation, footer,
 * content from the CMS) and the admin panel (app/admin/layout.tsx).
 */

/** Body copy, navigation, buttons, labels. */
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });
/** Condensed display face: the name, wordmark, section titles, card titles. */
const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
};

export const viewport: Viewport = {
  themeColor: palette.ink,
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${bebas.variable}`} style={themeCssVars} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
