export interface AboutProfileCardConfig {
  primaryName: string;
  primaryNameColor: string;
  highlightName: string;
  highlightNameColor: string;
  primaryTitle: string;
  primaryTitleColor: string;
  separator: string;
  separatorColor: string;
  secondaryTitle: string;
  secondaryTitleColor: string;
  episodeLabel: string;
  episodeColor: string;
  showEpisode: boolean;
}

export const DEFAULT_ABOUT_PROFILE_CARD: AboutProfileCardConfig = {
  primaryName: "SABARISHWARAN",
  primaryNameColor: "#FFFFFF",
  highlightName: "S",
  highlightNameColor: "#E50914",
  primaryTitle: "Flutter Developer",
  primaryTitleColor: "#FFFFFF",
  separator: "|",
  separatorColor: "#E50914",
  secondaryTitle: "Full-Stack Developer",
  secondaryTitleColor: "#FFFFFF",
  episodeLabel: "EPISODE 01",
  episodeColor: "#E50914",
  showEpisode: true,
};

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const safeHex = (v: unknown, fallback: string) => (typeof v === "string" && HEX_RE.test(v.trim()) ? v.trim() : fallback);

export function parseAboutProfileCard(rawJson: string | undefined | null): AboutProfileCardConfig {
  if (!rawJson || !rawJson.trim().startsWith("{")) return DEFAULT_ABOUT_PROFILE_CARD;
  try {
    const p = JSON.parse(rawJson) as Partial<AboutProfileCardConfig>;
    return {
      primaryName: typeof p.primaryName === "string" ? p.primaryName : DEFAULT_ABOUT_PROFILE_CARD.primaryName,
      primaryNameColor: safeHex(p.primaryNameColor, DEFAULT_ABOUT_PROFILE_CARD.primaryNameColor),
      highlightName: typeof p.highlightName === "string" ? p.highlightName : DEFAULT_ABOUT_PROFILE_CARD.highlightName,
      highlightNameColor: safeHex(p.highlightNameColor, DEFAULT_ABOUT_PROFILE_CARD.highlightNameColor),
      primaryTitle: typeof p.primaryTitle === "string" ? p.primaryTitle : DEFAULT_ABOUT_PROFILE_CARD.primaryTitle,
      primaryTitleColor: safeHex(p.primaryTitleColor, DEFAULT_ABOUT_PROFILE_CARD.primaryTitleColor),
      separator: typeof p.separator === "string" ? p.separator : DEFAULT_ABOUT_PROFILE_CARD.separator,
      separatorColor: safeHex(p.separatorColor, DEFAULT_ABOUT_PROFILE_CARD.separatorColor),
      secondaryTitle: typeof p.secondaryTitle === "string" ? p.secondaryTitle : DEFAULT_ABOUT_PROFILE_CARD.secondaryTitle,
      secondaryTitleColor: safeHex(p.secondaryTitleColor, DEFAULT_ABOUT_PROFILE_CARD.secondaryTitleColor),
      episodeLabel: typeof p.episodeLabel === "string" ? p.episodeLabel : DEFAULT_ABOUT_PROFILE_CARD.episodeLabel,
      episodeColor: safeHex(p.episodeColor, DEFAULT_ABOUT_PROFILE_CARD.episodeColor),
      showEpisode: typeof p.showEpisode === "boolean" ? p.showEpisode : DEFAULT_ABOUT_PROFILE_CARD.showEpisode,
    };
  } catch {
    return DEFAULT_ABOUT_PROFILE_CARD;
  }
}
