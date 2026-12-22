import { readLayout, sectionOrder } from "./site-config";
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

type EpisodeStory = {
  subtitle?: string;
  paragraphs: string[];
  quote?: string;
  signoff?: string;
};

const curated: Record<string, { title: string; description: string; story: EpisodeStory }> = {
  "cricket-match": {
    title: "CRICKET LIFE",
    description: "Watching every match, following the latest cricket news and playing whenever I get the chance.",
    story: {
      subtitle: "More Than Just a Game",
      paragraphs: [
        "When my laptop closes, cricket takes over.",
        "From reading daily cricket news and following the latest updates to watching matches whenever I can, cricket has become an inseparable part of my everyday life.",
        "Whether it's an international match, a Test series or the IPL, I always find myself connected to the game. Cricket is where I find excitement, happiness and a break from the world of technology.",
      ],
      quote: "\"It's not just a sport I watch. It's a passion I live.\"",
    },
  },
  "cricket-king": {
    title: "THE KING",
    description: "Virat Kohli. My favourite cricketer and a constant source of inspiration.",
    story: {
      subtitle: "My Inspiration. My Role Model.",
      paragraphs: [
        "I grew up watching Virat Kohli, and somewhere along the way, he became more than just my favourite cricketer.",
        "His passion, discipline, determination and fearless attitude have inspired me in ways that go far beyond cricket. Watching him rise after failures taught me to believe in myself, keep working and never give up on my dreams.",
        "He is one of the biggest inspirations in my life. No matter where life takes me, the admiration and respect I have for him will always remain.",
      ],
      quote: "\"I didn't just grow up watching Virat Kohli. I grew up inspired by him.\"",
      signoff: "Forever a King Kohli fan. ❤️",
    },
  },
  "cricket-red": {
    title: "LOYALTY IN RED",
    description: "Royal Challengers Bengaluru. More than a team, an emotion.",
    story: {
      subtitle: "18 Years. One Dream. Endless Belief.",
      paragraphs: [
        "Royal Challengers Bengaluru taught me one of the most valuable lessons in life: losing is not the end of the journey.",
        "For years, I watched RCB face defeats, disappointments and heartbreak. Yet they never stopped chasing their dream. Watching them finally lift the trophy after 18 years was one of the happiest moments of my life as a cricket fan.",
        "Their journey connects deeply with my own life.",
        "After completing college, I was unsure about my future. I didn't know exactly where life would take me, but I decided to pursue mobile application development and kept working towards that goal.",
        "From learning mobile development to becoming a full-stack developer, I have faced challenges, uncertainty and setbacks. RCB's journey reminded me that success takes patience, persistence and belief.",
        "RCB is not just a cricket team to me. Their journey has been one of the inspirations behind my own growth.",
      ],
      quote: "\"They chased their dream for 18 years. They taught me to never stop chasing mine.\"",
      signoff: "Forever RCB. ❤️",
    },
  },
};

// Published snapshots store the short card summary. Only expand an unchanged
// summary so edits in the existing description field always take precedence.
export function episodeStory(card: Pick<DraftRecords["episodes"][number], "id" | "description">): EpisodeStory {
  const episode = curated[card.id];
  if (episode && card.description === episode.description) return episode.story;
  return { paragraphs: card.description.trim().split(/\r?\n\s*\n/) };
}

// Apply the same one-time defaults to older published snapshots without writing
// to version history. Edited copy, custom images and later visibility changes win.
function curate<T extends DraftRecords["episodes"][number]>(cards: T[]): T[] {
  const legacyMatch = cards.some(c => c.id === "cricket-match" && c.enabled &&
    c.title === originalCards[1].title && c.description === originalCards[1].description);
  return cards.map(card => {
    const original = originalCards.find(c => c.id === card.id);
    if (!original || card.title !== original.title || card.description !== original.description) return card;
    const copy = curated[card.id];
    if (copy) return { ...card, title: copy.title, description: copy.description };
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
  const layout = readLayout(site.settings?.layout);
  if (special.enabled && !layout.hidden.includes("special")) {
    // the link sits where the section sits (admin → Section Manager): after the nearest earlier section that has a link
    const order = sectionOrder(layout);
    const at = order.indexOf("special");
    const before = order.slice(0, at).reverse().map(id => items.findIndex(item => item.id === id)).find(i => i >= 0);
    const after = order.slice(at + 1).map(id => items.findIndex(item => item.id === id)).find(i => i >= 0);
    items.splice(before !== undefined ? before + 1 : after !== undefined ? after : items.length, 0, {
      id: "special-episode", key: "special-episode", label: "Special Episode", href: "/#special-episode",
      hint: "Cricket beyond development", icon: "Star", showInTabBar: false,
    });
  }
  return { ...site, special, nav: { ...site.nav, items } };
}
