"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const MIN_GAP = 60_000; // never ask more than once a minute
const WHILE_VISIBLE = 5 * 60_000; // a slow check while the tab stays open and visible

/**
 * Keeps an open tab in step with the CMS: when the visitor comes back to the tab (or every few minutes while it is
 * visible) it asks for the live version number, and if something newer was published it refreshes the server-rendered
 * content in place. router.refresh() keeps client state, so the opening, cursor and scroll position are not reset.
 */
export function ContentVersionWatcher({ version }: { version: number }) {
  const router = useRouter();

  useEffect(() => {
    let last = Date.now();
    let busy = false;
    const check = async () => {
      if (busy || document.visibilityState !== "visible" || Date.now() - last < MIN_GAP) return;
      busy = true;
      last = Date.now();
      try {
        const res = await fetch("/api/content-version", { cache: "no-store" });
        if (!res.ok) return;
        const { version: live } = (await res.json()) as { version?: unknown };
        if (typeof live === "number" && live > version) router.refresh();
      } catch {
        // offline or the server is busy: try again on the next visit to the tab
      } finally {
        busy = false;
      }
    };
    const timer = window.setInterval(check, WHILE_VISIBLE);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [version, router]);

  return null;
}
