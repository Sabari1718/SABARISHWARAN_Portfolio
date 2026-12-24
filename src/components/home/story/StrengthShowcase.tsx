"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  Bell,
  Bug,
  Check,
  CircleCheck,
  CloudUpload,
  Compass,
  FileKey,
  Hammer,
  Heart,
  House,
  LoaderCircle,
  Lock,
  RefreshCw,
  ScanSearch,
  Search,
  Server,
  ShieldCheck,
  Smartphone,
  UserRound,
  X,
  Zap,
} from "lucide-react";
import { TechIcon } from "@/components/ui/TechIcon";
import { useContent, useEvidence } from "@/lib/content/context";
import { HeadingSegments } from "@/components/ui/HeadingSegments";
import { parseStrengthCard, pictureText } from "@/lib/content/strengths";
import type { ProjectContent, StrengthContent } from "@/lib/content/types";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { useTilt } from "@/lib/use-tilt";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;
type Vars = CSSProperties & Record<`--${string}`, string>;
type Kind = "app" | "api" | "jwt" | "state" | "db" | "debug" | "testing" | "play" | "other";

const KINDS: readonly Kind[] = ["app", "api", "jwt", "state", "db", "debug", "testing", "play", "other"];
/** The picture chosen for an item in the admin (or matched on its words when the item was imported); unknown → none. */
const kindOf = (visual: string): Kind => (KINDS.includes(visual as Kind) ? (visual as Kind) : "other");
const isLiveOnPlay = (status: string) => /google play/i.test(status) && /^live/i.test(status);

/** What each capability means, in Sabarishwaran's own words (the CMS line below it is the evidence). */
const MEANING: Partial<Record<Kind, string>> = {
  app: "Building responsive, modern Flutter applications using Dart: clean widget trees, polished screens and smooth animations.",
  api: "GET, POST, PUT and DELETE API integration, with structured error handling and loading states.",
  jwt: "Secure token storage, authentication, session management and automatic token refresh.",
  state: "Riverpod, GetX and BLoC, so every screen stays in step with its data.",
  db: "MongoDB and Firebase integration, connecting app screens to stored and synced data.",
  debug: "Debugging, resolving application issues and improving production stability.",
  testing: "Testing application functionality, API responses and UI behaviour.",
  play: "Building release versions and publishing Android applications on Google Play.",
};

/** Bento placement: two feature cards, three supporting tiles, two wide panels and a full-width release strip. */
const SPANS: Record<Kind, string> = {
  app: "md:col-span-2 lg:col-span-7",
  api: "md:col-span-2 lg:col-span-5",
  jwt: "lg:col-span-4",
  state: "lg:col-span-4",
  db: "md:col-span-2 lg:col-span-4",
  debug: "lg:col-span-6",
  testing: "lg:col-span-6",
  play: "md:col-span-2 lg:col-span-12",
  other: "lg:col-span-4",
};

/** Hide the CMS line when it only repeats the meaning above it. */
function addsEvidence(meaning: string | undefined, detail: string) {
  if (!detail) return false;
  if (!meaning) return true;
  const words = (s: string) => s.toLowerCase().match(/[a-z0-9]{4,}/g) ?? [];
  const have = new Set(words(meaning));
  const own = words(detail);
  if (!own.length) return false;
  return own.filter((w) => have.has(w)).length / own.length < 0.6;
}

/**
 * Steps through a sequence while the panel is on screen: returns the current step. Each step lasts `ms[i]`.
 * Off screen it holds; with reduced motion it rests on the last (finished) step.
 */
function useSequence(live: boolean, ms: readonly number[]) {
  const reduce = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!live || reduce) return;
    const t = window.setTimeout(() => setStep((s) => (s + 1) % ms.length), ms[step]);
    return () => window.clearTimeout(t);
  }, [live, reduce, step, ms]);
  return reduce ? ms.length - 1 : step;
}

/* ======================================================================== 01 · Flutter app development */

const TREE = [
  { label: "MaterialApp", depth: 0, d: "0s" },
  { label: "Scaffold", depth: 1, d: "0s" },
  { label: "AppBar", depth: 2, d: "0s" },
  { label: "SearchBar", depth: 2, d: "0.3s" },
  { label: "ListView.builder", depth: 2, d: "0.6s" },
  { label: "Card", depth: 3, d: "0.75s" },
  { label: "NavigationBar", depth: 2, d: "1.1s" },
] as const;

