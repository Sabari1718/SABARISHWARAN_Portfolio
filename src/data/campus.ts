import type { StaticImageData } from "next/image";
import snmvCampus from "../../public/images/education/snmv-campus.jpg";
import karpagamCampus from "../../public/images/education/karpagam-campus.jpg";

/**
 * The original college photographs, as starting values for the Education records (src/lib/content/seed.ts →
 * admin → Dashboard → "Import current portfolio"). The public site never reads this file: it shows whatever
 * photo each entry has in admin → Education → College photo, where both can be replaced or removed.
 * Never swap in a stock or look-alike photo: a degree without a match here simply starts with no photograph.
 *
 * - SNMV: the college entrance and its signboard, "Shri Nehru Maha Vidyalaya.jpg" on Wikimedia Commons
 *   by Balajijagadesh (2012), CC BY-SA 3.0. Cropped to 16:10; credit is attached to the image.
 * - Karpagam: Sabarishwaran's own photograph of the Karpagam Academy building with its Tamil signage,
 *   cropped to 16:10 above the certificate folder held in the foreground.
 */
export interface CampusPhoto {
  /** path under public/ */
  path: string;
  image: StaticImageData;
  alt: string;
  /** CSS object-position: keeps the signage in frame when the card crops further */
  position: string;
  credit: string;
  creditUrl: string;
}

const photos: { match: RegExp; photo: CampusPhoto }[] = [
  {
    match: /snmv|nehru\s+maha\s+vidyalaya/i,
    photo: {
      path: "images/education/snmv-campus.jpg",
      image: snmvCampus,
      alt: "Entrance gate and signboard of SNMV (Shri Nehru Maha Vidyalaya) College of Arts and Science, Coimbatore",
      position: "62% 55%",
      credit: "Photo: Balajijagadesh / Wikimedia Commons, cropped · CC BY-SA 3.0",
      creditUrl: "https://commons.wikimedia.org/wiki/File:Shri_Nehru_Maha_Vidyalaya.jpg",
    },
  },
  {
    match: /karpagam/i,
    photo: {
      path: "images/education/karpagam-campus.jpg",
      image: karpagamCampus,
      alt: "Karpagam Academy of Higher Education building with its Tamil signage, Coimbatore",
      position: "45% 40%",
      credit: "",
      creditUrl: "",
    },
  },
];

export const campusPhotos = photos.map((p) => p.photo);

export function campusPhotoFor(institution: string): CampusPhoto | null {
  return photos.find((p) => p.match.test(institution))?.photo ?? null;
}
