-- Full CMS (additive only: every new column has a default, nothing is dropped or rewritten).

-- Special Episode: coloured section heading and episode titles ("" = the original look).
ALTER TABLE "SpecialSection" ADD COLUMN "headingAccent" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SpecialEpisode" ADD COLUMN "accent" TEXT NOT NULL DEFAULT '';

-- What I Bring cards: coloured titles and structured card details ({} = the original card).
ALTER TABLE "Strength" ADD COLUMN "accent" TEXT NOT NULL DEFAULT '',
ADD COLUMN "details" JSONB NOT NULL DEFAULT '{}';

-- Website settings: Professional Summary and the editable interface text ({} = the original section and words).
ALTER TABLE "WebsiteSettings" ADD COLUMN "summary" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN "siteText" JSONB NOT NULL DEFAULT '{}';
