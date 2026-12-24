import { Fragment } from "react";
import { headingSegmentClass, headingSegmentStyle, type HeadingSegment } from "@/lib/content/text";

/**
 * The coloured parts of a heading as plain text spans (never HTML): brand red, white, or the exact colour and weight
 * chosen in the admin. `white` is the class of white parts (undefined = inherit the surrounding colour).
 */
export function HeadingSegments({ segments, white = "text-white", red = "text-accent-2" }: { segments: HeadingSegment[]; white?: string; red?: string }) {
  return (
    <>
      {segments.map((seg, i) => (
        <Fragment key={i}>
          {i > 0 ? " " : null}
          <span className={headingSegmentClass(seg, white, red)} style={headingSegmentStyle(seg)}>
            {seg.text}
          </span>
        </Fragment>
      ))}
    </>
  );
}