function AppVisual() {
  return (
    <div className="wbx-app">
      <div className="wbx-phone">
        <span className="wbx-island" />
        <div className="wbx-screen">
          <div className="wbx-status">
            <span>9:41</span>
            <span className="wbx-status-icons">
              <i />
              <i />
              <i />
            </span>
          </div>
          {/* first a loading skeleton, then the real screen builds in, widget by widget */}
          <div className="wbx-skel">
            <i style={{ width: "58%" }} />
            <i style={{ width: "100%", height: "1.15rem" }} />
            <i style={{ width: "100%", height: "3.3rem" }} />
            <i style={{ width: "100%", height: "3.3rem" }} />
          </div>
          <div className="wbx-ui">
            <div className="wbx-build wbx-appbar" style={{ "--d": "0s" } as Vars}>
              <span className="wbx-avatar" />
              <span className="min-w-0 flex-1">
                <small>Good evening</small>
                <b>Explore</b>
              </span>
              <Bell className="size-3 text-white/70" />
            </div>
            <div className="wbx-build wbx-search" style={{ "--d": "0.3s" } as Vars}>
              <Search className="size-2.5" />
              Search
            </div>
            <div className="wbx-build wbx-chips" style={{ "--d": "0.45s" } as Vars}>
              <span className="is-on">All</span>
              <span>Popular</span>
              <span>New</span>
            </div>
            <div className="wbx-build wbx-tile" style={{ "--d": "0.6s" } as Vars}>
              <span className="wbx-thumb wbx-thumb-1" />
              <span className="wbx-lines">
                <b />
                <i />
              </span>
              <Heart className="size-2.5 text-accent-2" />
              <span className="wbx-ripple" />
            </div>
            <div className="wbx-build wbx-tile" style={{ "--d": "0.75s" } as Vars}>
              <span className="wbx-thumb wbx-thumb-2" />
              <span className="wbx-lines">
                <b style={{ width: "72%" }} />
                <i />
              </span>
              <Heart className="size-2.5 text-white/40" />
            </div>
          </div>
          <div className="wbx-build wbx-nav" style={{ "--d": "1.1s" } as Vars}>
            <span className="wbx-nav-pill" />
            <House className="size-3" />
            <Compass className="size-3" />
            <Heart className="size-3" />
            <UserRound className="size-3" />
          </div>
        </div>
        <span className="wbx-fab">
          <TechIcon name="Flutter" size={13} />
        </span>
      </div>

      {/* the widget tree behind the screen: each widget lights up as it builds */}
      <div className="wbx-tree">
        <p className="wbx-tree-head">
          <TechIcon name="Dart" size={12} />
          widget tree
        </p>
        <ul>
          {TREE.map((n) => (
            <li key={n.label} className="wbx-tree-node" style={{ "--d": n.d, paddingLeft: `${n.depth * 0.7}rem` } as Vars}>
              {n.depth ? <span className="wbx-tree-branch">└</span> : null}
              {n.label}
            </li>
          ))}
        </ul>
        <p className="wbx-reload">
          <Zap className="size-3" />
          Hot reload
        </p>
      </div>
    </div>
  );
}

/* ======================================================================== 02 · REST API integration */

const CALLS = [
  { m: "GET", path: "/api/orders", code: "200 OK", body: '[{ "id": 2481, "status": "shipped" }]' },
  { m: "POST", path: "/api/orders", code: "201 Created", body: '{ "id": 2482, "status": "placed" }' },
  { m: "PUT", path: "/api/profile", code: "200 OK", body: '{ "saved": true }' },
  { m: "DELETE", path: "/api/cart/7", code: "204 No Content", body: "" },
  // structured error handling: the request fails, the user sees it, the app retries and recovers
  { m: "GET", path: "/api/orders", code: "200 OK", body: '[{ "id": 2481, "status": "shipped" }]', fail: "503 Service Unavailable" },
] as const;
type Phase = "loading" | "error" | "done";
const PHASES: Record<"ok" | "fail", { phase: Phase; ms: number }[]> = {
  ok: [
    { phase: "loading", ms: 950 },
    { phase: "done", ms: 2300 },
  ],
  fail: [
    { phase: "loading", ms: 950 },
    { phase: "error", ms: 1500 },
    { phase: "loading", ms: 850 },
    { phase: "done", ms: 2300 },
  ],
};

