BEGIN;
-- CreateTable
CREATE TABLE "SpecialSection" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "heading" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpecialSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpecialEpisode" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "artwork" TEXT NOT NULL DEFAULT 'match',
    "posterId" TEXT,
    "detailId" TEXT,
    "posterX" INTEGER NOT NULL DEFAULT 50,
    "posterY" INTEGER NOT NULL DEFAULT 50,
    "detailX" INTEGER NOT NULL DEFAULT 50,
    "detailY" INTEGER NOT NULL DEFAULT 50,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpecialEpisode_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SpecialEpisode" ADD CONSTRAINT "SpecialEpisode_posterId_fkey" FOREIGN KEY ("posterId") REFERENCES "Media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpecialEpisode" ADD CONSTRAINT "SpecialEpisode_detailId_fkey" FOREIGN KEY ("detailId") REFERENCES "Media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;



INSERT INTO "SpecialSection" ("id", "heading", "subtitle", "description", "enabled", "updatedAt")
VALUES ('main', 'Special Episode', 'When the laptop closes, another passion takes over.', 'Beyond development, cricket is a big part of my life. From following the latest cricket news and watching live matches to stepping onto the field myself, the game keeps me connected, inspired and competitive. A passionate Virat Kohli fan and a proud supporter of Royal Challengers Bengaluru.', true, CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;

INSERT INTO "SpecialEpisode" ("id", "title", "category", "description", "artwork", "sortOrder", "updatedAt")
VALUES ('cricket-news', 'THE CRICKET CHRONICLES', 'CRICKET NEWS', 'Keeping up with the latest cricket news, player performances, team updates, match previews and everything happening in the world of cricket.', 'news', 0, CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;

INSERT INTO "SpecialEpisode" ("id", "title", "category", "description", "artwork", "sortOrder", "updatedAt")
VALUES ('cricket-match', 'LIVE & LOUD', 'MATCH DAY', 'From the first delivery to the final over, I love watching live cricket and experiencing every boundary, wicket and last-ball thriller.', 'match', 1, CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;

INSERT INTO "SpecialEpisode" ("id", "title", "category", "description", "artwork", "sortOrder", "updatedAt")
VALUES ('cricket-field', 'BEYOND THE BOUNDARY', 'ON THE FIELD', 'Cricket is something I enjoy playing as much as watching. Whenever I get free time, I love getting onto the field, playing with friends and enjoying the game.', 'field', 2, CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;

INSERT INTO "SpecialEpisode" ("id", "title", "category", "description", "artwork", "sortOrder", "updatedAt")
VALUES ('cricket-king', 'THE KING', 'VIRAT KOHLI', 'My favourite cricketer and a constant source of inspiration. His discipline, determination, passion and relentless pursuit of excellence inspire the way I approach both life and work.', 'king', 3, CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;

INSERT INTO "SpecialEpisode" ("id", "title", "category", "description", "artwork", "sortOrder", "updatedAt")
VALUES ('cricket-red', 'LOYALTY IN RED', 'ROYAL CHALLENGERS BENGALURU', 'Through every victory, heartbreak and unforgettable comeback, my loyalty remains the same. RCB is more than a team to me. It''s an emotion.', 'red', 4, CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;

COMMIT;
