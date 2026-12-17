import Image, { getImageProps, type ImageProps } from "next/image";
import type { CSSProperties } from "react";
import type { ImageSlotContent, MediaImage } from "@/lib/content/types";

type Props = Omit<ImageProps, "src" | "alt" | "slot"> & {
  /** the location's own image record (src/lib/content/types.ts → ImageSlotContent) */
  slot: Pick<ImageSlotContent, "image" | "mobile" | "alt" | "focusX" | "focusY">;
  alt?: string;
  /** below this width the slot's phone image (if one was uploaded) is used */
  mobileMaxWidth?: number;
};

const focus = (slot: Props["slot"]): CSSProperties => ({ objectPosition: `${slot.focusX}% ${slot.focusY}%` });

/**
 * One image location of the site (opening portrait, hero portrait, About portrait, a profile card, …).
 * Renders next/image; when the slot also has a phone image it becomes a <picture> that swaps it in on small screens.
 * The focal point set in the admin becomes the CSS object-position, so every crop keeps the face in view.
 */
export function SlotImage({ slot, alt, mobileMaxWidth = 767, style, placeholder, ...rest }: Props) {
  const image = slot.image as MediaImage;
  const text = alt ?? slot.alt;
  const blur = (img: MediaImage) => (placeholder === "blur" && !img.blurDataURL ? "empty" : placeholder);
  if (!slot.mobile) {
    return <Image src={image} alt={text} style={{ ...focus(slot), ...style }} placeholder={blur(image)} {...rest} />;
  }
  const common = { alt: text, style: { ...focus(slot), ...style }, ...rest };
  const {
    props: { srcSet: desktopSet },
  } = getImageProps({ ...common, src: image, placeholder: blur(image) });
  const { props: mobileProps } = getImageProps({ ...common, src: slot.mobile, placeholder: blur(slot.mobile) });
  return (
    <picture>
      <source media={`(min-width: ${mobileMaxWidth + 1}px)`} srcSet={desktopSet} sizes={rest.sizes} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- props (incl. alt) come from getImageProps */}
      <img {...mobileProps} />
    </picture>
  );
}
