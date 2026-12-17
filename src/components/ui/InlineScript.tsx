"use client";

/**
 * Inline script that runs synchronously during HTML parsing (before first paint).
 * Pattern from the Next.js "Preventing flash before hydration" guide: text/plain on the
 * client avoids React's dev warning; suppressHydrationWarning accepts the type mismatch.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