function ApiVisual({ live }: { live: boolean }) {
  const reduce = usePrefersReducedMotion();
  const [call, setCall] = useState(0);
  const [step, setStep] = useState(0);
  const c = CALLS[call];
  const seq = PHASES["fail" in c ? "fail" : "ok"];
  const at = reduce ? seq.length - 1 : Math.min(step, seq.length - 1);
  const phase = seq[at].phase;
  const retried = "fail" in c && at >= 2;

  useEffect(() => {
    if (!live || reduce) return;
    const t = window.setTimeout(() => {
      if (step + 1 < seq.length) setStep(step + 1);
      else {
        setCall((call + 1) % CALLS.length);
        setStep(0);
      }
    }, seq[step].ms);
    return () => window.clearTimeout(t);
  }, [live, reduce, step, call, seq]);

  const pick = (i: number) => {
    setCall(i);
    setStep(0);
  };

  return (
    <div className="wbx-api" data-phase={phase}>
      <div aria-hidden="true" className="wbx-wire">
        <span className="wbx-end">
          <Smartphone className="size-4" />
          <small>Flutter app</small>
        </span>
        <span className="wbx-track">
          <span key={`${call}-${at}`} className="wbx-packet" />
        </span>
        <span className="wbx-end">
          <Server className="size-4" />
          <small>REST API</small>
        </span>
      </div>

      <div role="group" aria-label="Try a request" className="wbx-methods">
        {(["GET", "POST", "PUT", "DELETE"] as const).map((m, i) => (
          <button key={m} type="button" data-m={m} aria-pressed={c.m === m && !("fail" in c)} onClick={() => pick(i)} className="wbx-method">
            {m}
          </button>
        ))}
        <button type="button" data-m="ERR" aria-pressed={"fail" in c} onClick={() => pick(4)} className="wbx-method">
          Error
        </button>
      </div>

      <div aria-hidden="true" className="wbx-console">
        <p className="wbx-line">
          <span className="wbx-verb" data-m={c.m}>
            {c.m}
          </span>
          <span className="truncate">{c.path}</span>
          {retried ? <span className="wbx-retry">retry</span> : null}
        </p>
        <p key={`${call}-${at}`} className="wbx-line wbx-res">
          {phase === "loading" ? (
            <>
              <LoaderCircle className="wbx-spin size-3.5 text-white/70" />
              <span className="text-white/70">Loading…</span>
            </>
          ) : phase === "error" ? (
            <>
              <X className="size-3.5 text-accent" strokeWidth={3} />
              <span className="text-accent">{"fail" in c ? c.fail : ""}</span>
              <span className="text-white/45">· handled</span>
            </>
          ) : (
            <>
              <Check className="size-3.5 text-[#34d399]" strokeWidth={3} />
              <span className="text-[#6ee7b7]">{c.code}</span>
            </>
          )}
        </p>
        <pre key={`b-${call}-${phase}`} className="wbx-body">
          {phase === "done" ? c.body || "— empty body —" : phase === "error" ? '{ "error": "Try again" }' : "···"}
        </pre>
      </div>

      <div aria-hidden="true" className="wbx-states">
        <span data-on={phase === "loading" || undefined}>Loading</span>
        <span data-on={phase === "done" || undefined}>Success</span>
        <span data-on={phase === "error" || undefined}>Error</span>
      </div>
    </div>
  );
}

/* ======================================================================== 03 · Authentication & JWT */

