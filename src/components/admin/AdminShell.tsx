"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AtSign,
  Atom,
  Award,
  BookUser,
  Briefcase,
  Clapperboard,
  Cpu,
  ExternalLink,
  FileText,
  FolderKanban,
  Gem,
  GraduationCap,
  Heading,
  History,
  ImageIcon,
  Images,
  LayoutDashboard,
  LayoutList,
  LogOut,
  Menu,
  PanelBottom,
  MousePointer2,
  Palette,
  Rocket,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
  Type,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { api } from "./api";
import { AdminProvider, useAdmin } from "./AdminProvider";
import { Button } from "./ui";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string; icon: LucideIcon };

/**
 * The sidebar, in the order the public site is built (opening → profiles → navigation → hero → sections → footer),
 * then the site-wide tools. A group with one page shows as that page; a group with several shows its name above them.
 */
export const ADMIN_NAV: { group: string; links: NavLink[] }[] = [
  { group: "Dashboard", links: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }] },
  { group: "Opening Intro", links: [{ href: "/admin/intro", label: "Opening Intro", icon: Clapperboard }] },
  { group: "Profile Selection", links: [{ href: "/admin/profiles", label: "Profile Selection", icon: Users }] },
  { group: "Navigation", links: [{ href: "/admin/navigation", label: "Navigation & Logo", icon: Menu }] },
  {
    group: "Home Hero",
    links: [
      { href: "/admin/hero", label: "Home Hero", icon: Sparkles },
      { href: "/admin/profile", label: "Personal Profile", icon: UserRound },
    ],
  },
  { group: "Projects", links: [{ href: "/admin/projects", label: "Projects", icon: FolderKanban }] },
  {
    group: "Skills",
    links: [
      { href: "/admin/skills", label: "Technical Skills", icon: Cpu },
      { href: "/admin/core-stack", label: "Core Stack", icon: Atom },
      { href: "/admin/strengths", label: "What I Bring", icon: Gem },
    ],
  },
  { group: "Professional Summary", links: [{ href: "/admin/summary", label: "Professional Summary", icon: ScrollText }] },
  { group: "Experience", links: [{ href: "/admin/experience", label: "Experience", icon: Briefcase }] },
  {
    group: "Education",
    links: [
      { href: "/admin/education", label: "Education", icon: GraduationCap },
      { href: "/admin/certifications", label: "Certifications", icon: Award },
    ],
  },
  { group: "About Me", links: [{ href: "/admin/about", label: "About Me", icon: BookUser }] },
  { group: "Special Episode", links: [{ href: "/admin/special-episode", label: "Special Episode", icon: Trophy }] },
  { group: "Contact", links: [{ href: "/admin/contact", label: "Contact & Social", icon: AtSign }] },
  { group: "Resume", links: [{ href: "/admin/resume", label: "Resume", icon: FileText }] },
  { group: "Footer", links: [{ href: "/admin/footer", label: "Footer", icon: PanelBottom }] },
  {
    group: "Media Library",
    links: [
      { href: "/admin/media", label: "Media Library", icon: Images },
      { href: "/admin/images", label: "Profile Images", icon: ImageIcon },
    ],
  },
  {
    group: "SEO & Website Settings",
    links: [
      { href: "/admin/seo", label: "SEO", icon: Search },
      { href: "/admin/settings", label: "Website Settings", icon: Settings },
      { href: "/admin/site-text", label: "Site text", icon: Type },
      { href: "/admin/sections", label: "Section headings", icon: Heading },
      { href: "/admin/layout", label: "Section order", icon: LayoutList },
      { href: "/admin/theme", label: "Theme & Appearance", icon: Palette },
      { href: "/admin/animation", label: "Animation & Cursor", icon: MousePointer2 },
    ],
  },
  {
    group: "Drafts & Publishing",
    links: [
      { href: "/admin/publish", label: "Publish & Versions", icon: Rocket },
      { href: "/admin/activity", label: "Activity", icon: History },
    ],
  },
  { group: "Account", links: [{ href: "/admin/security", label: "Security", icon: ShieldCheck }] },
];

