// Thumb: the still picture of an exercise on a small quiet tile. Decorative: the name always stands next to it.
import type { CSSProperties } from "react";
import { FigureStill, hasAnim } from "../figure/index.ts";
import type { Side } from "../types.ts";
import { cx } from "./cx.ts";
import { Icon } from "./icons.tsx";

export interface ThumbProps {
  /** exercise id */
  exercise: string;
  /** "R" mirrors the picture; default "L" */
  side?: Side | null;
  /** px; without it the tile fills the width of its parent (always square) */
  size?: number;
  className?: string;
  style?: CSSProperties;
}

export function Thumb({ exercise, side, size, className, style }: ThumbProps) {
  const box: CSSProperties | undefined = size ? { width: size, height: size, ...style } : style;
  // without an animation (development only) the tile shows a faint placeholder instead of nothing
  const drawn = hasAnim(exercise);
  return (
    <span className={cx("kw-thumb", !drawn && "kw-thumb--empty", className)} style={box} aria-hidden="true">
      {drawn ? <FigureStill exercise={exercise} side={side} ratio={1} label="" /> : <Icon name="exercises" size={size ? Math.max(16, Math.round(size * 0.4)) : 24} />}
    </span>
  );
}