function JwtVisual() {
  return (
    <div className="wbx-jwt">
      <div className="wbx-jwt-flow">
        <span className="wbx-jnode">
          <span>
            <UserRound className="size-4" />
          </span>
          <small>Sign in</small>
        </span>
        <span className="wbx-jarrow" />
        <span className="wbx-jnode wbx-jnode-token">
          <span className="wbx-token">
            <i className="wbx-t-h">eyJhbGci</i>.<i className="wbx-t-p">eyJzdWIi</i>.<i className="wbx-t-s">SflKxwRJ</i>
          </span>
          <small>JWT issued</small>
        </span>
        <span className="wbx-jarrow" />
        <span className="wbx-jnode wbx-vault">
          <span>
            <Lock className="size-4" />
          </span>
          <small>Secure storage</small>
        </span>
      </div>
      <div className="wbx-session">
        <span className="wbx-session-label">
          <ShieldCheck className="size-3.5" />
          Session
        </span>
        <span className="wbx-meter">
          <i />
        </span>
        <span className="wbx-refresh">
          <RefreshCw className="size-3.5" />
          Auto refresh
        </span>
      </div>
    </div>
  );
}

/* ======================================================================== 04 · State management */

const LIBS = [
  { name: "Riverpod", event: "notifier.add(item)", logic: "CartNotifier", ui: "ConsumerWidget" },
  { name: "GetX", event: "controller.add(item)", logic: "CartController .obs", ui: "Obx(() => …)" },
  { name: "BLoC", event: "bloc.add(ItemAdded())", logic: "CartBloc → emit()", ui: "BlocBuilder" },
] as const;

function StateVisual({ live }: { live: boolean }) {
  const reduce = usePrefersReducedMotion();
  const [tick, setTick] = useState(0);
  /** the library the visitor picked; until then the panel moves on to the next one every third pulse */
  const [picked, setPicked] = useState<number | null>(null);
  // two beats per pulse: on the first the event leaves (the dot sets off), on the second it reaches the UI,
  // which rebuilds with the new count
  useEffect(() => {
    if (!live || reduce) return;
    const t = window.setInterval(() => setTick((n) => n + 1), 1200);
    return () => window.clearInterval(t);
  }, [live, reduce]);
  const pulse = Math.floor(tick / 2);
  const arrived = Math.floor((tick + 1) / 2);
  const lib = picked ?? Math.floor(pulse / 3) % LIBS.length;
  const l = LIBS[lib];
  const count = reduce ? 3 : (arrived % 9) + 1;

  return (
    <div className="wbx-state">
      <div role="group" aria-label="State management library" className="wbx-tabs">
        {LIBS.map((x, i) => (
          <button
            key={x.name}
            type="button"
            aria-pressed={i === lib}
            onClick={() => setPicked(i)}
            className="wbx-tab"
          >
            <TechIcon name={x.name} size={12} />
            {x.name}
          </button>
        ))}
      </div>
      <div aria-hidden="true" className="wbx-flow">
        <span className="wbx-flow-line">
          {!reduce ? <span key={pulse} className="wbx-flow-dot" /> : null}
        </span>
        <span className="wbx-fnode">
          <b>Event</b>
          <code key={`e-${lib}`}>{l.event}</code>
        </span>
        <span className="wbx-fnode">
          <b>State</b>
          <code key={`l-${lib}`}>{l.logic}</code>
        </span>
        <span className="wbx-fnode wbx-fnode-ui">
          <b>UI</b>
          <span key={`c-${arrived}`} className="wbx-cart">
            <span>Cart</span>
            <em>{count}</em>
          </span>
          <code key={`u-${lib}`}>{l.ui}</code>
        </span>
      </div>
    </div>
  );
}

/* ======================================================================== 05 · Database integration */

function DbVisual() {
  return (
    <div className="wbx-db">
      <span className="wbx-hub">
        <Smartphone className="size-4" />
        App
      </span>
      <svg className="wbx-links" viewBox="0 0 200 36" preserveAspectRatio="none" aria-hidden="true">
        <path d="M100 0 C100 20 50 14 50 36" />
        <path d="M100 0 C100 20 150 14 150 36" />
        <path className="wbx-flowpath" d="M100 0 C100 20 50 14 50 36" />
        <path className="wbx-flowpath wbx-flowpath-2" d="M150 36 C150 14 100 20 100 0" />
      </svg>
      <div className="wbx-stores">
        <span className="wbx-store">
          <span className="wbx-store-head">
            <TechIcon name="MongoDB" size={14} />
            MongoDB
          </span>
          <code>{'{ "_id": …, "name": … }'}</code>
          <span className="wbx-rows">
            <i />
            <i />
          </span>
        </span>
        <span className="wbx-store">
          <span className="wbx-store-head">
            <TechIcon name="Firebase" size={14} />
            Firebase
          </span>
          <span className="wbx-tags">
            <em>Auth</em>
            <em>Realtime</em>
          </span>
          <span className="wbx-synced">
            <i />
            synced
          </span>
        </span>
      </div>
    </div>
  );
}

