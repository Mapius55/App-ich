// LevelDots: the level of an exercise as three small dots (1 easy, 2 medium, 3 demanding).
// Drawn as one tiny SVG in the current text colour, so it needs no stylesheet and sits in any line of text.
import { LEVEL_LABEL } from "../data/index.ts";

export interface LevelDotsProps {
  level: 1 | 2 | 3;
  /** diameter of one dot in px, default 6 */
  size?: number;
  /** true = no accessible name (the level stands next to it as text) */
  decorative?: boolean;
  className?: string;
}

export function LevelDots({ level, size = 6, decorative, className }: LevelDotsProps) {
  const gap = Math.round(size * 0.6);
  const width = size * 3 + gap * 2;
  const r = size / 2;
  return (
    <svg
      className={className ? `kw-leveldots ${className}` : "kw-leveldots"}
      width={width}
      height={size}
      viewBox={`0 0 ${width} ${size}`}
      style={{ flex: "none", display: "inline-block", verticalAlign: "middle", overflow: "visible" }}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `Level ${level} von 3: ${LEVEL_LABEL[level]}`}
      aria-hidden={decorative ? true : undefined}
      focusable="false"
    >
      {[1, 2, 3].map((n) => (
        <circle key={n} cx={r + (n - 1) * (size + gap)} cy={r} r={n <= level ? r : r - 0.5} fill={n <= level ? "currentColor" : "none"} stroke={n <= level ? "none" : "currentColor"} strokeWidth={1} opacity={n <= level ? 1 : 0.5} />
      ))}
    </svg>
  );
}
