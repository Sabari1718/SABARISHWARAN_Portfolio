# SABARI — Sabarishwaran S Portfolio

A cinematic, red-and-black developer portfolio with an original identity: a "SABARISHWARAN — THE SERIES" opening with
a PLAY button, a "Who's exploring?" profile screen, a billboard hero built around Sabari's portrait, numbered
"Sabari Originals" project posters that open into full-screen project pages, a Skill Universe and a recruiter-ready
professional story.

Built with Next.js (App Router), TypeScript, Tailwind CSS v4, Framer Motion, Lenis (smooth scrolling) and Lucide.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (all pages are statically generated)
npm start
npm run lint && npm run typecheck
```

Set `NEXT_PUBLIC_SITE_URL` (see `.env.example`) in production so canonical URLs, Open Graph tags and the sitemap use your domain.

## The experience

1. **Series opening** (`src/components/intro/SeriesOpening.tsx`, CSS in `globals.css` → "Series opening"): a title card
   that plays by itself on one screen (no scrolling, no clicking), on black with a faint dark-crimson light, very faint
   particles and film grain:
   - 0 s: "S ORIGINAL SERIES" alone in the centre;
   - 0.5 s: "SABARISHWARAN" resolves letter by letter, exactly in the centre (the label lifts above it), then
     FLUTTER DEVELOPER • FULL-STACK DEVELOPER in red under it;
   - 1.5 s: the name moves up and settles a little smaller while the photograph develops underneath it (opacity, a
     top-to-bottom mask, scale, blur → sharp) with crimson light behind it;
   - 2.8 s: **PLAY** (a white pill with a round white play icon and a red triangle) scales in over the lower part of the
     photo. The reveal waits for the photo on a slow connection (at most 2.5 s longer).

   **PLAY** pushes into the scene while the red light surges, a light sweeps across, red floods out from the button,
   then black, and the profile screen opens (no page reload). Shown on the first page view of a visit; replay it from
   the footer ("Replay intro"). The opening uses `public/images/sabari-portrait-cutout.png`: the same photograph with
   the outdoor background lifted out (every fully opaque pixel is the original's; only the soft edge was cleaned of
   green spill).
2. **Profile screen** (`src/components/profiles/`): "WHO'S EXPLORING?" with four profiles, each in its own colour
   identity (`theme` in `src/data/profiles.ts`): Sabari (crimson and black, with the real photograph), Recruiter
   (platinum silver and graphite), Projects (electric blue and deep navy), Creative (violet and deep purple). The artwork
   for the other three is original SVG (`ProfileAvatar.tsx`); every card has a slow drifting light in its own colours. Phones: a list; tablets: 2 × 2; desktop: four tall cards that lift and tilt
   towards the pointer, light their border, sweep, animate their artwork and reveal the description while the others
   recede. Choosing one spreads a bloom in its colour and lands on its start section:
   Sabari → Home, Recruiter → Experience, Projects → Projects, Creative → About (each also emphasises that nav item; the
   facts shown are the same for everyone). Arrow keys / Home / End move between cards, Enter picks one. The choice is stored in `localStorage` (`sabari-profile`); once a profile is chosen the opening
   and this screen are skipped for the rest of the browser session. Reopen it from the nav avatar, the mobile menu, the
   footer or the command palette.
3. **Home**: Hero (portrait, name, the two roles split by a red line, headline, description, actions — the
   "experience · originals · Google Play · location" stats line was removed) → Sabari Originals (projects) → Skill Universe
   → The Professional Story (experience) → About (photo with a scroll parallax, `src/components/ui/Parallax.tsx`) →
   Contact. The navigation (brand "SABARI") is fixed to the top and never hides: dark glass with a backdrop blur and a red
   hairline, deeper once you scroll; the active item has a sliding red underline and glow, labels drift magnetically
   towards the mouse, and the mobile menu slides in from the right (full width on phones, a side panel with a dimmed
   backdrop on tablets; tap the backdrop, Esc or a link to close).
4. **Projects**: each poster has its own accent colour (`theme.accent` in `src/data/projects.ts`). Hovering a poster
   tilts it, lights its frame in that colour and previews the title, stack and "View Project". Clicking it
   brings it into focus and expands it into the full-screen project page (`/projects/<slug>`: banner, overview,
   problem/solution, features, stack, development details, gallery, verified links). "Back to Projects" closes with a
   curtain and highlights the poster you came from (`src/components/transitions/ProjectTransition.tsx`).
5. **The Professional Story** (`src/components/home/ResumeExperience.tsx`; chapters 02–06 in
   `src/components/home/story/`, CSS → "The Professional Story — chapters 02–06"): after the summary, five chapters on
   deep black, each with its own look inside one system (chapter number, kicker, Bebas title, soft light of its own):
   - *Work Experience* (`CareerTimeline.tsx`): a vertical timeline whose red rail fills as you scroll, with a glowing
     tip, a node per role (the current role pulses and carries a "Current role" badge), date column, tilting role
     cards with a light that follows the pointer, highlights that rise in turn and the role's technologies.
   - *Education* (`EducationShowcase.tsx`): graphite and platinum instead of red. A rail of the academic years, then a
     diploma-style card per degree with a metallic frame, a laurel seal carrying the CGPA and a light sweep on hover.
   - *Technical Skills* (`SkillEcosystem.tsx`): the resume's six groups (Mobile Development, Backend & APIs, State
     Management, Database & Services, Tools & Development, Web Development), each in its own tone. Flutter and Dart lead in
     a spotlight (counts derived from the roles and projects, plus an orbit of the libraries and tools used with them); a
     filter with a sliding pill lights one group's tiles and dims the rest; every tile shows the brand mark and how many
     of the projects and roles used it (the names on hover). No skill levels or percentages.
   - *What I Bring* (`StrengthShowcase.tsx`): a bento of the eight capabilities from `src/data/experience.ts`, each with
     its own small animated drawing (a phone for apps, a request travelling from phone to server for APIs, a token for
     JWT, a scan for debugging…)
     and, where the projects or roles show it, one line of evidence.
   - *Projects* (`StoryProjects.tsx`): a bento of the six projects in their accent colours, built from the same key art
     as the posters, with a status pill (On Google Play, Live on the web, In development, Case study on request), stack
     with brand marks, zoom and tilt on hover. The whole card opens the project page; live-site and source links are
     their own buttons.
6. **Custom cursor** (`src/components/ui/CustomCursor.tsx`, CSS → "Custom cursor"), two looks:
   - *Opening and profile screen*: a glowing red dot, an easing ring, eight trailing light particles (brighter the faster
     you move) and a soft aura; a "SELECT" lens in the card's own colour over profile cards (`data-cursor="card"`) and a
     play disc over PLAY (`data-cursor="play"`).
   - *Inside the portfolio*: a small white disc with a red play mark that glides after the pointer, and a thin red
     halo ring that follows a beat behind. Over a nav link it shrinks and outlines the link (the label drifts towards
     the pointer); over a button it becomes lit glass that is drawn towards the button's centre (the hero's main button
     also follows the pointer slightly); over clickable pictures it grows with a turning dashed ring; over project
     posters and the story's project cards it becomes a white "VIEW" disc (`data-cursor="view"`).

   Clicks send out a ripple; wheel scrolling stretches the ring. Only for a mouse/trackpad on screens 768 px and wider
   without *prefers-reduced-motion* (touch devices keep their normal behaviour); it never takes pointer events, and its
   animation loop stops when everything is still. The look follows the page stage automatically (`data-theme` on the
   cursor root).

**Browser history.** Every stage is a real history entry on the home page, so Back and Forward behave as expected:
opening (`/`) → PLAY → profile screen (`/#profiles`, also deep-linkable) → choosing a profile replaces that entry with the
start section (e.g. `/#experience`). Back from the profile screen returns to the opening; Back from the portfolio shows the
opening again; Back after "Change profile" just closes the profile screen. The logic is in `src/lib/intro.ts`,
`src/lib/viewer.ts` and the `popstate` handler in `SeriesOpening.tsx`.

