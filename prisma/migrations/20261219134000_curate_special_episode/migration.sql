-- Preserve all media, published snapshots, sort positions and customised copy.
BEGIN;

UPDATE "SpecialEpisode"
SET title = 'CRICKET LIFE', description = 'Watching every match, following the latest cricket news and playing whenever I get the chance.', "updatedAt" = CURRENT_TIMESTAMP
WHERE id = 'cricket-match' AND title = 'LIVE & LOUD'
  AND description = 'From the first delivery to the final over, I love watching live cricket and experiencing every boundary, wicket and last-ball thriller.';

UPDATE "SpecialEpisode"
SET title = 'THE KING', description = 'Virat Kohli. My favourite cricketer and a constant source of inspiration.', "updatedAt" = CURRENT_TIMESTAMP
WHERE id = 'cricket-king' AND title = 'THE KING'
  AND description = 'My favourite cricketer and a constant source of inspiration. His discipline, determination, passion and relentless pursuit of excellence inspire the way I approach both life and work.';

UPDATE "SpecialEpisode"
SET title = 'LOYALTY IN RED', description = 'Royal Challengers Bengaluru. More than a team, an emotion.', "updatedAt" = CURRENT_TIMESTAMP
WHERE id = 'cricket-red' AND title = 'LOYALTY IN RED'
  AND description = 'Through every victory, heartbreak and unforgettable comeback, my loyalty remains the same. RCB is more than a team to me. It''s an emotion.';

-- Only retire unmodified companions when the consolidated card is visible.
UPDATE "SpecialEpisode"
SET enabled = false, "updatedAt" = CURRENT_TIMESTAMP
WHERE enabled AND "posterId" IS NULL AND "detailId" IS NULL
  AND "posterX" = 50 AND "posterY" = 50 AND "detailX" = 50 AND "detailY" = 50
  AND EXISTS (SELECT 1 FROM "SpecialEpisode" WHERE id = 'cricket-match' AND enabled AND title = 'CRICKET LIFE')
  AND (id, title, category, description, artwork) IN (
    ('cricket-news', 'THE CRICKET CHRONICLES', 'CRICKET NEWS', 'Keeping up with the latest cricket news, player performances, team updates, match previews and everything happening in the world of cricket.', 'news'),
    ('cricket-field', 'BEYOND THE BOUNDARY', 'ON THE FIELD', 'Cricket is something I enjoy playing as much as watching. Whenever I get free time, I love getting onto the field, playing with friends and enjoying the game.', 'field')
  );

COMMIT;
