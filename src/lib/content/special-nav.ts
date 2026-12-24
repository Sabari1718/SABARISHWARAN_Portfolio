import { readLayout, sectionOrder } from "./site-config";
import { readSiteText } from "./site-text";
import { curate, specialContent } from "./special";
import { readSummary } from "./summary";
import type { SiteContent } from "./types";

/* Server side of the Special Episode (kept out of special.ts so the public SpecialEpisode component, which reads
   episodeStory from there, does not pull the zod settings schemas into the visitor's JavaScript). */

// Older immutable snapshots predate the cricket section. Add its defaults
// only when absent, never replacing an explicitly empty or hidden collection.
export function withSpecial(site: SiteContent): SiteContent {
  const special = site.special?.curated ? site.special : site.special
    ? { ...site.special, cards: curate(site.special.cards).filter(card => card.enabled) }
    : specialContent();
  const text = site.text ?? readSiteText({});
  const items = site.nav.items.filter(item => item.id !== "special-episode" && item.href !== "/#special-episode");
  const layout = readLayout(site.settings?.layout);
  if (special.enabled && !layout.hidden.includes("special")) {
    // the link sits where the section sits (admin → Section Manager): after the nearest earlier section that has a link
    const order = sectionOrder(layout);
    const at = order.indexOf("special");
    const before = order.slice(0, at).reverse().map(id => items.findIndex(item => item.id === id)).find(i => i >= 0);
    const after = order.slice(at + 1).map(id => items.findIndex(item => item.id === id)).find(i => i >= 0);
    items.splice(before !== undefined ? before + 1 : after !== undefined ? after : items.length, 0, {
      id: "special-episode", key: "special-episode", label: text["nav.special"], href: "/#special-episode",
      hint: text["nav.specialHint"], icon: "Star", showInTabBar: false,
    });
  }
  // snapshots stored before the summary and site-text settings existed: the original section and words
  const settings = site.settings && !site.settings.summary ? { ...site.settings, summary: readSummary({}) } : site.settings;
  return { ...site, settings, text, special, nav: { ...site.nav, items } };
}
