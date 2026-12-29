"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cpu, FileText, FolderKanban, History, ImageIcon, ShieldCheck } from "lucide-react";
import { CollectionManager, SingletonEditor } from "../editors";
import { useAdmin } from "../AdminProvider";
import { ResumeFiles } from "./resume-files";
import { api } from "../api";
import { Badge, Button, Card, PageHeader, SectionTitle } from "../ui";
import { statusMeta } from "@/lib/content/project-config";

export function ImagesPage() {
  return (
    <>
      <PageHeader icon={<ImageIcon className="size-5" aria-hidden="true" />} title="Profile Images" description="Manage your hero, About, opening, and profile-card photos." />
      <CollectionManager moduleKey="images" />
    </>
  );
}

export function SkillsPage() {
  return (
    <>
      <PageHeader icon={<Cpu className="size-5" aria-hidden="true" />} title="Technical Skills" description="Manage skill categories, individual skills, and Core Stack statistics." />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-4 py-3 text-sm text-white/75 ring-1 ring-white/[0.06]">
        <span>Edit Core Stack Statistics (Flutter Roles, Flutter Projects, On Google Play, custom stats, colors &amp; order):</span>
        <Link href="/admin/core-stack" className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90">
          Open Core Stack Statistics
        </Link>
      </div>
      <div className="space-y-8">
        <div>
          <SectionTitle>Skill Categories</SectionTitle>
          <CollectionManager moduleKey="skillCategories" />
        </div>
        <div>
          <SectionTitle>Skills</SectionTitle>
          <CollectionManager moduleKey="skills" />
        </div>
      </div>
    </>
  );
}

export function ProjectsPage() {
  return (
    <>
      <PageHeader
        icon={<FolderKanban className="size-5" aria-hidden="true" />}
        title="Projects"
        description="Add, edit and reorder your projects. Each project's editor has every field — story, images and video, appearance, links and publishing — in one place."
      />
      <CollectionManager
        moduleKey="projects"
        listUrl="/api/admin/projects"
        addHref="/admin/projects/new"
        addLabel="Add project"
        editHref={(r) => `/admin/projects/${encodeURIComponent(String(r.id))}`}
        thumbOf={(r) => (typeof r.preview === "string" ? { kind: "image", url: r.preview, fileName: String(r.title ?? "") } : null)}
        thumbClassName="h-14 w-10"
        renderMeta={(r) => (
          <span className="hidden items-center gap-1.5 md:flex">
            {r.featured ? <Badge tone="accent">Featured</Badge> : null}
            <Badge>{statusMeta(String(r.status ?? "")).label}</Badge>
            <Badge>{Number(r.imageCount ?? 0)} media</Badge>
          </span>
        )}
      />
    </>
  );
}

export function ResumePage() {
  return (
    <>
      <PageHeader icon={<FileText className="size-5" aria-hidden="true" />} title="Resume" description="Configure your resume download settings." />
      <ResumeFiles />
      <SingletonEditor moduleKey="resumeSettings" />
    </>
  );
}

export function SecurityPage() {
  const { toast, fail } = useAdmin();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("POST", "/api/admin/security/password", { currentPassword, newPassword });
      toast({ tone: "success", title: "Password updated" });
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      fail("Password update failed", err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader icon={<ShieldCheck className="size-5" aria-hidden="true" />} title="Security" description="Update your admin password." />
      <Card className="max-w-md p-5">
        <form onSubmit={changePassword} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-white/70">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl bg-black/40 px-3 py-2 text-sm text-white ring-1 ring-white/10 focus:ring-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-white/70">New Password (min 12 chars)</label>
            <input
              type="password"
              required
              minLength={12}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl bg-black/40 px-3 py-2 text-sm text-white ring-1 ring-white/10 focus:ring-accent focus:outline-none"
            />
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? "Updating..." : "Update password"}
          </Button>
        </form>
      </Card>
    </>
  );
}

export function ActivityPage() {
  const { fail } = useAdmin();
  const [logs, setLogs] = useState<{ id: string; action: string; module: string; summary: string; createdAt: string }[]>([]);

  useEffect(() => {
    api<{ items?: { id: string; action: string; module: string; summary: string; createdAt: string }[] }>("GET", "/api/admin/activity")
      .then((res) => setLogs(res.items ?? []))
      .catch((e) => fail("Failed to load activity", e));
  }, [fail]);

  return (
    <>
      <PageHeader icon={<History className="size-5" aria-hidden="true" />} title="Activity" description="Recent admin actions and publishes." />
      <Card className="p-5">
        {logs.length === 0 ? (
          <p className="text-sm text-white/50">No activity recorded yet.</p>
        ) : (
          <ul className="space-y-2.5">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-3 py-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <Badge>{l.action}</Badge>
                  <span className="text-white/85">{l.summary}</span>
                </div>
                <span className="text-xs text-white/45">{new Date(l.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
