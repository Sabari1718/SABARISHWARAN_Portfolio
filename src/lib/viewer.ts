"use client";

import { useSyncExternalStore } from "react";
import { GATE_EVENT, GATE_SESSION_KEY, PROFILE_EVENT, PROFILE_STORAGE_KEY, PROFILES_HASH, STAGE_KEY } from "./intro";

/* ---------- the "Who's exploring?" gate (html[data-gate]) ---------- */

function subscribeGate(cb: () => void) {
  window.addEventListener(GATE_EVENT, cb);
  return () => window.removeEventListener(GATE_EVENT, cb);
}

/** True while the profile gate is showing and waiting for a choice (false once it starts zooming away). */
export function useGateOpen() {
  return useSyncExternalStore(
    subscribeGate,
    () => document.documentElement.getAttribute("data-gate") === "open",
    () => false,
  );
}

/** Whether this page pushed the current "#profiles" history entry (then closing the screen = going Back). */
let pushedProfilesEntry = false;

/** Keep Back available during the camera move, without waking the page
 * beneath it before the already-mounted profile screen is in place. */
export function pushProfilesEntry() {
  if (window.location.hash === PROFILES_HASH) return;
  window.history.pushState({ [STAGE_KEY]: "profiles" }, "", `${window.location.pathname}${window.location.search}${PROFILES_HASH}`);
  pushedProfilesEntry = true;
}

/**
 * Shows the profile screen (PLAY, "Change profile"). By default it becomes its own history entry
 * (…#profiles), so the browser's Back button closes it again.
 */
export function openGate({ push = true }: { push?: boolean } = {}) {
  if (push) pushProfilesEntry();
  document.documentElement.setAttribute("data-gate", "open");
  window.dispatchEvent(new Event(GATE_EVENT));
}

/** Hide the screen without choosing (Back button); the visit's choice state is left untouched. */
export function hideGate() {
  document.documentElement.removeAttribute("data-gate");
  window.dispatchEvent(new Event(GATE_EVENT));
}

/** Close / Esc on a reopened screen: step back off the "#profiles" entry, or just drop the hash. */
export function dismissGate() {
  if (window.location.hash === PROFILES_HASH && pushedProfilesEntry) {
    pushedProfilesEntry = false;
    window.history.back(); // the popstate handler (SeriesOpening) hides the screen
    return;
  }
  if (window.location.hash === PROFILES_HASH) {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }
  closeGate();
}

/** A profile was chosen: the "#profiles" entry is being replaced by the start section, so Back skips past it. */
export function consumeProfilesEntry() {
  pushedProfilesEntry = false;
}

function rememberChoice() {
  try {
    sessionStorage.setItem(GATE_SESSION_KEY, "1");
  } catch {}
}

/** The gate stays painted (html[data-gate="leaving"]) while it animates out, but the site is live again. */
export function beginGateExit() {
  document.documentElement.setAttribute("data-gate", "leaving");
  rememberChoice();
  window.dispatchEvent(new Event(GATE_EVENT));
}

export function closeGate() {
  document.documentElement.removeAttribute("data-gate");
  rememberChoice();
  window.dispatchEvent(new Event(GATE_EVENT));
}

/* ---------- the chosen viewer profile (localStorage) ---------- */

/** The stored profile key (validated against the published profiles by the components that use it). */
function readViewer(): string | null {
  try {
    const id = localStorage.getItem(PROFILE_STORAGE_KEY);
    return id && /^[a-z0-9-]{1,40}$/i.test(id) ? id : null;
  } catch {
    return null;
  }
}

function subscribeViewer(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === PROFILE_STORAGE_KEY && cb();
  window.addEventListener(PROFILE_EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(PROFILE_EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** The last chosen profile, or null (server render, first visit, storage blocked). */
export function useViewerId(): string | null {
  return useSyncExternalStore(subscribeViewer, readViewer, () => null);
}

export function setViewer(id: string) {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, id);
  } catch {}
  window.dispatchEvent(new Event(PROFILE_EVENT));
}

/** True when a profile was already chosen this visit, i.e. the gate was reopened with "Change profile" (it can be dismissed). */
export function useGateDismissible() {
  return useSyncExternalStore(
    subscribeGate,
    () => {
      try {
        return sessionStorage.getItem(GATE_SESSION_KEY) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );
}