The opening and the profile screen are drawn by CSS before React loads (a tiny inline script in `src/lib/intro.ts` sets
`data-opening` / `data-gate` on `<html>`), so there is no flash of the page behind them.

## Where things live

| What | File |
| --- | --- |
| Name, links, email, resume path, headline, description, summary | `src/data/profile.ts` |
| The four viewer profiles (labels, start section, nav emphasis) | `src/data/profiles.ts` |
| Projects (order = poster numbers 01–06) | `src/data/projects.ts` |
| Skill Universe categories + resume skill groups | `src/data/skills.ts` (evidence lines: `src/lib/skill-evidence.ts`) |
| Experience, capabilities, education | `src/data/experience.ts` |
| Colours (palette) and the name accent | `src/data/theme.ts`, tokens in `src/app/globals.css` (`@theme`) |
| Resume PDF | `public/resume/Sabarishwaran-S-Resume.pdf` |
| Portrait (hero, About, Sabari profile card) and its cut-out (opening) | `public/images/sabari-portrait.jpg` and `public/images/sabari-portrait-cutout.png`, imported in `src/data/portrait.ts` (missing file = build error, never a substitute image) |
| Navigation, command palette (Ctrl/⌘ K), mobile tab bar | `src/components/layout/MainNavigation.tsx`, `CommandPalette.tsx`, `MobileTabBar.tsx`, `nav-items.ts` |
| Sections | `src/components/home/HeroSection.tsx`, `ProjectShowcase.tsx`, `SkillUniverse.tsx`, `ResumeExperience.tsx`, `AboutSection.tsx`, `ContactSection.tsx` |
| Professional Story chapters 02–06 | `src/components/home/story/CareerTimeline.tsx`, `EducationShowcase.tsx`, `SkillEcosystem.tsx`, `StrengthShowcase.tsx`, `StoryProjects.tsx`, `StoryHeading.tsx` |
| Technology brand marks | `src/components/ui/TechIcon.tsx`, marks in `src/data/tech-icons.ts` (generated, see below) |
| Pointer tilt and card spotlight | `src/lib/use-tilt.ts` (`useTilt`, `spotlightMove`) |
| Project posters + poster → page transition | `src/components/home/projects/ProjectPoster.tsx`, `PosterArt.tsx`, `src/components/transitions/ProjectTransition.tsx` |
| Opening, hero portrait, cursor | `src/components/intro/SeriesOpening.tsx`, `src/components/home/hero/HeroPortrait.tsx`, `src/components/ui/CustomCursor.tsx` |
| Profile screen, cards, card artwork | `src/components/profiles/ProfileSelection.tsx`, `ProfileCard.tsx`, `ProfileAvatar.tsx` (CSS → "Profile cards") |
| Smooth scrolling + scroll lock | `src/components/layout/SmoothScroll.tsx`, `src/lib/smooth-scroll.ts` |
| Wordmark / swoosh | `src/components/ui/Logo.tsx`, `SmileCurve.tsx` (favicon `src/app/icon.svg`, social card `src/app/opengraph-image.tsx`) |
| Fonts for the social card (OFL: Bebas Neue, Manrope) | `assets/fonts/` |

