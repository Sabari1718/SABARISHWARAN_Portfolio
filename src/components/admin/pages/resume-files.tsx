"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, Upload } from "lucide-react";
import { useAdmin } from "../AdminProvider";
import { api, formatBytes, uploadFile, type UploadedMedia } from "../api";
import { Badge, Button, Card, Field, SectionTitle, inputClass } from "../ui";

type ResumeItem = { id: string; fileName: string; current: boolean; media: UploadedMedia };
type ResumeResponse = {
  settings: { updatedAt: string } | null;
  items: ResumeItem[];
  published: { url: string | null; fileName: string; visible: boolean } | null;
};

const defaultName = "Sabarishwaran_Resume.pdf";
const endpoint = "/api/admin/resume";

export function ResumeFiles() {
  const { confirm, fail, refreshStatus, status, toast } = useAdmin();
  const [data, setData] = useState<ResumeResponse>();
  const [pending, setPending] = useState<UploadedMedia | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [fileName, setFileName] = useState(defaultName);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const result = await api<ResumeResponse>("GET", endpoint);
    const current = result.items.find((item) => item.current);
    setData(result);
    setFileName(current?.fileName || defaultName);
    setDisplayName(current?.media.alt || "");
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load().catch((error) => fail("Could not load resume files", error));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, fail, status?.latest?.version]);

  const current = data?.items.find((item) => item.current);
  const media = pending ?? current?.media;
  const previewUrl = media ? media.url + "?preview=1" : "";
  const published = !pending && data?.published?.visible &&
    data.published.url === media?.url && data.published.fileName === current?.fileName;

  async function upload(file?: File) {
    if (!file || busy || !data) return;
    setBusy(true);
    setProgress(0);
    try {
      setPending(await uploadFile(file, { kinds: ["document"], onProgress: setProgress }));
      setPreview(false);
      if (!current) setFileName(defaultName);
      toast({ tone: "success", title: "PDF uploaded", message: "Preview it and save your draft when ready." });
    } catch (error) {
      fail("Resume upload failed", error);
    } finally {
      setProgress(null);
      setBusy(false);
    }
  }

  async function save() {
    if (!media || busy) return;
    setBusy(true);
    try {
      await api("POST", endpoint, { mediaId: media.id, fileName, displayName, resumeId: pending ? undefined : current?.id });
      setPending(null);
      await load();
      refreshStatus();
      toast({ tone: "success", title: "Resume draft saved", message: "Publish the site to make it live." });
    } catch (error) {
      fail("Could not save resume draft", error);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!(await confirm({ title: "Remove current resume?", message: "The resume will be removed from the public site the next time you publish.", confirmLabel: "Remove resume", tone: "danger" }))) return;
    setBusy(true);
    try {
      await api("POST", endpoint + "/current", { id: null });
      setPending(null);
      setPreview(false);
      await load();
      refreshStatus();
      toast({ tone: "success", title: "Removal saved as draft" });
    } catch (error) {
      fail("Could not remove resume", error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mb-6 space-y-4 p-5">
      <SectionTitle>Resume File Management</SectionTitle>
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white/5 p-4">
        <FileText className="size-8 shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-all text-white">{displayName || media?.fileName || "No PDF selected"}</p>
          {media && <p className="text-sm break-all text-white/60">{media.fileName} · {formatBytes(media.size)} · {new Date(pending ? media.createdAt : data?.settings?.updatedAt || media.createdAt).toLocaleString()}</p>}
        </div>
        {media && <Badge tone={published ? "success" : "warning"}>{pending ? "Unsaved upload" : published ? "Published" : "Draft"}</Badge>}
      </div>
      <div className="rounded-xl border border-dashed border-white/20 p-4" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
        event.preventDefault();
        void upload(event.dataTransfer.files[0]);
      }}>
        <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          void upload(file);
        }} />
        <Button disabled={busy || !data} icon={<Upload className="size-4" />} onClick={() => input.current?.click()}>{current ? "Replace Resume" : "Upload New Resume"}</Button>
        <p className="mt-2 text-sm text-white/60">Drop a PDF here or select a file up to 10 MB.</p>
        {progress !== null && <progress className="mt-2 w-full" aria-label="Upload progress" max={1} value={progress} />}
      </div>
      {media && <>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Resume display name" htmlFor="resume-display-name"><input id="resume-display-name" className={inputClass} maxLength={120} value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></Field>
          <Field label="Download file name" htmlFor="resume-download-name"><input id="resume-download-name" className={inputClass} maxLength={120} value={fileName} onChange={(event) => setFileName(event.target.value)} /></Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" disabled={busy} onClick={save}>Save Draft</Button>
          <Button onClick={() => setPreview(!preview)} aria-expanded={preview}>{preview ? "Hide Preview" : "Preview PDF"}</Button>
          <a className="text-sm text-white underline" href={previewUrl} target="_blank" rel="noreferrer">Open PDF in new tab</a>
          {current && <a className="text-sm text-white underline" href={current.media.url + "?preview=1"} download={current.fileName}>Download Current Resume</a>}
          {current && <Button disabled={busy} onClick={remove}>Remove Resume</Button>}
        </div>
        {preview && <iframe key={previewUrl} src={previewUrl} title="Resume PDF preview" className="h-[65vh] w-full rounded-xl bg-white" />}
      </>}
    </Card>
  );
}
