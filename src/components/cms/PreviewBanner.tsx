/** Shown on the public site while a signed-in admin previews unpublished changes (draft mode). */
export function PreviewBanner() {
  return (
    <div
      role="status"
      data-testid="preview-banner"
      className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] left-1/2 z-[120] flex -translate-x-1/2 items-center gap-3 rounded-full bg-black/85 py-1.5 pr-1.5 pl-4 text-xs font-semibold text-white shadow-[0_10px_40px_-10px_rgba(0,0,0,0.9)] ring-1 ring-accent/60 backdrop-blur-md md:bottom-5"
    >
      <span className="size-2 animate-pulse rounded-full bg-accent-2" aria-hidden="true" />
      Preview — unpublished changes
      <form action="/api/preview/exit" method="post">
        <button type="submit" className="rounded-full bg-white/10 px-3 py-1.5 font-bold transition hover:bg-white/20">
          Exit preview
        </button>
      </form>
    </div>
  );
}
