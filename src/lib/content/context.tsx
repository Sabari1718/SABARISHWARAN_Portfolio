"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { createEvidence, type EvidenceLookup } from "./evidence";
import type { SiteContent } from "./types";

/* The published (or previewed) site content, handed from the server layout to every client component. */

const ContentContext = createContext<SiteContent | null>(null);
/** For components that also render outside the public site (they read it with useContext and handle null). */
export const ContentContextOptional = ContentContext;

export function ContentProvider({ value, children }: { value: SiteContent; children: ReactNode }) {
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent(): SiteContent {
  const content = useContext(ContentContext);
  if (!content) throw new Error("useContent() must be used inside <ContentProvider>.");
  return content;
}

/** Where each technology is used (projects and roles), computed once per content version. */
export function useEvidence(): EvidenceLookup {
  const content = useContent();
  return useMemo(() => createEvidence(content), [content]);
}
