import { BriefcaseBusiness, Calendar, CircleCheck, MapPin } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { capabilities, roles } from "@/data/experience";
import { profile } from "@/data/profile";

export function Experience() {
  return (
    <section id="experience" aria-labelledby="experience-heading" className="relative py-24 sm:py-28">
      <div className="gutter">
        <SectionHeading
          id="experience-heading"
          eyebrow="Career"
          title="Experience"
          description={`Flutter Developer with ${profile.experience} of hands-on experience building and shipping production mobile applications.`}
        />

        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
          {/* Timeline */}
          <ol className="relative space-y-6 border-l border-white/10 pl-6 sm:pl-10">
            {roles.map((role, i) => (
              <li key={`${role.company}-${role.period}`} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute top-7 -left-[calc(1.5rem+5px)] flex size-[10px] items-center justify-center sm:-left-[calc(2.5rem+5px)]"
                >
                  <span className={role.current ? "size-[10px] rounded-full bg-accent shadow-[0_0_0_4px_rgba(37,158,255,0.2)]" : "size-[10px] rounded-full bg-white/40"} />
                </span>
                <Reveal delay={i * 0.06}>
                  <article className="rounded-2xl bg-card/60 p-5 ring-1 ring-white/[0.07] transition-colors duration-300 ring-inset hover:bg-card sm:p-7">
                    <header className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">{role.title}</h3>
                        <p className="mt-0.5 font-semibold text-accent">{role.company}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {role.current ? (
                          <span className="rounded-full bg-accent/15 px-2.5 py-1 text-xs font-bold text-accent ring-1 ring-accent/30 ring-inset">Current</span>
                        ) : null}
                        <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-xs font-semibold text-white/80 ring-1 ring-white/10 ring-inset">{role.type}</span>
                      </div>
                    </header>
                    <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="size-4" aria-hidden="true" />
                        {role.period}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-4" aria-hidden="true" />
                        {role.location}
                      </span>
                    </p>
                    <ul className="mt-4 space-y-2.5">
                      {role.highlights.map((h) => (
                        <li key={h} className="flex gap-3 text-[0.95rem] leading-relaxed text-white/80">
                          <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent/70" />
                          {h}
                        </li>
                      ))}
                    </ul>
                  </article>
                </Reveal>
              </li>
            ))}
          </ol>

          {/* Capabilities */}
          <Reveal delay={0.1} className="lg:sticky lg:top-24 lg:self-start">
            <aside aria-labelledby="capabilities-heading" className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#12233b] to-card p-6 ring-1 ring-white/10 ring-inset sm:p-7">
              <div aria-hidden="true" className="absolute -top-16 -right-16 size-48 rounded-full bg-accent/20 blur-3xl" />
              <BriefcaseBusiness className="relative size-7 text-accent" aria-hidden="true" />
              <h3 id="capabilities-heading" className="relative mt-4 text-lg font-extrabold text-white">
                What I bring to a team
              </h3>
              <ul className="relative mt-5 space-y-3">
                {capabilities.map((c) => (
                  <li key={c} className="flex items-start gap-3 text-[0.95rem] text-white/85">
                    <CircleCheck className="mt-0.5 size-[18px] shrink-0 text-accent" aria-hidden="true" />
                    {c}
                  </li>
                ))}
              </ul>
            </aside>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
