"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X, ZoomIn, ZoomOut } from "lucide-react";
import type { ProjectImageContent as ProjectImage } from "@/lib/content/types";
import { blurOf } from "@/lib/utils";

/** How the thumbnails are laid out: landscape stills (default), phone screens (tall) or desktop screens (16:9). */
const LAYOUTS = {
  default: { grid: "grid gap-5 sm:grid-cols-2 lg:grid-cols-3", frame: "aspect-[4/3]", sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" },
  phone: { grid: "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5", frame: "aspect-[9/19.5]", sizes: "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw" },
  desktop: { grid: "grid gap-5 sm:grid-cols-2", frame: "aspect-video", sizes: "(max-width: 640px) 100vw, 50vw" },
} as const;

export function Gallery({ images, title, layout = "default" }: { images: ProjectImage[]; title: string; layout?: keyof typeof LAYOUTS }) {
  const look = LAYOUTS[layout];
  const [index, setIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lastIndex = useRef(0);

  const close = useCallback(() => {
    setIndex(null);
    setZoom(1);
    triggerRefs.current[lastIndex.current]?.focus();
  }, []);
  const step = useCallback(
    (dir: 1 | -1) => {
      setZoom(1);
      setIndex((i) => (i === null ? i : (i + dir + images.length) % images.length));
    },
    [images.length],
  );

  useEffect(() => {
    if (index === null) return;
    lastIndex.current = index;
  }, [index]);

  const isOpen = index !== null;
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "+" || e.key === "=") setZoom(2);
      if (e.key === "-" || e.key === "_") setZoom(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close, step]);

  const current = index !== null ? images[index] : null;

  return (
    <>
      <ul className={look.grid}>
        {images.map((img, i) => (
          <li key={`${img.src.id ?? img.src.src}-${i}`}>
            <figure>
              <button
                ref={(el) => {
                  triggerRefs.current[i] = el;
                }}
                type="button"
                onClick={() => {
                  setZoom(1);
                  setIndex(i);
                }}
                aria-label={`Open image: ${img.alt}`}
                className={`group relative block ${look.frame} w-full overflow-hidden rounded-2xl bg-black/40 ring-1 ring-white/10 transition hover:ring-[rgba(var(--brand-rgb),0.55)] hover:shadow-[0_14px_40px_-22px_rgba(var(--brand-rgb),0.9)]`}
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  placeholder={blurOf(img.src)}
                  sizes={look.sizes}
                  className="object-contain object-center p-1.5"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <span className="absolute right-3 bottom-3 flex size-10 items-center justify-center rounded-full bg-black/50 text-white opacity-90 backdrop-blur-md transition group-hover:opacity-100">
                  <Expand className="size-4" aria-hidden="true" />
                </span>
              </button>
              {img.caption ? <figcaption className="mt-3 text-sm leading-relaxed text-muted">{img.caption}</figcaption> : null}
            </figure>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {current ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${title} image viewer`}
            className="fixed inset-0 z-[70] flex flex-col bg-black/92 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={close}
          >
            <div className="flex items-center justify-between p-4 sm:p-6">
              <p className="text-sm font-semibold text-white/80">
                {(index ?? 0) + 1} / {images.length}
              </p>
              <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
                aria-label={zoom > 1 ? "Zoom out" : "Zoom in"}
                aria-pressed={zoom > 1}
                className="inline-flex size-11 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition ring-inset hover:bg-white/20"
              >
                {zoom > 1 ? <ZoomOut className="size-5" aria-hidden="true" /> : <ZoomIn className="size-5" aria-hidden="true" />}
              </button>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                aria-label="Close image viewer"
                className="inline-flex size-11 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition ring-inset hover:bg-white/20"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
              </div>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 sm:px-20" onClick={(e) => e.stopPropagation()}>
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="relative h-full w-full"
              >
                <motion.div
                  className={`relative h-full w-full ${zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"}`}
                  animate={zoom > 1 ? { scale: zoom } : { scale: 1, x: 0, y: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  drag={zoom > 1}
                  dragMomentum={false}
                  dragElastic={0.08}
                  onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
                >
                  <Image src={current.src} alt={current.alt} fill sizes="100vw" quality={90} draggable={false} className="object-contain select-none" />
                </motion.div>
              </motion.div>
              {images.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous image"
                    className="absolute left-2 inline-flex size-12 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition ring-inset hover:bg-white/20 sm:left-6"
                  >
                    <ChevronLeft className="size-6" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next image"
                    className="absolute right-2 inline-flex size-12 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition ring-inset hover:bg-white/20 sm:right-6"
                  >
                    <ChevronRight className="size-6" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>
            <p className="min-h-[3.75rem] px-6 py-5 text-center text-sm text-white/75" onClick={(e) => e.stopPropagation()}>
              {current.caption || current.alt}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