/* ======================================================================== 06 · Bug fixing & debugging */

const DEBUG_MS = [1700, 1900, 700, 2800] as const; // scan · bug found · fixing · fixed

function DebugVisual({ live }: { live: boolean }) {
  const step = useSequence(live, DEBUG_MS);
  const phase = (["scan", "bug", "fix", "fixed"] as const)[step];
  return (
    <div className="wbx-debug" data-phase={phase}>
      <div className="wbx-editor">
        <p className="wbx-editor-bar">
          <i />
          <i />
          <i />
          <span>users_cubit.dart</span>
          <ScanSearch className="ml-auto size-3.5 text-white/50" />
        </p>
        <div className="wbx-code">
          {phase === "scan" ? <span className="wbx-scanline" /> : null}
          <p>
            <em>21</em>
            <span>
              <span className="tk">Future</span>&lt;<span className="tk">void</span>&gt; <span className="tf">loadUsers</span>() <span className="tk">async</span> {"{"}
            </span>
          </p>
          <p>
            <em>22</em>
            <span>
              {"  "}
              <span className="tk">final</span> users = <span className="tk">await</span> repo.<span className="tf">fetchUsers</span>();
            </span>
          </p>
          <p className="wbx-hot">
            <em>
              <span className="wbx-bp" />
              23
            </em>
            <span className="wbx-swap">
              <span className="wbx-old">
                {"  "}
                <span className="tk">final</span> active = users.<span className="tf">first</span>;
              </span>
              <span className="wbx-new">
                {"  "}
                <span className="tk">final</span> active = users.<span className="tf">firstOrNull</span>;
              </span>
            </span>
          </p>
          <p className="wbx-hot">
            <em>24</em>
            <span className="wbx-swap">
              <span className="wbx-old">
                {"  "}
                <span className="tf">emit</span>(<span className="tt">UsersLoaded</span>(active));
              </span>
              <span className="wbx-new">
                {"  "}
                <span className="tk">if</span> (active != <span className="tk">null</span>) <span className="tf">emit</span>(<span className="tt">UsersLoaded</span>(active));
              </span>
            </span>
          </p>
          <p>
            <em>25</em>
            <span>{"}"}</span>
          </p>
        </div>
      </div>
      <p className="wbx-console-line">
        {phase === "scan" ? (
          <span key="scan" className="wbx-c-scan">
            <LoaderCircle className="wbx-spin size-3.5" />
            Reproducing the issue…
          </span>
        ) : phase === "fixed" ? (
          <span key="ok" className="wbx-c-ok">
            <CircleCheck className="size-3.5" />
            Fixed · empty response handled
          </span>
        ) : (
          <span key="bug" className="wbx-c-bug">
            <Bug className="size-3.5" />
            Bad state: No element · line 23
          </span>
        )}
      </p>
    </div>
  );
}

/* ======================================================================== 07 · Application testing */

const TESTS = [
  { title: "App functionality", sub: "Core flows work end to end" },
  { title: "API responses", sub: "Status codes and payloads verified" },
  { title: "UI behaviour", sub: "Loading, error and empty states" },
] as const;
const TEST_MS = [600, 1100, 1100, 1100, 2900] as const; // idle · 1 running · 2 running · 3 running · all passed

type Words = (key: string) => string;

