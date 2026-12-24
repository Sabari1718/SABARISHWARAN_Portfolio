/*
 * THE CMS MODULES — one definition per editable table, shared by the server (validation, src/lib/server/content.ts)
 * and the admin panel (forms and lists). A field listed here is validated on the server on every save; anything
 * not listed here cannot be written through the admin API.
 */

import type { ZodType } from "zod";
import {
  appearanceSchema,
  customLinksSchema,
  linkSettingsSchema,
  PROJECT_ICONS,
  PROJECT_STATUS_LIST,
  segmentsSchema,
} from "@/lib/content/project-config";
import { layoutSchema, motionSchema, themeSchema } from "@/lib/content/site-config";
import { siteTextSchema } from "@/lib/content/site-text-schema";
import { strengthDetailsSchema } from "@/lib/content/strength-config";
import { summarySchema } from "@/lib/content/summary";

export type FieldType =
  | "json"
  | "text"
  | "textarea"
  | "url"
  | "email"
  | "color"
  | "boolean"
  | "number"
  | "select"
  | "list"
  | "tags"
  | "month"
  | "media"
  | "slug";

export type MediaAccept = "image" | "video" | "image|video" | "document";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** strings: max length · list/tags: max items */
  max?: number;
  /** numbers */
  min?: number;
  maxValue?: number;
  step?: number;
  options?: { value: string; label: string }[];
  accept?: MediaAccept;
  help?: string;
  placeholder?: string;
  /** supports {tokens} such as {name} or {projects} */
  tokens?: boolean;
  /** full row in the form grid */
  wide?: boolean;
  /** form section heading this field starts */
  group?: string;
  /** value used when an item is created without it */
  default?: unknown;
  /** cannot be changed after creation */
  fixed?: boolean;
  /** json fields: the shape every saved value must match (edited by a dedicated editor, never as raw JSON) */
  schema?: ZodType;
  /** heading fields (edited with their accent field as coloured parts): the accent used when none is stored —
   *  "lastWord" for headings whose design colours their last word, or another field holding legacy accent words */
  accentFallback?: "lastWord" | { field: string };
  /** heading fields: classes of the editor's live preview (e.g. to look like a poster title) */
  headingPreview?: string;
  /** heading fields: the accent restored by "Reset to default" together with `default` */
  defaultAccent?: string;
}

export interface ModuleDef {
  key: string;
  /** Prisma model delegate */
  model: string;
  kind: "singleton" | "collection";
  title: string;
  singular: string;
  description: string;
  fields: FieldDef[];
  /** primary key column (default "id") */
  idField?: string;
  orderable?: boolean;
  /** boolean field shown as the on/off switch in lists */
  toggle?: string;
  toggleLabel?: string;
  /** row title and subtitle in lists */
  primary: string;
  secondary?: string[];
  /** child collection: the field that points at the parent row */
  parent?: { field: string; module: string };
  creatable?: boolean;
  deletable?: boolean;
  duplicable?: boolean;
}

/* ---------------------------------------------------------------- shared option lists */

const opt = (...values: string[]) => values.map((v) => ({ value: v, label: v }));
const labelled = (pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }));

export const SECTION_OPTIONS = labelled([
  ["home", "Home (top of the page)"],
  ["projects", "Projects — Sabari Originals"],
  ["skills", "Skills — My Skill Universe, Technical Skills, What I Bring"],
  ["experience", "Experience — work history"],
  ["education", "Education"],
  ["about", "About"],
  ["contact", "Contact"],
]);

