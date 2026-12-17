import Image from "next/image";
import { Globe, Mail, Phone } from "lucide-react";
import { GitHubIcon, LinkedInIcon } from "./BrandIcons";
import type { SocialLinkContent } from "@/lib/content/types";

/**
 * The mark for a social link (admin → Social Media & Contact): the GitHub and LinkedIn glyphs, the icon uploaded
 * for any other platform, a mail or phone symbol for those, otherwise a globe. Decorative — the link carries the name.
 */
export function SocialIcon({ link, size = 20 }: { link: Pick<SocialLinkContent, "platform" | "icon">; size?: number }) {
  const box = { width: size, height: size };
  if (link.platform === "github") return <GitHubIcon size={size} />;
  if (link.platform === "linkedin") return <LinkedInIcon size={size - 1} />;
  if (link.icon) return <Image src={link.icon.src} alt="" width={size} height={size} style={box} className="object-contain" />;
  if (link.platform === "email") return <Mail style={box} aria-hidden="true" />;
  if (link.platform === "phone") return <Phone style={box} aria-hidden="true" />;
  return <Globe style={box} aria-hidden="true" />;
}