const isActive = (pathname: string, href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <Link href="/admin" onClick={onNavigate} className="flex items-center gap-3 px-5 pt-5 pb-6">
        <span className="font-display text-[1.9rem] leading-none tracking-[0.04em] text-accent drop-shadow-[0_0_14px_rgba(229,9,36,0.6)]">SABARI</span>
        <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[0.62rem] font-extrabold tracking-[0.2em] text-white/70 uppercase ring-1 ring-white/10 ring-inset">CMS</span>
      </Link>
      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 pb-6">
        {ADMIN_NAV.map((g) => (
          <div key={g.group}>
            {g.links.length > 1 ? <p className="px-3 pt-3 pb-1.5 text-[0.62rem] font-extrabold tracking-[0.22em] text-white/35 uppercase">{g.group}</p> : null}
            <ul className="space-y-0.5">
              {g.links.map((l) => {
                const active = isActive(pathname, l.href);
                const Icon = l.icon;
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[0.86rem] font-semibold transition",
                        active ? "bg-accent/[0.14] text-white ring-1 ring-accent/30 ring-inset" : "text-white/65 hover:bg-white/[0.05] hover:text-white",
                      )}
                    >
                      {active ? <span aria-hidden="true" className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-accent shadow-[0_0_10px_rgba(229,9,36,0.9)]" /> : null}
                      <Icon className={cn("size-[18px] shrink-0 transition", active ? "text-accent-2" : "text-white/45 group-hover:text-white/80")} aria-hidden="true" />
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}

function StatusPill() {
  const { status } = useAdmin();
  if (!status) return null;
  if (!status.hasContent) return <span className="rounded-full bg-amber-500/10 px-3 py-1 text-[0.75rem] font-bold text-amber-300 ring-1 ring-amber-500/30 ring-inset">Not imported yet</span>;
  return status.hasChanges ? (
    <Link href="/admin/publish" className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 px-3 py-1 text-[0.75rem] font-bold text-amber-300 ring-1 ring-amber-500/30 ring-inset hover:bg-amber-500/15">
      <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-amber-300" />
      Unpublished changes
    </Link>
  ) : (
    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-[0.75rem] font-bold text-emerald-300 ring-1 ring-emerald-500/30 ring-inset">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-300" />
      Live{status.latest ? ` · v${status.latest.version}` : ""}
    </span>
  );
}

function PublishButton() {
  const { status, refreshStatus, toast, fail, confirm } = useAdmin();
  const [busy, setBusy] = useState(false);
  const publish = async () => {
    if (busy) return;
    const ok = await confirm({ title: "Publish your changes?", message: "Everything saved as a draft goes live on the public site right away.", confirmLabel: "Publish now" });
    if (!ok) return;
    setBusy(true);
    try {
      const r = await api<{ version: number }>("POST", "/api/admin/publish", { note: "" });
      toast({ tone: "success", title: `Published — version ${r.version} is live`, message: "Visitors see the new content on their next page load." });
      refreshStatus();
    } catch (e) {
      fail("Publishing failed — the live site is unchanged", e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant="primary" size="sm" icon={<Rocket className="size-4" />} loading={busy} disabled={!status?.hasContent || !status?.hasChanges} onClick={publish}>
      Publish
    </Button>
  );
}

function UserMenu() {
  const { user, fail } = useAdmin();
  const [busy, setBusy] = useState(false);
  const signOut = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await api("POST", "/api/admin/auth/logout");
      // a full page load, so no admin data stays in this tab's memory
      window.location.replace("/admin/login");
    } catch (e) {
      setBusy(false);
      fail("Sign-out failed — you are still signed in", e);
    }
  };
  return (
    <div className="flex items-center gap-2">
      <span className="hidden text-right leading-tight lg:block">
        <span className="block text-[0.8rem] font-bold text-white">{user.name}</span>
        <span className="block text-[0.7rem] text-white/45">{user.email}</span>
      </span>
      <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-[linear-gradient(140deg,#e50924,#31070d)] text-sm font-extrabold text-white ring-1 ring-white/15">
        {user.name.charAt(0).toUpperCase()}
      </span>
      <Button variant="ghost" size="sm" onClick={signOut} loading={busy} icon={<LogOut className="size-4" />} aria-label="Sign out">
        <span className="hidden sm:inline">Sign out</span>
      </Button>
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // the phone menu stays open only on the page where it was opened, so navigating closes it
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (v: boolean) => setOpenOn(v ? pathname : null);

  return (
    <div className="relative min-h-dvh bg-[#060506] text-white">
      {/* ambient light */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(60%_45%_at_85%_-10%,rgba(229,9,36,0.16),transparent_70%),radial-gradient(40%_40%_at_-5%_100%,rgba(87,11,21,0.35),transparent_70%)]" />

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-white/[0.06] bg-black/40 backdrop-blur-2xl lg:block">
        <Sidebar />
      </aside>

      <AnimatePresence>
        {open ? (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden="true" />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 w-72 border-r border-white/[0.08] bg-[#0b090b]"
            >
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute top-4 right-3 rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white">
                <X className="size-5" />
              </button>
              <Sidebar onNavigate={() => setOpen(false)} />
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="relative lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/[0.06] bg-[#060506]/75 px-4 backdrop-blur-xl sm:px-6">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="-ml-1 rounded-lg p-2 text-white/75 hover:bg-white/10 lg:hidden">
            <Menu className="size-5" />
          </button>
          <StatusPill />
          <div className="ml-auto flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-[0.8rem] font-semibold text-white/70 transition hover:bg-white/[0.07] hover:text-white sm:inline-flex"
            >
              View site <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <PublishButton />
            <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />
            <UserMenu />
          </div>
        </header>
        <main id="admin-main" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AdminShell({ user, csrfToken, children }: { user: { name: string; email: string }; csrfToken: string; children: ReactNode }) {
  return (
    <AdminProvider user={user} csrfToken={csrfToken}>
      <Frame>{children}</Frame>
    </AdminProvider>
  );
}
