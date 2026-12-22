import { ArrowLeft, Play } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";

export default function NotFound() {
  return (
    <section className="public-palette gutter relative isolate flex min-h-[85svh] flex-col items-center justify-center overflow-hidden pt-24 text-center">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(55%_45%_at_50%_45%,rgba(var(--brand-rgb),0.2),transparent_70%)]" />
      <span
        aria-hidden="true"
        className="font-display text-outline pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 text-[clamp(12rem,40vw,30rem)] leading-none select-none"
      >
        404
      </span>
      <p className="inline-flex items-center gap-3 text-[0.72rem] font-extrabold tracking-[0.26em] text-accent-2 uppercase">
        <span aria-hidden="true" className="h-px w-7 bg-accent" />
        Error 404
        <span aria-hidden="true" className="h-px w-7 bg-accent" />
      </p>
      <h1 className="font-display mt-3 text-[clamp(3rem,9vw,6rem)] leading-[0.9] tracking-[0.015em] text-white uppercase">
        This title isn’t <span className="text-accent-2">showing.</span>
      </h1>
      <p className="mt-4 max-w-md text-muted">The page you’re looking for doesn’t exist or has moved. Head back and keep browsing.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/#projects">
          <Play className="size-4 fill-current" aria-hidden="true" />
          Browse projects
        </ButtonLink>
        <ButtonLink href="/" variant="secondary">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Home
        </ButtonLink>
      </div>
    </section>
  );
}