function TestingVisual({ live, w }: { live: boolean; w: Words }) {
  const step = useSequence(live, TEST_MS);
  const passed = Math.max(0, step - 1);
  const running = step >= 1 && step <= TESTS.length ? step - 1 : -1;
  const done = step === TEST_MS.length - 1;
  return (
    <div className="wbx-test">
      <p className="wbx-test-head">
        <span>{w("head")}</span>
        <span className="wbx-test-bar">
          <i style={{ width: `${(Math.min(done ? 3 : passed, 3) / 3) * 100}%` }} />
        </span>
        <span className="tabular-nums">
          {done ? 3 : passed}/{TESTS.length}
        </span>
      </p>
      <ul>
        {TESTS.map((_, i) => {
          const state = done || i < passed ? "pass" : i === running ? "run" : "wait";
          return (
            <li key={i} className="wbx-case" data-state={state}>
              <span className="wbx-case-icon">
                {state === "pass" ? <Check className="size-3" strokeWidth={3.2} /> : state === "run" ? <LoaderCircle className="wbx-spin size-3.5" /> : null}
              </span>
              <span className="min-w-0 flex-1">
                <b>{w(`t${i + 1}`)}</b>
                <small>{w(`s${i + 1}`)}</small>
              </span>
              <span className="wbx-case-tag">{state === "pass" ? w("passed") : state === "run" ? w("running") : w("queued")}</span>
            </li>
          );
        })}
      </ul>
      <p className="wbx-allpass" data-on={done || undefined}>
        <BadgeCheck className="size-4" />
        {w("done")}
      </p>
    </div>
  );
}

/* ======================================================================== 08 · Android publishing */

const RELEASE = [
  { label: "Build", icon: Hammer, log: "flutter build appbundle --release" },
  { label: "Sign", icon: FileKey, log: "Signing the bundle with the upload key" },
  { label: "Upload", icon: CloudUpload, log: "Uploading app-release.aab to Play Console" },
  { label: "Review", icon: ScanSearch, log: "Google Play review in progress" },
  { label: "Live", icon: null, log: "Live on Google Play" },
] as const;
const RELEASE_MS = [1100, 1100, 1300, 1300, 3000] as const;

function PlayVisual({ live, w }: { live: boolean; w: Words }) {
  const step = useSequence(live, RELEASE_MS);
  const isLive = step === RELEASE.length - 1;
  return (
    <div className="wbx-play" data-live={isLive || undefined}>
      <div className="wbx-pipeline">
        <span className="wbx-pipe">
          <i style={{ width: `${(step / (RELEASE.length - 1)) * 100}%` }} />
        </span>
        {RELEASE.map((s, i) => {
          const Icon = s.icon;
          return (
            <span key={i} className="wbx-stage" data-state={i < step ? "done" : i === step ? "now" : "next"}>
              <span className="wbx-stage-dot">{Icon ? <Icon className="size-4" /> : <TechIcon name="Google Play" size={16} />}</span>
              <small>{w(`stage${i + 1}`)}</small>
            </span>
          );
        })}
      </div>
      <p key={step} className="wbx-play-log">
        <span className="text-accent-2">{isLive ? "●" : "$"}</span>
        <span className="truncate">{w(`log${step + 1}`)}</span>
      </p>
      {/* the store listing, which unlocks once the release is live */}
      <div className="wbx-listing">
        <span className="wbx-listing-icon">
          <TechIcon name="Flutter" size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <b />
          <i />
        </span>
        <span className="wbx-install">{isLive ? w("install") : w("pending")}</span>
      </div>
    </div>
  );
}

/* ======================================================================== the cards */

function Visual({ kind, live, w }: { kind: Kind; live: boolean; w: Words }): ReactNode {
  switch (kind) {
    case "app":
      return <AppVisual />;
    case "api":
      return <ApiVisual live={live} />;
    case "jwt":
      return <JwtVisual />;
    case "state":
      return <StateVisual live={live} />;
    case "db":
      return <DbVisual />;
    case "debug":
      return <DebugVisual live={live} />;
    case "testing":
      return <TestingVisual live={live} w={w} />;
    case "play":
      return <PlayVisual live={live} w={w} />;
    default:
      return null;
  }
}
/** Pictures that hold controls stay in the accessibility tree (their decorative parts hide themselves). */
const INTERACTIVE: Partial<Record<Kind, true>> = { api: true, state: true };

