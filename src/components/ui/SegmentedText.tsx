import { Fragment } from "react";
import { isSafeColorValue, type TextSegment } from "@/lib/content/project-config";

/**
 * Text in coloured parts (e.g. "VA" white + "GROUPS" red), rendered as plain text — never HTML. A part without a
 * colour inherits the surrounding colour; parts are separated by a space unless `joined`.
 */
export function SegmentedText({ segments, fallback, joined = false }: { segments?: TextSegment[] | null; fallback: string; joined?: boolean }) {
  const parts = (segments ?? []).filter((s) => s.text.trim());
  if (!parts.length) return <>{fallback}</>;
  return (
    <>
      {parts.map((s, i) => (
        <Fragment key={i}>
          {i > 0 && !joined ? " " : null}
          <span style={{ ...(s.color && isSafeColorValue(s.color) ? { color: s.color } : {}), ...(s.weight ? { fontWeight: Number(s.weight) } : {}) }}>{s.text}</span>
        </Fragment>
      ))}
    </>
  );
}

/** Inline style for an optional admin-chosen colour. */
export const colorStyle = (value: string | undefined | null, prop: "color" | "backgroundColor" | "borderColor" = "color") =>
  value && isSafeColorValue(value) ? { [prop]: value } : undefined;
