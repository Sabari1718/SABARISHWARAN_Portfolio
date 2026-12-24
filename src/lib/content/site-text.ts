/*
 * The fixed interface text of the site — button labels, small captions and the section titles of the project pages —
 * made editable (admin → SEO & Website Settings → Site text). Each entry's default is the wording the design shipped
 * with; the owner's text replaces it, and an emptied field goes back to the default (a label is never left blank).
 * Stored as one JSON object in WebsiteSettings.siteText and resolved on the server, so visitors only receive strings.
 *
 * Screen-reader-only landmark names (aria-labels) are not listed: they describe structure, not content.
 */

export const SITE_TEXT_GROUPS = [
  {
    id: "project",
    title: "Project pages",
    where: "/projects/<slug> — the detail page of every project",
    items: [
      ["project.back", "Back button", "Back to Projects"],
      ["project.original", "Eyebrow before the number", "Original"],
      ["project.technologies", "Technology count (after the number)", "technologies"],
      ["project.ask", "Enquiry button", "Ask about this project"],
      ["project.tab.overview", "Tab: overview", "Overview"],
      ["project.tab.journey", "Tab: build story", "Build Story"],
      ["project.tab.video", "Tab: demo", "Demo"],
      ["project.tab.features", "Tab: features", "Features"],
      ["project.tab.tech", "Tab: technology", "Tech & Build"],
      ["project.tab.gallery", "Tab: gallery", "Gallery"],
      ["project.tab.screens", "Tab: screens", "Screens"],
      ["project.tab.more", "Tab: more titles", "More Titles"],
      ["project.overview.eyebrow", "Overview eyebrow", "The story"],
      ["project.overview.title", "Overview title", "Overview"],
      ["project.problem", "Problem heading", "The problem"],
      ["project.solution", "Solution heading", "The solution"],
      ["project.caseStudyText", "Case study invitation ({title} = the project)", "Want the full story behind {title}? I’ll walk you through it."],
      ["project.caseStudy", "Case study button", "Request the case study"],
      ["project.facts.category", "Facts: category", "Category"],
      ["project.facts.platform", "Facts: platform", "Platform"],
      ["project.facts.status", "Facts: status", "Status"],
      ["project.facts.stack", "Facts: core stack", "Core stack"],
      ["project.journey.eyebrow", "Build story eyebrow", "Behind the build"],
      ["project.journey.title", "Build story title", "Build story"],
      ["project.contribution", "Contribution heading", "My contribution"],
      ["project.challenges", "Challenges heading", "Challenges"],
      ["project.outcomes", "Outcomes heading", "Outcomes"],
      ["project.video.eyebrow", "Demo eyebrow", "See it in action"],
      ["project.video.title", "Demo title", "Demo"],
      ["project.features.eyebrow", "Features eyebrow", "What it does"],
      ["project.features.title", "Features title", "Main features"],
      ["project.tech.eyebrow", "Technology eyebrow", "Built with"],
      ["project.tech.title", "Technology title", "Technology stack"],
      ["project.development.eyebrow", "Development eyebrow", "Under the hood"],
      ["project.development.title", "Development title", "Development details"],
      ["project.gallery.eyebrow", "Gallery eyebrow", "Visuals"],
      ["project.gallery.title", "Gallery title", "Gallery"],
      ["project.screens.eyebrow", "Screenshots eyebrow", "Screens"],
      ["project.screens.title", "Screenshots title", "Screenshots"],
      ["project.screens.mobile", "Screenshots: phone group", "Mobile"],
      ["project.screens.desktop", "Screenshots: desktop group", "Desktop"],
      ["project.cta.before", "Closing call: words before the title", "Interested in"],
      ["project.cta.after", "Closing call: after the title", "?"],
      ["project.cta.body", "Closing call: text", "I’m happy to talk through the architecture, the decisions behind it, or how I’d build something similar for you."],
      ["project.cta.button", "Closing call: button", "Discuss this project"],
      ["project.more.title", "More projects: title", "More projects"],
      ["project.more.description", "More projects: text", "Keep browsing the collection."],
    ],
  },
  {
    id: "posters",
    title: "Project posters",
    where: "Home → Projects row and “More projects”",
    items: [
      ["poster.original", "Small label above the title", "Original"],
      ["poster.view", "Button on hover", "View Project"],
      ["poster.cursor", "Cursor label on hover", "View"],
    ],
  },
  {
    id: "navigation",
    title: "Navigation, search and footer",
    where: "The fixed navigation bar, the search window (Ctrl K) and the footer",
    items: [
      ["nav.profile", "Caption under the profile picture", "Profile"],
      ["nav.changeProfile", "Profile button tooltip", "Change profile"],
      ["nav.special", "Menu link to the Special Episode (added while that section is shown)", "Special Episode"],
      ["nav.specialHint", "Search hint of that link", "Cricket beyond development"],
      ["search.placeholder", "Search box placeholder", "Search sections, projects, links…"],
      ["search.close", "Search: close button", "Close search"],
      ["footer.changeProfile", "Footer: change profile", "Change profile"],
      ["footer.replay", "Footer: replay the opening", "Replay intro"],
    ],
  },
  {
    id: "opening",
    title: "Opening and profile selection",
    where: "The opening, the “Who’s exploring?” screen and its hand-off",
    items: [
      ["intro.skip", "Skip button of the opening", "Skip intro"],
      ["profiles.footnote", "Note under the profile cards", "Your choice is remembered on this device only"],
      ["profiles.lastViewed", "Badge on the last chosen card", "Last viewed"],
      ["profiles.cursor", "Cursor label on a card", "Select"],
      ["profiles.nowPlaying", "Caption while the chosen profile opens", "Now Playing"],
    ],
  },
  {
    id: "story",
    title: "Experience, education and certifications",
    where: "Home → Experience and Education",
    items: [
      ["career.current", "Badge of the current role", "Current role"],
      ["career.website", "Company link", "Company website"],
      ["career.inRole", "Technologies caption", "In this role"],
      ["education.website", "Institution link", "Institution website"],
      ["education.duration", "Duration caption", "Duration"],
      ["education.programme", "Programme caption", "Programme"],
      ["education.location", "Location caption", "Location"],
      ["certification.verify", "Certificate link", "Verify credential"],
    ],
  },
  {
    id: "about",
    title: "About, resume and contact",
    where: "Home → About, Experience (resume buttons) and Contact",
    items: [
      ["about.next", "Title of the “What’s next” card", "What’s next"],
      ["about.now", "Badge of the current chapter", "Now"],
      ["resume.viewPdf", "Resume: open the PDF", "View PDF"],
      ["contact.emailCaption", "Contact: caption above the address", "Email"],
      ["skills.corePrefix", "Skills: prefix on core technologies", "Core ·"],
    ],
  },
] as const satisfies readonly { id: string; title: string; where: string; items: readonly (readonly [string, string, string])[] }[];

type Items = (typeof SITE_TEXT_GROUPS)[number]["items"][number];
export type SiteTextKey = Items[0];
export type SiteText = Record<SiteTextKey, string>;

export const SITE_TEXT_DEFAULTS = Object.fromEntries(SITE_TEXT_GROUPS.flatMap((g) => g.items.map(([key, , text]) => [key, text]))) as SiteText;
export const SITE_TEXT_KEYS = Object.keys(SITE_TEXT_DEFAULTS) as SiteTextKey[];
export const SITE_TEXT_MAX = 300;

/** Stored overrides (any JSON) → the full set of texts: the owner's non-empty text, otherwise the default. */
export function readSiteText(raw: unknown): SiteText {
  const out = { ...SITE_TEXT_DEFAULTS };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const key of SITE_TEXT_KEYS) {
    const v = (raw as Record<string, unknown>)[key];
    if (typeof v === "string" && v.trim()) out[key] = v.trim().slice(0, SITE_TEXT_MAX);
  }
  return out;
}
