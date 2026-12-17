import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { getPublishedSiteContent } from "@/lib/content/server";
import { hasDatabase } from "@/lib/server/db";
import { readMediaBytes } from "@/lib/server/media";

const size = { width: 1200, height: 630 };
const contentType = "image/png";

/** The share image's alt text follows the published content (admin → SEO / Personal Profile). */
export async function generateImageMetadata() {
  const { profile, seo } = await getPublishedSiteContent();
  return [{ id: "card", alt: seo.ogImage?.alt || `${profile.brand} — ${profile.name}, ${profile.title}`, size, contentType }];
}

// Open-source (OFL) font files bundled in assets/fonts, read at build time.
const fontDir = join(process.cwd(), "assets/fonts");
const [bebas, interBold, interMedium] = await Promise.all([
  readFile(join(fontDir, "BebasNeue-Regular.ttf")),
  readFile(join(fontDir, "Inter-Bold.ttf")),
  readFile(join(fontDir, "Inter-Medium.ttf")),
]);

/** An image uploaded in admin → SEO, cropped to 1200 × 630, or null to draw the card. */
async function uploadedImage(id: string | undefined): Promise<Response | null> {
  if (!id || !hasDatabase()) return null;
  const found = await readMediaBytes(id);
  if (!found || found.media.kind !== "image") return null;
  const png = await sharp(found.bytes).resize(size.width, size.height, { fit: "cover", position: "attention" }).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": contentType } });
}

/** Social preview card: the red wordmark + swoosh on black, with the name billed underneath. */
export default async function OpenGraphImage() {
  const { profile, nav, seo } = await getPublishedSiteContent();
  const uploaded = await uploadedImage(seo.ogImage?.id);
  if (uploaded) return uploaded;
  const wordmark = (nav.logoText || profile.brand || profile.shortName).toUpperCase();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "radial-gradient(80% 110% at 88% 18%, #570B15 0%, #1A060B 42%, #050505 74%)",
          color: "white",
          fontFamily: "Inter",
        }}
      >
        {/* light beam */}
        <div
          style={{
            position: "absolute",
            top: -120,
            right: 160,
            width: 260,
            height: 900,
            transform: "rotate(24deg)",
            background: "linear-gradient(180deg, rgba(255,37,61,0.35), rgba(255,37,61,0))",
            display: "flex",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 84px" }}>
          {/* wordmark */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", position: "relative", paddingBottom: 26 }}>
            <div
              style={{
                display: "flex",
                fontSize: 120,
                fontFamily: "Bebas Neue",
                letterSpacing: 2,
                lineHeight: 1,
                backgroundImage: "linear-gradient(180deg, #FF5566 0%, #E50924 55%, #A3061A 100%)",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              {wordmark}
            </div>
            <svg width="270" height="40" viewBox="0 0 300 48" style={{ position: "absolute", left: 2, bottom: 0 }}>
              <defs>
                <linearGradient id="sw" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#8E0516" />
                  <stop offset="0.55" stopColor="#E50924" />
                  <stop offset="1" stopColor="#FF5566" />
                </linearGradient>
              </defs>
              <path d="M6 14 Q150 42 294 6 Q150 66 6 14 Z" fill="url(#sw)" />
            </svg>
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 46, fontSize: 22, letterSpacing: 7, color: "#FF253D", fontWeight: 700 }}>
            <div style={{ display: "flex", width: 44, height: 2, background: "#E50924", marginRight: 18 }} />
            DEVELOPER PORTFOLIO
          </div>
          <div style={{ marginTop: 14, fontSize: 112, fontFamily: "Bebas Neue", letterSpacing: 2, lineHeight: 0.95 }}>{profile.name.toUpperCase()}</div>
          <div style={{ marginTop: 14, fontSize: 30, fontWeight: 500, color: "#B8B2B5" }}>{profile.title}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Bebas Neue", data: bebas, style: "normal", weight: 400 },
        { name: "Inter", data: interBold, style: "normal", weight: 700 },
        { name: "Inter", data: interMedium, style: "normal", weight: 500 },
      ],
    },
  );
}