function StrengthCard({ strength, index, live, flutterApps }: { strength: StrengthContent; index: number; live: boolean; flutterApps: ProjectContent[] }) {
  const kind = kindOf(strength.visual);
  const tilt = useTilt<HTMLElement>(2.4, 3.2);
  const feature = kind === "app" || kind === "api";
  const visual = kind !== "other";
  const card = parseStrengthCard(strength.title, strength.description, kind, strength.category, feature, strength.accent, strength.details);
  // app names: the owner's list, none, or (automatic) the stored ones / the Flutter projects on the app card
  const badgeMode = strength.details?.badges ?? "auto";
  const badges =
    badgeMode === "none" ? [] : badgeMode === "manual" || card.badges.length > 0 ? card.badges : kind === "app" ? flutterApps.map((p) => ({ id: p.slug, title: p.title, status: p.status })) : [];
  const words = pictureText(kind, strength.details?.picture);
  const showSupporting = card.showSupporting && card.supportingDescription.trim().length > 0;

  return (
    <motion.li
      initial={{ opacity: 0, y: 40, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.8, ease, delay: (index % 3) * 0.09 }}
      className={cn("min-w-0", SPANS[kind])}
    >
      <article {...tilt} className="wbx-card" data-kind={kind}>
        <span aria-hidden="true" className="wbx-edge" />
        <span aria-hidden="true" className="wbx-spot" />
        {visual ? (
          <div className="wbx-visual" aria-hidden={INTERACTIVE[kind] ? undefined : true}>
            <Visual kind={kind} live={live} w={words} />
          </div>
        ) : null}
        <div className="wbx-text">
          <p className="flex items-center gap-3 text-[0.68rem] font-extrabold tracking-[0.28em] uppercase">
            <span aria-hidden="true" className="text-accent-2 tabular-nums">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span aria-hidden="true" className="h-px w-6 bg-white/20" />
            {card.label ? <span className="text-white/45">{card.label}</span> : null}
          </p>
          <h4 className={cn("font-display mt-2.5 text-balance text-white", feature ? "text-[1.45rem] leading-tight sm:text-[1.75rem]" : "text-[1.12rem] leading-snug")}>
            {card.headingSegments.length > 0 ? <HeadingSegments segments={card.headingSegments} /> : strength.title}
          </h4>
          {card.mainDescription ? <p className="mt-2 text-[0.9rem] leading-relaxed text-pretty text-white/70">{card.mainDescription}</p> : null}
          {showSupporting ? (
            <p className="mt-2.5 flex gap-2 text-[0.82rem] leading-relaxed text-pretty text-muted">
              <BadgeCheck aria-hidden="true" className="mt-[0.15em] size-3.5 shrink-0 text-accent-2" />
              <span>
                <span className="sr-only">In practice: </span>
                {card.supportingDescription}
              </span>
            </p>
          ) : null}
          {badges.length > 0 ? (
            <ul aria-label="Flutter projects" className="mt-4 flex flex-wrap gap-1.5">
              {badges.map((p) => (
                <li key={p.id} className="wb-app" title={p.status}>
                  <span aria-hidden="true" className={cn("size-1.5 rounded-full", isLiveOnPlay(p.status) ? "bg-emerald-400" : "bg-amber-300")} />
                  {p.title}
                  <span className="sr-only"> ({p.status})</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </article>
    </motion.li>
  );
}

/**
 * WHAT I BRING — each capability explained by its own working picture: a Flutter screen building from its
 * widget tree, live API calls (pick a method, or watch an error get handled and retried), a JWT issued, stored
 * and refreshed, a state change flowing through Riverpod / GetX / BLoC, an app syncing with MongoDB and Firebase,
 * a bug found and fixed in the editor, a test run ticking through, and a release going from build to live on
 * Google Play. Laid out as a bento (two feature cards, supporting tiles, a full-width release strip) with tilt and
 * a lit edge on hover. Everything moves only while the panel is on screen and rests, finished, with reduced
 * motion. Titles come from the CMS (admin → What I Bring); its supporting line shows as the evidence.
 */
export function StrengthShowcase() {
  const [live, setLive] = useState(false);
  const { strengths } = useContent();
  const flutterApps = useEvidence()("Flutter").projects;
  if (!strengths.length) return null;
  return (
    <motion.ul
      aria-label="Strengths"
      data-live={live ? "" : undefined}
      onViewportEnter={() => setLive(true)}
      onViewportLeave={() => setLive(false)}
      className="wbx-grid mt-10 grid grid-flow-dense gap-3.5 sm:mt-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-4"
    >
      {strengths.map((c, i) => (
        <StrengthCard key={c.id} strength={c} index={i} live={live} flutterApps={flutterApps} />
      ))}
    </motion.ul>
  );
}