export const NAV_ICON_NAMES = ["Home", "Clapperboard", "Cpu", "Briefcase", "User", "Mail", "GraduationCap", "Award", "FileText", "Star", "Sparkles", "Globe", "Link"];
export const GROUP_ICON_NAMES = ["Smartphone", "ServerCog", "Workflow", "Database", "Wrench", "Globe", "LayoutGrid", "Cpu", "Code2", "Cloud", "Palette", "ShieldCheck", "Layers"];
export const PROJECT_STATUS_OPTIONS = opt(...PROJECT_STATUS_LIST);
export const PROJECT_MEDIA_ROLES = labelled([
  ["art", "Poster key art (cover / device screen)"],
  ["logo", "App logo / icon"],
  ["banner", "Project page banner"],
  ["thumbnail", "Thumbnail"],
  ["gallery", "Gallery image"],
  ["mobile", "Mobile screenshot"],
  ["desktop", "Desktop screenshot"],
  ["video", "Demo video"],
  ["videoThumb", "Video thumbnail"],
]);
export const STRENGTH_VISUALS = labelled([
  ["", "Automatic (from the title)"],
  ["app", "App building itself"],
  ["api", "Requests to an API"],
  ["jwt", "Token being verified"],
  ["state", "State libraries"],
  ["db", "Databases"],
  ["debug", "Bug being fixed"],
  ["testing", "Checklist"],
  ["play", "Release going live"],
  ["other", "No picture"],
]);
export const SOCIAL_PLATFORMS = labelled([
  ["github", "GitHub"],
  ["linkedin", "LinkedIn"],
  ["x", "X (Twitter)"],
  ["instagram", "Instagram"],
  ["youtube", "YouTube"],
  ["dribbble", "Dribbble"],
  ["behance", "Behance"],
  ["medium", "Medium"],
  ["website", "Website"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["other", "Other"],
]);

const focus = (name: string, label: string): FieldDef => ({ name, label, type: "number", min: 0, maxValue: 100, step: 1, default: 50, help: "Percent from the left/top — where the face sits." });

/* ---------------------------------------------------------------- modules */

export const MODULES: Record<string, ModuleDef> = {
  profile: {
    key: "profile",
    model: "profile",
    kind: "singleton",
    title: "Personal Profile",
    singular: "profile",
    description: "Your name, titles and contact details. Every section that shows your name or title reads it from here.",
    primary: "fullName",
    fields: [
      { name: "fullName", label: "Full name", type: "text", required: true, max: 120, group: "Name" },
      { name: "displayName", label: "Display name", type: "text", max: 80, help: "Short name used in sentences (\"I’m …\"). Empty = first name." },
      { name: "firstName", label: "First name", type: "text", max: 80 },
      { name: "lastName", label: "Last name", type: "text", max: 80 },
      { name: "brand", label: "Brand / logo text", type: "text", required: true, max: 40, help: "The wordmark in the navigation and page titles (e.g. SABARI)." },
      { name: "title", label: "Primary title", type: "text", required: true, max: 80, group: "Titles", placeholder: "Flutter Developer" },
      { name: "secondaryTitle", label: "Secondary title", type: "text", max: 80, placeholder: "Full-Stack Developer" },
      { name: "tagline", label: "Tagline", type: "text", max: 160 },
      { name: "shortIntro", label: "Short introduction", type: "textarea", max: 600, wide: true, group: "About you", help: "Hero description and default meta description." },
      { name: "summary", label: "Professional summary", type: "textarea", max: 2000, wide: true },
      { name: "bio", label: "Bio", type: "textarea", max: 4000, wide: true },
      { name: "experience", label: "Years of experience", type: "text", max: 40, placeholder: "1+ year" },
      { name: "location", label: "Location", type: "text", max: 120, placeholder: "City, Country" },
      { name: "email", label: "Email", type: "email", max: 200, group: "Contact" },
      { name: "phone", label: "Phone", type: "text", max: 40 },
      { name: "openToWork", label: "Open to work", type: "boolean", default: true },
      { name: "availability", label: "Availability label", type: "text", max: 60, placeholder: "Open to work" },
    ],
  },

  images: {
    key: "images",
    model: "profileImage",
    kind: "collection",
    title: "Profile Images",
    singular: "image slot",
    description: "Every place a photo appears has its own slot. Changing one slot never changes another.",
    primary: "label",
    secondary: ["key"],
    orderable: true,
    creatable: true,
    deletable: true,
    fields: [
      { name: "key", label: "Slot key", type: "slug", required: true, max: 60, fixed: true, help: "Lower-case letters, digits and dashes." },
      { name: "label", label: "Name", type: "text", required: true, max: 80 },
      { name: "description", label: "Where it appears", type: "textarea", max: 300, wide: true },
      { name: "mediaId", label: "Image (desktop)", type: "media", accept: "image", default: null },
      { name: "mobileMediaId", label: "Image for phones (optional)", type: "media", accept: "image", default: null },
      { name: "alt", label: "Alt text", type: "text", max: 200, tokens: true, wide: true, help: "Describes the photo for screen readers." },
      focus("focusX", "Focus X"),
      focus("focusY", "Focus Y"),
    ],
  },

  intro: {
    key: "intro",
    model: "introSettings",
    kind: "singleton",
    title: "Intro / Opening",
    singular: "opening",
    description: "The series-style opening (name reveal, portrait and PLAY). The animation itself is unchanged.",
    primary: "displayName",
    fields: [
      { name: "displayName", label: "Name on screen", type: "text", max: 24, help: "Empty = your full name in capitals." },
      { name: "designations", label: "Designations", type: "tags", max: 4, help: "Empty = primary and secondary titles." },
      { name: "seriesMark", label: "Series mark", type: "text", max: 3 },
      { name: "seriesLabel", label: "Series label", type: "text", max: 40 },
      { name: "playLabel", label: "Play button text", type: "text", required: true, max: 20 },
      { name: "title", label: "Screen-reader title", type: "text", max: 200, tokens: true, wide: true },
      { name: "backgroundMediaId", label: "Background image or video", type: "media", accept: "image|video", default: null, group: "Look" },
      { name: "backgroundOpacity", label: "Background opacity (%)", type: "number", min: 0, maxValue: 100, step: 1, default: 35 },
      { name: "textColor", label: "Text colour", type: "color", help: "Empty = the design's colour." },
      { name: "accentColor", label: "Accent colour", type: "color", help: "Empty = the design's crimson." },
      { name: "speed", label: "Animation speed", type: "number", min: 0.5, maxValue: 2, step: 0.05, default: 1, help: "1 = original timing." },
      { name: "scrollText", label: "Scroll indicator text", type: "text", max: 20 },
      { name: "showScrollIndicator", label: "Show scroll indicator", type: "boolean", default: false },
    ],
  },

  viewers: {
    key: "viewers",
    model: "profileSelection",
    kind: "collection",
    title: "Profile Selection",
    singular: "profile card",
    description: "The “Who’s exploring?” cards. Each card’s photo is its own image slot (Profile Images).",
    primary: "name",
    secondary: ["subtitle"],
    orderable: true,
    toggle: "enabled",
    toggleLabel: "Shown",
    creatable: true,
    deletable: true,
    fields: [
      { name: "key", label: "Key", type: "slug", required: true, max: 40, fixed: true },
      { name: "name", label: "Name", type: "text", required: true, max: 24 },
      { name: "subtitle", label: "Subtitle", type: "text", max: 60 },
      { name: "description", label: "Description", type: "textarea", max: 300, wide: true },
      { name: "shortLabel", label: "Short label", type: "text", max: 30 },
      { name: "startSection", label: "Opens at", type: "select", options: SECTION_OPTIONS, default: "home" },
      { name: "focusSection", label: "Highlights", type: "select", options: SECTION_OPTIONS, default: "home" },
      { name: "accent", label: "Accent colour", type: "color", required: true, group: "Colours", default: "#E50924" },
      { name: "accent2", label: "Second accent", type: "color", default: "#FF3348" },
      { name: "tint", label: "Background tint", type: "color", default: "#3A0710" },
      { name: "glow", label: "Glow", type: "color", default: "rgba(229, 9, 36, 0.55)" },
      {
        name: "artwork",
        label: "Artwork when there is no photo",
        type: "select",
        options: labelled([
          ["", "Initial letter"],
          ["recruiter", "Recruiter artwork"],
          ["projects", "Projects artwork"],
          ["creative", "Creative artwork"],
        ]),
        default: "",
      },
      { name: "backgroundMediaId", label: "Background image", type: "media", accept: "image", default: null },
      { name: "enabled", label: "Shown", type: "boolean", default: true },
    ],
  },

  hero: {
    key: "hero",
    model: "heroSettings",
    kind: "singleton",
    title: "Hero",
    singular: "hero",
    description: "The first screen of the home page. Empty fields use your Personal Profile.",
    primary: "heading",
    fields: [
      { name: "heading", label: "Heading", type: "text", required: true, max: 120, tokens: true, default: "Building Digital Experiences.", defaultAccent: "Experiences.", help: "Split into parts; each part white, brand red or any exact colour." },
      { name: "headingAccent", label: "Accent word(s)", type: "text", max: 2000, help: "Words of the heading shown in crimson." },
      { name: "name", label: "Name", type: "text", max: 80, help: "Empty = full name." },
      { name: "primaryDesignation", label: "Primary designation", type: "text", max: 80, help: "Empty = primary title." },
      { name: "secondaryDesignation", label: "Secondary designation", type: "text", max: 80, help: "Empty = secondary title." },
      { name: "description", label: "Description", type: "textarea", max: 600, wide: true, tokens: true, help: "Empty = short introduction." },
      { name: "experienceText", label: "Experience text", type: "text", max: 60 },
      { name: "location", label: "Location", type: "text", max: 120 },
      { name: "showAvailability", label: "Show availability", type: "boolean", default: false },
      { name: "availabilityText", label: "Availability text", type: "text", max: 60 },
      { name: "ctaText", label: "Main button text", type: "text", required: true, max: 40, group: "Buttons" },
      { name: "ctaLink", label: "Main button link", type: "url", required: true, max: 300, placeholder: "/#projects" },
      { name: "showResume", label: "Show resume button", type: "boolean", default: true },
      { name: "resumeText", label: "Resume button text", type: "text", max: 40, help: "Empty = the resume label." },
      { name: "showSocial", label: "Show social links", type: "boolean", default: true },
      { name: "backgroundMediaId", label: "Background image", type: "media", accept: "image", default: null, group: "Look" },
    ],
  },

  navItems: {
    key: "navItems",
    model: "navigationItem",
    kind: "collection",
    title: "Navigation links",
    singular: "navigation link",
    description: "Menu items in the order shown. Section links scroll smoothly on the home page.",
    primary: "label",
    secondary: ["sectionId", "href"],
    orderable: true,
    toggle: "enabled",
    toggleLabel: "Shown",
    creatable: true,
    deletable: true,
    fields: [
      { name: "label", label: "Label", type: "text", required: true, max: 30 },
      { name: "sectionId", label: "Goes to", type: "select", options: [...SECTION_OPTIONS, { value: "link", label: "Another link (enter below)" }], default: "home" },
      { name: "href", label: "Link", type: "url", max: 300, help: "Empty = the chosen section. For “Another link”, any https:// or /path." },
      { name: "hint", label: "Search hint", type: "text", max: 120 },
      { name: "icon", label: "Icon", type: "select", options: opt(...NAV_ICON_NAMES), default: "Link" },
      { name: "showInTabBar", label: "Show in the phone tab bar", type: "boolean", default: false },
      { name: "enabled", label: "Shown", type: "boolean", default: true },
    ],
  },

  navSettings: {
    key: "navSettings",
    model: "navigationSettings",
    kind: "singleton",
    title: "Navigation settings",
    singular: "navigation settings",
    description: "Logo and buttons of the navigation bar.",
    primary: "logoText",
    fields: [
      { name: "logoText", label: "Logo text", type: "text", required: true, max: 40 },
      { name: "logoMediaId", label: "Logo image (optional)", type: "media", accept: "image", default: null, help: "Replaces the logo text when set." },
      { name: "showResumeButton", label: "Show resume button", type: "boolean", default: true },
      { name: "resumeButtonLabel", label: "Resume button label", type: "text", max: 30 },
      { name: "showProfileSwitcher", label: "Show profile switcher", type: "boolean", default: true },
      { name: "showSearch", label: "Show search (Ctrl K)", type: "boolean", default: true },
    ],
  },

  sections: {
    key: "sections",
    model: "sectionContent",
    kind: "collection",
    idField: "key",
    title: "Section headings",
    singular: "section heading",
    description: "Headings of the home-page sections and story chapters. Tokens such as {projects} keep counts true.",
    primary: "title",
    secondary: ["key"],
    fields: [
      { name: "eyebrow", label: "Eyebrow", type: "text", max: 60 },
      { name: "title", label: "Title", type: "text", required: true, max: 120, tokens: true },
      { name: "accent", label: "Accent word(s)", type: "text", max: 2000 },
      { name: "subtitle", label: "Subtitle", type: "text", max: 120, tokens: true },
      { name: "description", label: "Description", type: "textarea", max: 4000, wide: true, tokens: true },
    ],
  },

  special: {
    key: "special", model: "specialSection", kind: "singleton", title: "Special Episode", singular: "section",
    description: "Cricket section and navigation visibility.", primary: "heading",
    fields: [
      { name: "heading", label: "Heading", type: "text", required: true, max: 70, default: "Special Episode", defaultAccent: "", accentFallback: "lastWord", help: "Without colours of your own, the last word appears in red." },
      { name: "headingAccent", label: "Heading colours", type: "text", max: 2000 },
      { name: "subtitle", label: "Subtitle", type: "text", required: true, max: 180 },
      { name: "description", label: "Introduction (hidden from layout)", type: "textarea", wide: true, max: 1600 },
      { name: "enabled", label: "Show section and navigation link", type: "boolean", default: true },
    ],
  },
  episodes: {
    key: "episodes", model: "specialEpisode", kind: "collection", title: "Episode cards", singular: "episode",
    description: "Drag to reorder. Leave the detail image empty to use the poster.", primary: "title", secondary: ["category"],
    orderable: true, toggle: "enabled", toggleLabel: "Shown", creatable: true, deletable: true, duplicable: true,
    fields: [
      {
        name: "title",
        label: "Title",
        type: "text",
        required: true,
        max: 80,
        help: "Shown on the poster and in the episode. Choose “Coloured parts” to colour words, e.g. CRICKET in white and LIFE in red.",
        headingPreview: "font-display text-[clamp(1.9rem,4vw,2.6rem)] leading-[0.92] tracking-[0.02em] text-[#eee] uppercase",
      },
      { name: "accent", label: "Title colours", type: "text", max: 2000 },
      { name: "category", label: "Category (admin list only)", type: "text", max: 70 },
      { name: "description", label: "Description", type: "textarea", required: true, wide: true, max: 2000 },
      { name: "enabled", label: "Show episode", type: "boolean", default: true },
      { name: "artwork", label: "Built-in poster", type: "select", default: "match", options: labelled([["news","Cricket ball"],["match","Stadium"],["field","On the field"],["king","Virat Kohli"],["red","RCB match"]]) },
      ...["poster", "detail"].flatMap((key): FieldDef[] => [
        { name: key+"Id", group: key === "poster" ? "Poster" : "Detail background", label: "Custom photograph", type: "media", accept: "image", default: null, wide: true },
        { name: key+"X", label: "Horizontal focus (%)", type: "number", min: 0, maxValue: 100, step: 1, default: 50 },
        { name: key+"Y", label: "Vertical focus (%)", type: "number", min: 0, maxValue: 100, step: 1, default: 50 },
      ]),
    ],
  },

  about: {
    key: "about",
    model: "aboutContent",
    kind: "singleton",
    title: "About",
    singular: "about section",
    description: "The About section. Its photo is the About image slot (Profile Images).",
    primary: "heading",
    fields: [
      { name: "eyebrow", label: "Eyebrow", type: "text", max: 60 },
      { name: "heading", label: "Heading", type: "text", required: true, max: 80, default: "About Me", defaultAccent: "Me" },
      { name: "headingAccent", label: "Accent word(s)", type: "text", max: 2000 },
      { name: "intro", label: "Introduction", type: "textarea", max: 1200, wide: true, tokens: true },
      { name: "shortBio", label: "Short bio", type: "textarea", max: 1200, wide: true, tokens: true },
      { name: "detailedBio", label: "Detailed bio", type: "textarea", max: 4000, wide: true, tokens: true },
      { name: "availabilityText", label: "“What’s next” text", type: "textarea", max: 400, wide: true, tokens: true },
      { name: "showContactCard", label: "Show the “What’s next” card", type: "boolean", default: true },
      { name: "showStory", label: "Show “The story so far”", type: "boolean", default: true },
    ],
  },

  aboutBlocks: {
    key: "aboutBlocks",
    model: "aboutBlock",
    kind: "collection",
    title: "About chapters",
    singular: "chapter",
    description: "The numbered chapter cards in the About section.",
    primary: "title",
    secondary: ["body"],
    orderable: true,
    toggle: "enabled",
    toggleLabel: "Shown",
    creatable: true,
    deletable: true,
    duplicable: true,
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 80 },
      { name: "body", label: "Text", type: "textarea", required: true, max: 1200, wide: true, tokens: true },
      { name: "kind", label: "Kind", type: "select", options: labelled([["chapter", "Chapter"], ["highlight", "Highlight"]]), default: "chapter" },
      { name: "icon", label: "Icon (optional)", type: "text", max: 40 },
      { name: "enabled", label: "Shown", type: "boolean", default: true },
    ],
  },

  experience: {
    key: "experience",
    model: "experience",
    kind: "collection",
    title: "Work Experience",
    singular: "role",
    description: "Roles in the order shown (newest first is conventional).",
    primary: "title",
    secondary: ["company", "startDate"],
    orderable: true,
    toggle: "published",
    toggleLabel: "Published",
    creatable: true,
    deletable: true,
    duplicable: true,
    fields: [
      { name: "company", label: "Company", type: "text", required: true, max: 120, group: "Company information" },
      { name: "title", label: "Job title", type: "text", required: true, max: 100 },
      { name: "logoMediaId", label: "Company logo", type: "media", accept: "image", default: null },
      { name: "location", label: "Location", type: "text", max: 120 },
      { name: "employmentType", label: "Employment type", type: "select", options: opt("Full-time", "Part-time", "Internship", "Contract", "Freelance", "Apprenticeship"), default: "Full-time", group: "Employment details" },
      { name: "startDate", label: "Start", type: "month", required: true },
      { name: "endDate", label: "End", type: "month", help: "Leave empty while it is your current role." },
      { name: "current", label: "Current role", type: "boolean", default: false },
      { name: "description", label: "Description", type: "textarea", max: 1500, wide: true, group: "Responsibilities and achievements" },
      { name: "responsibilities", label: "Responsibilities", type: "list", max: 20, wide: true },
      { name: "achievements", label: "Achievements", type: "list", max: 12, wide: true },
      { name: "technologies", label: "Technologies", type: "tags", max: 30, wide: true, group: "Technologies used" },
      { name: "website", label: "Company website", type: "url", max: 500, group: "Display settings", placeholder: "https://…" },
      { name: "accentColor", label: "Accent colour", type: "color", help: "Empty = the design's red." },
      { name: "published", label: "Published", type: "boolean", default: true },
    ],
  },

  education: {
    key: "education",
    model: "education",
    kind: "collection",
    title: "Education",
    singular: "education entry",
    description: "Every degree in the Education section, each with its own college photo. Drag to set the display order; switch an entry off to hide it.",
    primary: "degree",
    secondary: ["institution", "startDate"],
    orderable: true,
    toggle: "published",
    toggleLabel: "Published",
    creatable: true,
    deletable: true,
    duplicable: true,
    fields: [
      { name: "degree", label: "Degree / course", type: "text", required: true, max: 160 },
      { name: "specialization", label: "Specialization", type: "text", max: 160, placeholder: "Computer Science" },
      { name: "institution", label: "College name", type: "text", required: true, max: 160 },
      { name: "website", label: "Institution website", type: "url", max: 500, placeholder: "https://…" },
      { name: "location", label: "Location", type: "text", max: 120 },
      { name: "startDate", label: "Start (month and year)", type: "month" },
      { name: "endDate", label: "End (month and year)", type: "month" },
      { name: "score", label: "CGPA / percentage", type: "text", max: 60, placeholder: "CGPA 8.0 or 82%", help: "Written as “CGPA 8.0” it is drawn as a ring out of 10; anything else is shown as written." },
      { name: "imageMediaId", label: "College photo", type: "media", accept: "image", default: null, group: "College photo", help: "Shown large on this degree’s card (landscape, 16:10 works best). JPG, PNG or WebP up to 15 MB — full-resolution (HD / 4K) photos are kept at their full size and resized for each screen." },
      { name: "imageAlt", label: "Photo alt text", type: "text", max: 200, wide: true, placeholder: "Entrance and signboard of the college, Coimbatore", help: "Describes the photo for screen readers. Left empty, “<college name> campus” is used." },
      { name: "imagePosition", label: "Photo focus", type: "text", max: 20, placeholder: "50% 50%", help: "Which part stays in frame when the card crops the photo: horizontal % then vertical %, e.g. “50% 30%” keeps the upper middle." },
      { name: "imageCredit", label: "Photo credit", type: "text", max: 200, placeholder: "Photo: Name / Wikimedia Commons, CC BY-SA 3.0", help: "Required when the photo is not yours (shown small under the card). Leave empty for your own photo." },
      { name: "imageCreditUrl", label: "Photo credit link", type: "url", max: 500 },
      { name: "logoMediaId", label: "College logo (optional)", type: "media", accept: "image", default: null, group: "Details", help: "A small mark beside the college name." },
      { name: "description", label: "College description", type: "textarea", max: 1500, wide: true },
      { name: "details", label: "Details", type: "list", max: 12, wide: true },
      { name: "published", label: "Published", type: "boolean", default: true },
    ],
  },

  skillCategories: {
    key: "skillCategories",
    model: "skillCategory",
    kind: "collection",
    title: "Skill categories",
    singular: "skill category",
    description: "“Universe” = My Skill Universe; “Story” = Technical Skills; “Core” = the core stack and its two orbits.",
    primary: "title",
    secondary: ["placement", "key"],
    orderable: true,
    toggle: "enabled",
    toggleLabel: "Shown",
    creatable: true,
    deletable: true,
    fields: [
      {
        name: "placement",
        label: "Section",
        type: "select",
        options: labelled([
          ["universe", "My Skill Universe (home)"],
          ["story", "Technical Skills (Skills section)"],
          ["core", "Core stack spotlight"],
        ]),
        default: "story",
        fixed: true,
        help: "Core uses the keys core, orbit-inner and orbit-outer.",
      },
      { name: "key", label: "Key", type: "slug", required: true, max: 40 },
      { name: "title", label: "Title", type: "text", required: true, max: 80 },
      { name: "description", label: "Tagline", type: "textarea", max: 300, wide: true },
      { name: "color", label: "Colour", type: "color" },
      { name: "icon", label: "Icon", type: "select", options: [{ value: "", label: "None" }, ...opt(...GROUP_ICON_NAMES)], default: "" },
      { name: "enabled", label: "Shown", type: "boolean", default: true },
    ],
  },

  skills: {
    key: "skills",
    model: "skill",
    kind: "collection",
    title: "Skills",
    singular: "skill",
    description: "Technologies in a category, in the order shown.",
    primary: "name",
    secondary: ["label"],
    orderable: true,
    toggle: "enabled",
    toggleLabel: "Shown",
    creatable: true,
    deletable: true,
    parent: { field: "categoryId", module: "skillCategories" },
    fields: [
      { name: "name", label: "Technology", type: "text", required: true, max: 60, help: "The real name (used for its brand icon and evidence)." },
      { name: "label", label: "Display label (optional)", type: "text", max: 60 },
      { name: "icon", label: "Icon override (optional)", type: "text", max: 60 },
      { name: "enabled", label: "Shown", type: "boolean", default: true },
    ],
  },

  strengths: {
    key: "strengths",
    model: "strength",
    kind: "collection",
    title: "What I Bring",
    singular: "strength",
    description: "The capability cards of “What I Bring”, shown in the Skills section after Technical Skills.",
    primary: "title",
    secondary: ["description"],
    orderable: true,
    toggle: "visible",
    toggleLabel: "Shown",
    creatable: true,
    deletable: true,
    duplicable: true,
    fields: [
      {
        name: "title",
        label: "Title",
        type: "text",
        required: true,
        max: 140,
        accentFallback: { field: "category" },
        headingPreview: "font-display text-[1.75rem] leading-tight text-white",
      },
      { name: "accent", label: "Title colours", type: "text", max: 2000 },
      { name: "visual", label: "Animated picture", type: "select", options: STRENGTH_VISUALS, default: "" },
      {
        name: "description",
        label: "Supporting line (the evidence under the main text)",
        type: "textarea",
        max: 4000,
        wide: true,
        tokens: true,
        help: "Tokens such as {play_titles} fill in your app names.",
      },
      { name: "details", label: "Card details", type: "json", schema: strengthDetailsSchema, default: {} },
      { name: "category", label: "Legacy accent words", type: "text", max: 60, help: "Older cards: title words shown in red when no title colours are set." },
      { name: "icon", label: "Icon (optional)", type: "text", max: 40 },
      { name: "visible", label: "Shown", type: "boolean", default: true },
    ],
  },

  projects: {
    key: "projects",
    model: "project",
    kind: "collection",
    title: "Projects",
    singular: "project",
    description: "Every project has its own images; changing one never touches another.",
    primary: "title",
    secondary: ["category", "status"],
    orderable: true,
    toggle: "published",
    toggleLabel: "Published",
    creatable: true,
    deletable: true,
    duplicable: true,
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 80, group: "Basics" },
      { name: "slug", label: "URL slug", type: "slug", required: true, max: 60, help: "The page address: /projects/<slug>." },
      { name: "tagline", label: "Tagline", type: "text", max: 160 },
      { name: "category", label: "Category", type: "text", required: true, max: 60, placeholder: "Flutter Application" },
      { name: "platform", label: "Platform", type: "text", required: true, max: 60, default: "Mobile", placeholder: "Android / Web Integration" },
      { name: "status", label: "Status", type: "select", options: PROJECT_STATUS_OPTIONS, required: true, default: "In development" },
      { name: "featured", label: "Featured", type: "boolean", default: false },
      { name: "published", label: "Published", type: "boolean", default: true },
      { name: "summary", label: "Short description", type: "textarea", required: true, max: 400, wide: true, group: "Story" },
      { name: "overview", label: "Full description", type: "textarea", required: true, max: 4000, wide: true },
      { name: "problem", label: "The problem", type: "textarea", max: 2000, wide: true },
      { name: "solution", label: "The solution", type: "textarea", max: 2000, wide: true },
      { name: "contribution", label: "My contribution", type: "textarea", max: 3000, wide: true },
      { name: "challenges", label: "Development challenges", type: "list", max: 20, wide: true },
      { name: "outcomes", label: "Project outcomes", type: "list", max: 20, wide: true },
      { name: "features", label: "Main features", type: "list", max: 30, wide: true },
      { name: "technologies", label: "Technologies", type: "tags", max: 30, wide: true, group: "Technology" },
      { name: "development", label: "Development details", type: "list", max: 20, wide: true },
      { name: "demoUrl", label: "Live demo URL", type: "url", max: 500, group: "Links" },
      { name: "githubUrl", label: "GitHub URL", type: "url", max: 500 },
      { name: "playStoreUrl", label: "Google Play URL", type: "url", max: 500 },
      { name: "appStoreUrl", label: "App Store URL", type: "url", max: 500 },
      { name: "startDate", label: "Started", type: "month" },
      { name: "completionDate", label: "Completed", type: "month" },
      { name: "accent", label: "Accent colour", type: "color", required: true, default: "#E50924", group: "Look" },
      { name: "themeFrom", label: "Gradient from", type: "color", required: true, default: "#2A0A10" },
      { name: "themeTo", label: "Gradient to", type: "color", required: true, default: "#0B0B0D" },
      {
        name: "artKind",
        label: "Poster style",
        type: "select",
        options: labelled([
          ["emblem", "Automatic — the uploaded poster, or the emblem when there is no poster"],
          ["cover", "Cover photo (the poster key art image)"],
          ["device", "Phone mock-up (key art = the app screen)"],
          ["emblemOnly", "Emblem only (ignore an uploaded poster)"],
        ]),
        default: "emblem",
      },
      {
        name: "artIcon",
        label: "Emblem icon (no logo)",
        type: "select",
        options: PROJECT_ICONS.map(([value, label]) => ({ value, label })),
        default: "",
      },
      { name: "artPosition", label: "Cover focus (CSS object-position)", type: "text", max: 40, placeholder: "50% 30%" },
      { name: "titleSegments", label: "Title parts and colours", type: "json", schema: segmentsSchema, default: [] },
      { name: "appearance", label: "Appearance", type: "json", schema: appearanceSchema, default: {} },
      { name: "linkSettings", label: "Link buttons", type: "json", schema: linkSettingsSchema, default: {} },
      { name: "customLinks", label: "Extra buttons", type: "json", schema: customLinksSchema, default: [] },
    ],
  },

  projectMedia: {
    key: "projectMedia",
    model: "projectMedia",
    kind: "collection",
    title: "Project images",
    singular: "project image",
    description: "Images of one project.",
    primary: "role",
    secondary: ["alt"],
    orderable: true,
    creatable: true,
    deletable: true,
    parent: { field: "projectId", module: "projects" },
    fields: [
      { name: "mediaId", label: "Image", type: "media", accept: "image", required: true },
      { name: "role", label: "Used as", type: "select", options: PROJECT_MEDIA_ROLES, default: "gallery" },
      { name: "alt", label: "Alt text", type: "text", max: 200, wide: true },
      { name: "caption", label: "Caption", type: "text", max: 200, wide: true },
    ],
  },

  certifications: {
    key: "certifications",
    model: "certification",
    kind: "collection",
    title: "Certifications & Achievements",
    singular: "certification or achievement",
    description: "Shown in the Education section once at least one is published.",
    primary: "title",
    secondary: ["issuer", "issueDate"],
    orderable: true,
    toggle: "published",
    toggleLabel: "Published",
    creatable: true,
    deletable: true,
    duplicable: true,
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 160 },
      { name: "kind", label: "Kind", type: "select", options: labelled([["certificate", "Certificate"], ["award", "Award"], ["achievement", "Achievement"], ["course", "Course"]]), default: "certificate" },
      { name: "issuer", label: "Issuer", type: "text", max: 120 },
      { name: "issueDate", label: "Date", type: "month" },
      { name: "description", label: "Description", type: "textarea", max: 1000, wide: true },
      { name: "imageMediaId", label: "Image", type: "media", accept: "image", default: null },
      { name: "verificationUrl", label: "Verification URL", type: "url", max: 500 },
      { name: "published", label: "Published", type: "boolean", default: true },
    ],
  },

  resumeSettings: {
    key: "resumeSettings",
    model: "resumeSettings",
    kind: "singleton",
    title: "Resume settings",
    singular: "resume settings",
    description: "Label and visibility of every resume button.",
    primary: "buttonLabel",
    fields: [
      { name: "buttonLabel", label: "Button label", type: "text", required: true, max: 40 },
      { name: "visible", label: "Show resume buttons", type: "boolean", default: true },
    ],
  },

  social: {
    key: "social",
    model: "socialLink",
    kind: "collection",
    title: "Social links",
    singular: "social link",
    description: "Links shown in the hero, footer and contact section.",
    primary: "label",
    secondary: ["url"],
    orderable: true,
    toggle: "enabled",
    toggleLabel: "Shown",
    creatable: true,
    deletable: true,
    fields: [
      { name: "platform", label: "Platform", type: "select", options: SOCIAL_PLATFORMS, default: "website" },
      { name: "label", label: "Label", type: "text", required: true, max: 40 },
      { name: "url", label: "URL", type: "url", required: true, max: 500 },
      { name: "handle", label: "Handle / display text", type: "text", max: 80 },
      { name: "iconMediaId", label: "Icon (optional)", type: "media", accept: "image", default: null, help: "GitHub and LinkedIn have built-in icons." },
      { name: "showInHero", label: "Show in hero", type: "boolean", default: false },
      { name: "showInFooter", label: "Show in footer", type: "boolean", default: true },
      { name: "showInContact", label: "Show in contact", type: "boolean", default: true },
      { name: "enabled", label: "Shown", type: "boolean", default: true },
    ],
  },

  contact: {
    key: "contact",
    model: "contactSettings",
    kind: "singleton",
    title: "Contact section",
    singular: "contact section",
    description: "The closing contact section. The email and phone come from your Personal Profile.",
    primary: "heading",
    fields: [
      { name: "eyebrow", label: "Eyebrow", type: "text", max: 60 },
      { name: "heading", label: "Heading", type: "text", required: true, max: 120, default: "Let’s Build Something Extraordinary.", defaultAccent: "Extraordinary." },
      { name: "headingAccent", label: "Accent word(s)", type: "text", max: 2000 },
      { name: "description", label: "Description", type: "textarea", max: 600, wide: true, tokens: true },
      { name: "buttonText", label: "Button text", type: "text", required: true, max: 40 },
      { name: "emailSubject", label: "Email subject", type: "text", max: 160, tokens: true },
      { name: "showLocation", label: "Show location", type: "boolean", default: true },
      { name: "showPhone", label: "Show phone", type: "boolean", default: false },
      { name: "portfolioUrl", label: "Portfolio / website URL", type: "url", max: 500 },
    ],
  },

  settings: {
    key: "settings",
    model: "websiteSettings",
    kind: "singleton",
    title: "Website Settings",
    singular: "website settings",
    description: "Site-wide options. Colours here only override the design when set; image slots are never affected.",
    primary: "siteTitle",
    fields: [
      { name: "siteTitle", label: "Site title", type: "text", required: true, max: 120, tokens: true, group: "Identity" },
      { name: "siteDescription", label: "Site description", type: "textarea", required: true, max: 400, wide: true, tokens: true },
      { name: "faviconMediaId", label: "Favicon (square PNG)", type: "media", accept: "image", default: null },
      { name: "logoMediaId", label: "Site logo", type: "media", accept: "image", default: null },
      { name: "defaultImageMediaId", label: "Default image", type: "media", accept: "image", default: null },
      { name: "primaryColor", label: "Primary colour", type: "color", group: "Colours (empty = original design)" },
      { name: "secondaryColor", label: "Secondary colour", type: "color" },
      { name: "accentColor", label: "Name accent colour", type: "color" },
      { name: "backgroundColor", label: "Background colour", type: "color" },
      { name: "footerText", label: "Footer text", type: "textarea", max: 400, wide: true, tokens: true, group: "Footer" },
      { name: "copyrightText", label: "Copyright", type: "text", max: 200, tokens: true },
      { name: "footerCredit", label: "Credit line", type: "text", max: 200 },
      { name: "showProjects", label: "Show Projects", type: "boolean", default: true, group: "Sections" },
      { name: "showSkills", label: "Show Skills", type: "boolean", default: true },
      { name: "showStory", label: "Show Experience, Education and What I Bring", type: "boolean", default: true },
      { name: "showAbout", label: "Show About", type: "boolean", default: true },
      { name: "showContact", label: "Show Contact", type: "boolean", default: true },
      { name: "cursorEnabled", label: "Custom cursor", type: "boolean", default: true, group: "Motion" },
      { name: "reduceMotion", label: "Reduce motion for everyone", type: "boolean", default: false },
      { name: "showScrollCue", label: "Show scroll cue", type: "boolean", default: true },
      { name: "scrollCueText", label: "Scroll cue text", type: "text", max: 20 },
      { name: "maintenanceMode", label: "Maintenance mode", type: "boolean", default: false, group: "Maintenance" },
      { name: "maintenanceMessage", label: "Maintenance message", type: "textarea", max: 400, wide: true },
      { name: "theme", label: "Theme & Appearance", type: "json", schema: themeSchema, default: {} },
      { name: "motion", label: "Animation & cursor", type: "json", schema: motionSchema, default: {} },
      { name: "layout", label: "Section layout", type: "json", schema: layoutSchema, default: {} },
      { name: "summary", label: "Professional Summary", type: "json", schema: summarySchema, default: {} },
      { name: "siteText", label: "Site text", type: "json", schema: siteTextSchema, default: {} },
    ],
  },

  seo: {
    key: "seo",
    model: "sEOSettings",
    kind: "singleton",
    title: "SEO",
    singular: "SEO settings",
    description: "Search and social-share metadata used by every public page.",
    primary: "title",
    fields: [
      { name: "title", label: "Meta title", type: "text", required: true, max: 120, tokens: true },
      { name: "titleTemplate", label: "Title template", type: "text", max: 120, tokens: true, help: "%s is replaced by the page title, e.g. “%s | SABARI”." },
      { name: "description", label: "Meta description", type: "textarea", required: true, max: 400, wide: true, tokens: true },
      { name: "keywords", label: "Keywords", type: "tags", max: 30, wide: true },
      { name: "ogTitle", label: "Share title", type: "text", max: 120, tokens: true },
      { name: "ogDescription", label: "Share description", type: "textarea", max: 400, wide: true, tokens: true },
      { name: "ogImageId", label: "Share image (1200 × 630)", type: "media", accept: "image", default: null },
      { name: "twitterCard", label: "Twitter card", type: "select", options: labelled([["summary_large_image", "Large image"], ["summary", "Summary"]]), default: "summary_large_image" },
      { name: "robotsIndex", label: "Allow search engines", type: "boolean", default: true },
    ],
  },
};

export type ModuleKey = keyof typeof MODULES;

export function getModule(key: string): ModuleDef | null {
  return Object.prototype.hasOwnProperty.call(MODULES, key) ? MODULES[key] : null;
}

/* ---------------------------------------------------------------- value checks (shared) */

export const isSafeColor = (v: string) => /^#[0-9a-f]{3,8}$/i.test(v) || /^(rgb|hsl)a?\([\d\s.,%/]+\)$/i.test(v);
/** https/http/mailto/tel links, site paths (/…) and in-page anchors (#…); never javascript: or data: */
export const isSafeUrl = (v: string) => /^(https?:\/\/[^\s<>"]+|mailto:[^\s<>"]+|tel:[+\d\s()-]+|\/(?!\/)[^\s<>"]*|#[\w-]*)$/i.test(v);
export const isMonth = (v: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
export const isSlug = (v: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
export const isEmail = (v: string) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v);
