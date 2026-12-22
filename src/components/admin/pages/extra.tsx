"use client";

import { useCallback, useEffect, useState } from "react";
import { Cpu, FileText, FolderKanban, History, ImageIcon, Images, Rocket, ShieldCheck, Trash2 } from "lucide-react";
import { CollectionManager, SingletonEditor } from "../editors";
import { useAdmin } from "../AdminProvider";
import { api } from "../api";
import { MediaThumb, Uploader } from "../media";
import { Badge, Button, Card, PageHeader, SectionTitle } from "../ui";

type MediaItem = NonNullable<React.ComponentProps<typeof MediaThumb>["media"]> & { id: string };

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
      <PageHeader icon={<Cpu className="size-5" aria-hidden="true" />} title="Technical Skills" description="Manage skill categories and individual skills." />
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
      <PageHeader icon={<FolderKanban className="size-5" aria-hidden="true" />} title="Projects" description="Add, edit, and reorder your portfolio projects and their media." />
      <div className="mb-5 rounded-xl bg-white/[0.03] px-4 py-3 text-[0.83rem] leading-relaxed text-white/70 ring-1 ring-white/[0.06] ring-inset">
        To upload or replace a project&apos;s <strong className="text-white">Poster (art)</strong>, <strong className="text-white">Cover Banner (banner)</strong>, <strong className="text-white">Logo (logo)</strong>, or <strong className="text-white">Gallery Screenshots (gallery)</strong>, use <strong className="text-white">Project Media</strong> below and click <strong className="text-white">Publish</strong>.
      </div>
      <div className="space-y-8">
        <div>
          <SectionTitle>Projects</SectionTitle>
          <CollectionManager moduleKey="projects" />
        </div>
        <div>
          <SectionTitle>Project Media</SectionTitle>
          <CollectionManager moduleKey="projectMedia" />
        </div>
      </div>
    </>
  );
}

export function ResumePage() {
  return (
    <>
      <PageHeader icon={<FileText className="size-5" aria-hidden="true" />} title="Resume" description="Configure your resume download settings." />
      <SingletonEditor moduleKey="resumeSettings" />
    </>
  );
}

export function MediaPage() {
  const { toast, fail } = useAdmin();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<{ items?: MediaItem[] } | MediaItem[]>("GET", "/api/admin/media");
      setItems(Array.isArray(res) ? res : (res.items ?? []));
    } catch (e) {
      fail("Failed to load media", e);
    } finally {
      setLoading(false);
    }
  }, [fail]);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(id: string) {
    try {
      await api("DELETE", `/api/admin/media/${id}`);
      toast({ tone: "success", title: "Media deleted" });
      await load();
    } catch (e) {
      fail("Delete failed", e);
    }
  }

  return (
    <>
      <PageHeader icon={<Images className="size-5" aria-hidden="true" />} title="Media Library" description="Upload and manage images, videos, and documents." />
      <div className="space-y-6">
        <Card className="p-5">
          <Uploader accept="image|video" onUploaded={() => void load()} />
        </Card>
        {loading ? (
          <p className="text-sm text-white/50">Loading media...</p>
        ) : items.length === 0 ? (
          <Card className="p-6 text-sm text-white/60">No media files uploaded yet.</Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((m) => (
              <Card key={m.id} className="flex items-center justify-between gap-3 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <MediaThumb media={m} className="size-14 shrink-0 rounded-lg" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{m.fileName}</p>
                    <p className="text-xs text-white/50">{m.kind}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => void remove(m.id)} aria-label={`Delete ${m.fileName}`}>
                  <Trash2 className="size-4 text-red-400" />
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function PublishPage() {
  const { toast, fail } = useAdmin();
  const [versions, setVersions] = useState<{ version: number; createdAt: string; note?: string | null }[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api<{ versions?: { version: number; createdAt: string; note?: string | null }[] }>("GET", "/api/admin/publish/versions");
      setVersions(res.versions ?? []);
    } catch (e) {
      fail("Failed to load versions", e);
    }
  }, [fail]);

  useEffect(() => {
    void load();
  }, [load]);

  async function publishNow() {
    setBusy(true);
    try {
      await api("POST", "/api/admin/publish", {});
      toast({ tone: "success", title: "Published to live site!" });
      window.location.reload();
    } catch (e) {
      fail("Publish failed", e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader icon={<Rocket className="size-5" aria-hidden="true" />} title="Preview & Publish" description="Publish your saved draft changes to the live portfolio." />
      <div className="space-y-6">
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="text-base font-bold text-white">Publish Changes</h2>
            <p className="text-sm text-white/60">Push all saved drafts to the live website.</p>
          </div>
          <Button onClick={publishNow} disabled={busy}>
            {busy ? "Publishing..." : "Publish now"}
          </Button>
        </Card>
        <Card className="p-5">
          <SectionTitle>Published Versions</SectionTitle>
          {versions.length === 0 ? (
            <p className="text-sm text-white/50">No published versions yet.</p>
          ) : (
            <ul className="space-y-2">
              {versions.map((v) => (
                <li key={v.version} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2 text-sm">
                  <span className="font-semibold text-white">v{v.version}</span>
                  <span className="text-xs text-white/50">{new Date(v.createdAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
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
