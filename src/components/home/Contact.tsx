import { ArrowUpRight, Download, Mail, MapPin, Send } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/BrandIcons";
import { Reveal } from "@/components/ui/Reveal";
import { CopyEmailButton } from "./CopyEmailButton";
import { hireMeHref, profile } from "@/data/profile";

const channels = [
  {
    label: "GitHub",
    value: `@${profile.githubHandle}`,
    href: profile.github,
    icon: <GitHubIcon size={22} />,
    external: true,
  },
  {
    label: "LinkedIn",
    value: "Sabarishwaran S",
    href: profile.linkedin,
    icon: <LinkedInIcon size={21} />,
    external: true,
  },
  {
    label: "Resume",
    value: "Download PDF",
    href: profile.resume,
    icon: <Download className="size-[22px]" aria-hidden="true" />,
    download: profile.resumeFileName,
  },
];

export function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-heading" className="relative isolate overflow-hidden py-24 sm:py-28">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#05070d_0%,#0d1421_55%,#090e18_100%)]" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[60%] bg-[radial-gradient(60%_70%_at_50%_100%,rgba(37,158,255,0.14),transparent_70%)]" />

      <div className="gutter">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.22em] text-accent uppercase">
            <span className="h-px w-6 bg-accent" aria-hidden="true" />
            Contact
            <span className="h-px w-6 bg-accent" aria-hidden="true" />
          </p>
          <h2 id="contact-heading" className="mt-4 text-[clamp(2.1rem,6.5vw,4.25rem)] leading-[1.02] font-extrabold tracking-[-0.04em] text-balance text-white">
            Let’s Build Something <span className="text-gradient">Extraordinary.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Hiring for a Flutter or full-stack role, or have a product in mind? My inbox is open.
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted">
            <MapPin className="size-4" aria-hidden="true" /> Based in {profile.location}
          </p>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <ButtonLink href={hireMeHref} className="h-14 px-8 text-base">
              <Send className="size-5" aria-hidden="true" />
              Hire Me
            </ButtonLink>
            <ButtonLink href={profile.resume} download={profile.resumeFileName} variant="secondary" className="h-14 px-8 text-base">
              <Download className="size-5" aria-hidden="true" />
              Download Resume
            </ButtonLink>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="mx-auto mt-14 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
          {/* Email card */}
          <div className="group relative flex flex-col rounded-2xl bg-card/70 p-5 ring-1 ring-white/[0.08] transition duration-300 ring-inset hover:-translate-y-1 hover:bg-card sm:col-span-2 lg:col-span-1">
            <span className="flex size-11 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <Mail className="size-[22px]" aria-hidden="true" />
            </span>
            <p className="mt-4 text-xs font-bold tracking-[0.18em] text-muted uppercase">Email</p>
            <a href={`mailto:${profile.email}`} className="mt-1 font-bold [overflow-wrap:anywhere] text-white hover:text-accent">
              {profile.email}
            </a>
            <div className="mt-auto pt-4">
              <CopyEmailButton email={profile.email} />
            </div>
          </div>

          {channels.map((c) => (
            <a
              key={c.label}
              href={c.href}
              {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              {...(c.download ? { download: c.download } : {})}
              className="group relative flex flex-col rounded-2xl bg-card/70 p-5 ring-1 ring-white/[0.08] transition duration-300 ring-inset hover:-translate-y-1 hover:bg-card hover:ring-accent/40"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-white/[0.07] text-white transition-colors group-hover:bg-accent/15 group-hover:text-accent">
                {c.icon}
              </span>
              <p className="mt-4 text-xs font-bold tracking-[0.18em] text-muted uppercase">{c.label}</p>
              <p className="mt-1 font-bold text-white">{c.value}</p>
              <ArrowUpRight
                className="absolute top-5 right-5 size-5 text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                aria-hidden="true"
              />
              {c.external ? <span className="sr-only">(opens in a new tab)</span> : null}
            </a>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
