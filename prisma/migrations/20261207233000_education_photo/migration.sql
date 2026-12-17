-- Each education entry gets its own college photograph (with alt text, focal point and attribution).
ALTER TABLE "Education" ADD COLUMN "imageMediaId" TEXT,
ADD COLUMN "imageAlt" TEXT NOT NULL DEFAULT '',
ADD COLUMN "imagePosition" TEXT NOT NULL DEFAULT '',
ADD COLUMN "imageCredit" TEXT NOT NULL DEFAULT '',
ADD COLUMN "imageCreditUrl" TEXT NOT NULL DEFAULT '';

-- AddForeignKey
ALTER TABLE "Education" ADD CONSTRAINT "Education_imageMediaId_fkey" FOREIGN KEY ("imageMediaId") REFERENCES "Media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
