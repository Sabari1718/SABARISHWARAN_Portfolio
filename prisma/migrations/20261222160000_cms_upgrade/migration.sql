-- CMS upgrade (additive only: every new column has a default, nothing is dropped or rewritten).

-- Projects: coloured title parts, per-project appearance, link button settings, extra links and story fields.
ALTER TABLE "Project" ADD COLUMN "titleSegments" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN "appearance" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN "linkSettings" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN "customLinks" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN "contribution" TEXT NOT NULL DEFAULT '',
ADD COLUMN "challenges" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "outcomes" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Project images: focal point.
ALTER TABLE "ProjectMedia" ADD COLUMN "focusX" DOUBLE PRECISION NOT NULL DEFAULT 50,
ADD COLUMN "focusY" DOUBLE PRECISION NOT NULL DEFAULT 50;

-- Website settings: theme, motion and section layout ({} = the original design).
ALTER TABLE "WebsiteSettings" ADD COLUMN "theme" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN "motion" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN "layout" JSONB NOT NULL DEFAULT '{}';

-- Experience: company website and accent colour.
ALTER TABLE "Experience" ADD COLUMN "website" TEXT NOT NULL DEFAULT '',
ADD COLUMN "accentColor" TEXT NOT NULL DEFAULT '';

-- Education: specialization and institution website.
ALTER TABLE "Education" ADD COLUMN "specialization" TEXT NOT NULL DEFAULT '',
ADD COLUMN "website" TEXT NOT NULL DEFAULT '';
