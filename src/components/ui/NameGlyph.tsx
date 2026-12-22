import { useId } from "react";

// Coordinates are in hundredths of cap height. Opening contours use absolute
// coordinate pairs so the baseline can be bent across the entire name.
type Glyph = { width: number; flat: string; back: string; face: string; fold?: string };
const glyphs: Record<string, Glyph> = {
  S: {
    width: 47,
    flat: "M47 30L31 30L31 21Q31 14 23 14Q16 14 16 21L16 28Q16 33 21 38L39 55Q47 62 47 73L47 80Q47 100 23 100Q0 100 0 80L0 69L16 69L16 79Q16 86 23 86Q31 86 31 79L31 74Q31 69 26 64L8 47Q0 40 0 30L0 20Q0 0 23 0Q47 0 47 20Z",
    back: "M0 15L16 0V54L0 41ZM31 0L47 15V30H31ZM31 46L47 59V85L31 100ZM0 70H16V100L0 85Z",
    face: "M0 15L16 0H31L47 15ZM0 22L47 59V79L0 42ZM0 85H47L31 100H16Z",
  },
  A: {
    width: 54,
    flat: "M0 100L16 0L38 0L54 100L38 100L35 79L19 79L16 100ZM21 65L33 65L27 20Z",
    back: "M14 0H30L16 100H0ZM12 66H42V80H12Z",
    fold: "M14 0L9 36L20 68L23 42Z",
    face: "M14 0H30L54 100H38Z",
  },
  B: {
    width: 47,
    flat: "M0 0L24 0Q46 0 46 20L46 34Q46 45 37 49Q47 53 47 65L47 80Q47 100 25 100L0 100ZM16 14L16 42L23 42Q30 42 30 34L30 22Q30 14 23 14ZM16 56L16 86L24 86Q31 86 31 78L31 64Q31 56 24 56Z",
    back: "M0 0H16V100H0ZM31 0L47 15V40L37 49L47 58V85L31 100Z",
    face: "M0 0H31L47 15H16ZM0 42H45L37 49L47 58H16ZM16 85H47L31 100H0Z",
  },
  R: {
    width: 51,
    flat: "M0 0L25 0Q47 0 47 21L47 40Q47 54 36 59L51 100L34 100L21 62L16 62L16 100L0 100ZM16 14L16 48L23 48Q31 48 31 40L31 22Q31 14 23 14Z",
    back: "M0 0H16V100H0ZM31 0L47 15V43L31 58Z",
    fold: "M0 43H47L31 58H16Z",
    face: "M0 0H31L47 15H16ZM14 43H31L51 100H34Z",
  },
  I: {
    width: 16,
    flat: "M0 0L16 0L16 100L0 100Z",
    back: "M0 0H16V100H0Z",
    face: "M0 0H16V64L0 42ZM0 79L16 100H0Z",
  },
  H: {
    width: 49,
    flat: "M0 0L16 0L16 42L33 42L33 0L49 0L49 100L33 100L33 57L16 57L16 100L0 100Z",
    back: "M0 0H16V100H0ZM33 0H49V100H33Z",
    fold: "M0 42H49V58H0Z",
    face: "M0 0H16V58L0 42ZM33 42L49 58V100H33Z",
  },
  W: {
    width: 74,
    flat: "M0 0L16 0L22 69L30 0L44 0L52 69L58 0L74 0L61 100L44 100L37 42L30 100L13 100Z",
    back: "M13 100L29 0H45L29 100ZM45 100L58 0H74L61 100Z",
    face: "M0 0H16L29 100H13ZM29 0H45L61 100H45Z",
  },
  N: {
    width: 54,
    flat: "M0 0L16 0L39 59L39 0L54 0L54 100L38 100L15 41L15 100L0 100Z",
    back: "M0 0H16V100H0ZM38 0H54V100H38Z",
    face: "M0 0H16L54 100H38Z",
  },
};

export function layoutName(name: string) {
  const letters = Array.from(name.trim().toUpperCase().replace(/\s+/g, " "), (char) => ({
    char, width: (glyphs[char]?.width ?? (char === " " ? 20 : 48)) + 10,
  }));
  const total = letters.reduce((sum, letter) => sum + letter.width, 0);
  let offset = 0;
  return letters.map((letter) => {
    const start = offset + 5;
    offset += letter.width;
    return { ...letter, start, total };
  });
}

type Letter = ReturnType<typeof layoutName>[number];

export function NameGlyph({ letter, ribbon = false }: { letter: Letter; ribbon?: boolean }) {
  const id = useId().replace(/:/g, "");
  const { char, width, start, total } = letter;
  const glyph = glyphs[char];
  if (char === " ") return null;
  const curve = (x: number) => 0.88 + 0.12 * (2 * (start + x) / total - 1) ** 2;
  return (
    <svg viewBox={`-5 0 ${width} 100`} width="100%" height="100%" preserveAspectRatio="none" fill="var(--brand-red)" aria-hidden="true">
      {!glyph ? (
        <text x="0" y={ribbon ? 94 : 94 * curve(24)} fontSize="120" textLength="48" lengthAdjust="spacingAndGlyphs">{char}</text>
      ) : ribbon ? (
        <>
          <defs>
            <linearGradient id={id} x2="0" y2="1">
              <stop stopColor="color-mix(in srgb, var(--brand-red) 44%, black)" />
              <stop offset=".24" stopColor="color-mix(in srgb, var(--brand-red) 78%, black)" />
              <stop offset=".76" stopColor="color-mix(in srgb, var(--brand-red) 78%, black)" />
              <stop offset="1" stopColor="color-mix(in srgb, var(--brand-red) 50%, black)" />
            </linearGradient>
            <linearGradient id={id + "fold"}>
              <stop stopColor="color-mix(in srgb, var(--brand-red) 42%, black)" />
              <stop offset=".5" stopColor="color-mix(in srgb, var(--brand-red) 78%, black)" />
              <stop offset="1" stopColor="color-mix(in srgb, var(--brand-red) 50%, black)" />
            </linearGradient>
            <clipPath id={id + "back"}>
              <path d={glyph.back} />
              {glyph.fold && <path d={glyph.fold} />}
            </clipPath>
          </defs>
          <path fill={`url(#${id})`} d={glyph.back} />
          {glyph.fold && <path fill={`url(#${id}fold)`} d={glyph.fold} />}
          <g clipPath={`url(#${id}back)`} fill="none" stroke="color-mix(in srgb, var(--brand-red) 32%, black)">
            <path d={glyph.face} strokeWidth="11" opacity=".16" />
            <path d={glyph.face} strokeWidth="5" opacity=".38" />
          </g>
          <path d={glyph.face} />
        </>
      ) : (
        <path fillRule="evenodd" d={glyph.flat.replace(/(\d+) (\d+)/g, (_, x, y) => `${x} ${(+y * curve(+x)).toFixed(3)}`)} />
      )}
    </svg>
  );
}