**Brand marks.** `src/data/tech-icons.ts` holds the marks for the technologies named in the portfolio, copied from
[Simple Icons](https://simpleicons.org) (CC0; a dev dependency only, so the site never ships the full icon package).
After adding a technology, add it to the list in `scripts/generate-tech-icons.mjs` and run
`node scripts/generate-tech-icons.mjs`. A technology without a brand mark gets a neutral Lucide symbol.

Older components from previous designs (for example `CinematicIntro.tsx`, `ProjectDetails.tsx`, `HeroVisual.tsx`,
`Navbar.tsx`, `CinematicHero.tsx`, `IntroSequence.tsx`, `Skills.tsx`, `Experience.tsx`, `About.tsx`, `Contact.tsx`,
`ProjectsSection.tsx`) are no longer rendered but are kept in the repo.

## Motion and accessibility

- Framer Motion handles all component animation (including the opening's timed reveal: one `animate()` timeline,
  started in step with the CSS title that runs from the first paint); Lenis adds smooth wheel scrolling on desktop;
  page transitions use the Web Animations API. GSAP and Three.js are not used: they would be a second animation
  system doing the same job.
- With *prefers-reduced-motion*: the opening is shown fully revealed and static, PLAY and posters go straight to their
  destination, no custom cursor, no Lenis, no ambient loops, no card tilt.
- The story chapters' ambient loops (orbit, pulses, scans) run only while their block is on screen (`data-live`); tilt
  and the pointer spotlight are for a mouse only.
- Overlays (opening, profile screen, mobile menu, command palette) make the page behind inert, trap or contain focus,
  close with Esc where appropriate and lock page scroll.

## Changing the name accent

The hero name gradient and glow use one colour. Change the two values of `nameAccent` in `src/data/theme.ts`
(for example `#1DB954` / `rgba(29, 185, 84, 0.45)`). They are published as `--name-accent` / `--name-accent-glow`.

## Adding a project

Append an object to `projects` in `src/data/projects.ts`. It automatically gets a numbered poster, a page at
`/projects/<slug>`, a sitemap entry and a footer link. Optional fields (`problem`, `solution`, `features`, `development`,
`gallery`, `links`) only render when present. Add a Play Store link with
`{ kind: "playstore", label: "Get it on Google Play", href: "..." }`.
