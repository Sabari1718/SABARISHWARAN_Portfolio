import type { DraftRecords, MediaImage, SiteContent } from "./types";

export const specialDefaults = {
  "id": "main",
  "heading": "Special Episode",
  "subtitle": "When the laptop closes, another passion takes over.",
  "description": "Beyond development, cricket is a big part of my life. From following the latest cricket news and watching live matches to stepping onto the field myself, the game keeps me connected, inspired and competitive. A passionate Virat Kohli fan and a proud supporter of Royal Challengers Bengaluru.",
  "enabled": true
};

const originalCards = [
  {
    "id": "cricket-news",
    "title": "THE CRICKET CHRONICLES",
    "category": "CRICKET NEWS",
    "description": "Keeping up with the latest cricket news, player performances, team updates, match previews and everything happening in the world of cricket.",
    "artwork": "news",
    "sortOrder": 0
  },
  {
    "id": "cricket-match",
    "title": "LIVE & LOUD",
    "category": "MATCH DAY",
    "description": "From the first delivery to the final over, I love watching live cricket and experiencing every boundary, wicket and last-ball thriller.",
    "artwork": "match",
    "sortOrder": 1
  },
  {
    "id": "cricket-field",
    "title": "BEYOND THE BOUNDARY",
    "category": "ON THE FIELD",
    "description": "Cricket is something I enjoy playing as much as watching. Whenever I get free time, I love getting onto the field, playing with friends and enjoying the game.",
    "artwork": "field",
    "sortOrder": 2
  },
  {
    "id": "cricket-king",
    "title": "THE KING",
    "category": "VIRAT KOHLI",
    "description": "My favourite cricketer and a constant source of inspiration. His discipline, determination, passion and relentless pursuit of excellence inspire the way I approach both life and work.",
    "artwork": "king",
    "sortOrder": 3
  },
  {
    "id": "cricket-red",
    "title": "LOYALTY IN RED",
    "category": "ROYAL CHALLENGERS BENGALURU",
    "description": "Through every victory, heartbreak and unforgettable comeback, my loyalty remains the same. RCB is more than a team to me. It's an emotion.",
    "artwork": "red",
    "sortOrder": 4
  }
];

const curated: Record<string, [string, string]> = {
  "cricket-match": ["CRICKET LIFE","Watching every match, following the latest cricket news and playing whenever I get the chance."],
  "cricket-king": ["THE KING","Virat Kohli. My favourite cricketer and a constant source of inspiration."],
  "cricket-red": ["LOYALTY IN RED","Royal Challengers Bengaluru. More than a team, an emotion."],
};

// Apply the same one-time defaults to older published snapshots without writing
// to version history. Edited copy, custom images and later visibility changes win.
function curate<T extends DraftRecords["episodes"][number]>(cards: T[]): T[] {
  const legacyMatch = cards.some(c => c.id === "cricket-match" && c.enabled &&
    c.title === originalCards[1].title && c.description === originalCards[1].description);
  return cards.map(card => {
    const original = originalCards.find(c => c.id === card.id);
    if (!original || card.title !== original.title || card.description !== original.description) return card;
    const copy = curated[card.id];
    if (copy) return { ...card, title: copy[0], description: copy[1] };
    if (legacyMatch && !card.posterId && !card.detailId && card.artwork === original.artwork &&
        card.category === original.category && [card.posterX,card.posterY,card.detailX,card.detailY].every(n => n === 50)) {
      return { ...card, enabled: false };
    }
    return card;
  });
}

export const episodeDefaults: DraftRecords["episodes"] = curate(originalCards.map(card => ({
  ...card, posterId: null, detailId: null, posterX: 50, posterY: 50, detailX: 50, detailY: 50, enabled: true,
})));

export function specialContent(section = specialDefaults, episodes = episodeDefaults, image: (id: string | null) => MediaImage | null = () => null) {
  return {
    ...section,
    curated: true,
    cards: episodes.filter(card => card.enabled).sort((a,b) => a.sortOrder-b.sortOrder).map(card => ({
      ...card, poster: image(card.posterId), detail: image(card.detailId),
    })),
  };
}

// Older immutable snapshots predate the cricket section. Add its defaults
// only when absent, never replacing an explicitly empty or hidden collection.
export function withSpecial(site: SiteContent): SiteContent {
  const special = site.special?.curated ? site.special : site.special
    ? { ...site.special, cards: curate(site.special.cards).filter(card => card.enabled) }
    : specialContent();
  const items = site.nav.items.filter(item => item.id !== "special-episode" && item.href !== "/#special-episode");
  if (special.enabled) {
    const about = items.findIndex(item => item.id === "about");
    const contact = items.findIndex(item => item.id === "contact");
    items.splice(about >= 0 ? about+1 : contact >= 0 ? contact : items.length, 0, {
      id: "special-episode", key: "special-episode", label: "Special Episode", href: "/#special-episode",
      hint: "Cricket beyond development", icon: "Star", showInTabBar: false,
    });
  }
  return { ...site, special, nav: { ...site.nav, items } };
}
